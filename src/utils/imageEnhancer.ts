import type { ImageMetrics, ImageQualityStatus } from '../types/canine';

export interface ProcessedDogImage {
  originalDataUrl: string;
  originalBase64: string;
  originalMimeType: string;
  enhancedDataUrl: string | null;
  enhancedBase64: string | null;
  thumbnailDataUrl: string;
  metrics: ImageMetrics;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file.'));
    img.src = src;
  });
}

function computeImageMetrics(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  naturalWidth: number,
  naturalHeight: number
): Omit<ImageMetrics, 'wasEnhanced'> {
  const { data } = ctx.getImageData(0, 0, width, height);
  const pixelCount = width * height;
  const lum = new Float32Array(pixelCount);
  let sum = 0;

  for (let i = 0; i < pixelCount; i++) {
    const idx = i * 4;
    const y = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
    lum[i] = y;
    sum += y;
  }

  const brightness = sum / pixelCount;
  let varianceSum = 0;
  for (let i = 0; i < pixelCount; i++) {
    const diff = lum[i] - brightness;
    varianceSum += diff * diff;
  }
  const contrast = Math.sqrt(varianceSum / pixelCount);

  // Sample Laplacian variance for sharpness
  let lapSum = 0;
  let lapCount = 0;
  for (let y = 1; y < height - 1; y += 2) {
    for (let x = 1; x < width - 1; x += 2) {
      const idx = y * width + x;
      const lap =
        lum[idx - width] + lum[idx + width] + lum[idx - 1] + lum[idx + 1] - 4 * lum[idx];
      lapSum += Math.abs(lap);
      lapCount++;
    }
  }
  const sharpness = lapCount > 0 ? lapSum / lapCount : 0;

  let qualityHint: ImageQualityStatus = 'clear';
  if (
    brightness < 58 ||
    brightness > 218 ||
    contrast < 28 ||
    sharpness < 8.5 ||
    naturalWidth < 400 ||
    naturalHeight < 400
  ) {
    qualityHint = 'low_quality';
  } else if (brightness < 80 || contrast < 40 || sharpness < 13) {
    qualityHint = 'moderate';
  }

  return {
    width: naturalWidth,
    height: naturalHeight,
    brightness,
    contrast,
    sharpness,
    qualityHint,
  };
}

/**
 * Enhances dark, washed-out, or slightly blurry dog photos using adaptive
 * brightness/gamma lift, percentile contrast stretching, and an unsharp mask.
 */
function buildEnhancedCanvas(
  sourceCanvas: HTMLCanvasElement,
  brightness: number
): HTMLCanvasElement {
  const width = sourceCanvas.width;
  const height = sourceCanvas.height;
  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const ctx = out.getContext('2d')!;
  ctx.drawImage(sourceCanvas, 0, 0);

  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;

  // Compute 2nd and 98th luminance percentiles for robust contrast stretch
  const hist = new Uint32Array(256);
  const totalPixels = width * height;
  for (let i = 0; i < d.length; i += 4) {
    const lum = Math.min(255, Math.max(0, Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2])));
    hist[lum]++;
  }

  const lowThresh = totalPixels * 0.02;
  const highThresh = totalPixels * 0.98;
  let acc = 0;
  let minLum = 0;
  let maxLum = 255;
  for (let i = 0; i < 256; i++) {
    acc += hist[i];
    if (acc >= lowThresh) {
      minLum = i;
      break;
    }
  }
  acc = 0;
  for (let i = 255; i >= 0; i--) {
    acc += hist[i];
    if (totalPixels - acc <= highThresh) {
      maxLum = i;
      break;
    }
  }

  const range = Math.max(24, maxLum - minLum);
  const gamma = brightness < 85 ? 0.72 : brightness > 195 ? 1.25 : 0.9;

  for (let i = 0; i < d.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const stretched = Math.min(1, Math.max(0, (d[i + c] - minLum) / range));
      d[i + c] = Math.round(Math.pow(stretched, gamma) * 255);
    }
  }

  // Mild 3x3 sharpening pass
  const copy = new Uint8ClampedArray(d);
  const amount = 0.45;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        const center = copy[idx + c];
        const neighbors =
          (copy[idx - 4 + c] +
            copy[idx + 4 + c] +
            copy[idx - width * 4 + c] +
            copy[idx + width * 4 + c]) *
          0.25;
        const sharpened = center + amount * (center - neighbors);
        d[idx + c] = Math.min(255, Math.max(0, Math.round(sharpened)));
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

export async function processDogImageFromDataUrl(dataUrl: string): Promise<ProcessedDogImage> {
  const img = await loadImage(dataUrl);
  const maxDim = 896;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const targetW = Math.max(64, Math.round((img.naturalWidth || 640) * scale));
  const targetH = Math.max(64, Math.round((img.naturalHeight || 480) * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = targetW;
  workCanvas.height = targetH;
  const workCtx = workCanvas.getContext('2d')!;
  workCtx.drawImage(img, 0, 0, targetW, targetH);

  // Measure metrics on a normalized 240px sample for speed
  const sampleW = 240;
  const sampleH = Math.max(60, Math.round((targetH / targetW) * sampleW));
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = sampleW;
  sampleCanvas.height = sampleH;
  const sampleCtx = sampleCanvas.getContext('2d')!;
  sampleCtx.drawImage(workCanvas, 0, 0, sampleW, sampleH);

  const rawMetrics = computeImageMetrics(
    sampleCtx,
    sampleW,
    sampleH,
    img.naturalWidth || targetW,
    img.naturalHeight || targetH
  );

  const normalizedOriginalUrl = workCanvas.toDataURL('image/jpeg', 0.78);
  const originalBase64 = normalizedOriginalUrl.split(',')[1] || '';

  const needsEnhancement = rawMetrics.qualityHint !== 'clear';
  let enhancedDataUrl: string | null = null;
  let enhancedBase64: string | null = null;

  if (needsEnhancement) {
    const enhancedCanvas = buildEnhancedCanvas(workCanvas, rawMetrics.brightness);
    enhancedDataUrl = enhancedCanvas.toDataURL('image/jpeg', 0.8);
    enhancedBase64 = enhancedDataUrl.split(',')[1] || null;
  }

  // Create compact thumbnail (<= 200KB) for Firestore medical record & PDF report
  const thumbMax = 440;
  const thumbScale = Math.min(1, thumbMax / Math.max(targetW, targetH));
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = Math.max(64, Math.round(targetW * thumbScale));
  thumbCanvas.height = Math.max(64, Math.round(targetH * thumbScale));
  const thumbCtx = thumbCanvas.getContext('2d')!;
  thumbCtx.drawImage(workCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
  const thumbnailDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);

  return {
    originalDataUrl: normalizedOriginalUrl,
    originalBase64,
    originalMimeType: 'image/jpeg',
    enhancedDataUrl,
    enhancedBase64,
    thumbnailDataUrl,
    metrics: {
      ...rawMetrics,
      wasEnhanced: needsEnhancement,
    },
  };
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export async function urlToDataUrl(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Could not load sample image.');
  }
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to convert sample image.'));
    reader.readAsDataURL(blob);
  });
}
