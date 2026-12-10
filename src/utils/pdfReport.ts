import { jsPDF } from 'jspdf';
import type {
  DogAnalysisResult,
  DogProfile,
  HealthLog,
  VetChatMessage,
} from '../types/canine';
import { getTranslations, type AppLanguage } from '../i18n';

export function generateVetPdfReport(params: {
  analysis: DogAnalysisResult;
  dog?: Partial<DogProfile> | null;
  ownerName?: string;
  ownerNotes?: string;
  imageThumbnailDataUrl?: string;
  recentLogs?: HealthLog[];
  chatHistory?: VetChatMessage[];
  filename?: string;
  language?: AppLanguage;
}) {
  const {
    analysis,
    dog,
    ownerName,
    ownerNotes,
    imageThumbnailDataUrl,
    recentLogs,
    chatHistory,
    language = 'en',
  } = params;
  const t = getTranslations(language);
  const triageLabelMap = {
    routine: t.photo.triage.routineLabel,
    monitor: t.photo.triage.monitorLabel,
    urgent_vet: t.photo.triage.urgentLabel,
    emergency_now: t.photo.triage.emergencyLabel,
  };
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 44;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 54) {
      doc.addPage();
      y = 48;
    }
  };

  const writeSectionHeader = (title: string) => {
    ensureSpace(32);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 118, 110); // #0F766E
    doc.text(title.toUpperCase(), margin, y);
    y += 5;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.75);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const writeBodyText = (text: string, boldPrefix?: string) => {
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    const fullText = boldPrefix ? `${boldPrefix}: ${text}` : text;
    const lines = doc.splitTextToSize(fullText, maxWidth) as string[];
    ensureSpace(lines.length * 14 + 6);
    doc.setFont('helvetica', 'normal');
    for (const line of lines) {
      doc.text(line, margin, y);
      y += 14;
    }
    y += 4;
  };

  const writeBulletList = (items: string[]) => {
    if (!items || items.length === 0) return;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    for (const item of items) {
      const lines = doc.splitTextToSize(`•  ${item}`, maxWidth - 10) as string[];
      ensureSpace(lines.length * 14 + 4);
      for (const line of lines) {
        doc.text(line, margin + 6, y);
        y += 14;
      }
      y += 2;
    }
    y += 4;
  };

  // Header Banner
  doc.setFillColor(15, 118, 110);
  doc.rect(0, 0, pageWidth, 74, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(t.pdf.title, margin, 34);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `${t.pdf.generated}: ${new Date().toLocaleString()}  |  ${t.pdf.owner}: ${ownerName || 'Pet Caregiver'}`,
    margin,
    54
  );

  y = 96;

  // Triage Callout Box
  const isEmergency = analysis.triageLevel === 'emergency_now';
  const isUrgent = analysis.triageLevel === 'urgent_vet';
  if (isEmergency) {
    doc.setFillColor(254, 242, 242);
    doc.setDrawColor(220, 38, 38);
  } else if (isUrgent) {
    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(217, 119, 6);
  } else {
    doc.setFillColor(240, 253, 250);
    doc.setDrawColor(15, 118, 110);
  }
  doc.setLineWidth(1);
  doc.roundedRect(margin, y, maxWidth, 34, 4, 4, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(isEmergency ? 185 : isUrgent ? 180 : 15, isEmergency ? 28 : isUrgent ? 83 : 118, isEmergency ? 28 : isUrgent ? 9 : 110);
  doc.text(`${t.pdf.priorityPrefix}: ${triageLabelMap[analysis.triageLevel]}`, margin + 12, y + 21);
  y += 50;

  // Patient Information & Photo Thumbnail Row
  writeSectionHeader(t.pdf.sec1);
  const startPatientY = y;
  const infoWidth = imageThumbnailDataUrl ? maxWidth - 155 : maxWidth;
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  const patientLines = [
    `${t.pdf.patientName}: ${dog?.name || '-'}`,
    `${t.pdf.breedMix}: ${dog?.breed || '-'}`,
    `${t.pdf.ageWeightSex}: ${dog?.ageYears ?? '?'} yrs  ·  ${dog?.weightKg ?? '?'} kg  ·  ${dog?.sex || '-'}`,
    `${t.pdf.allergies}: ${dog?.allergies || '-'}`,
    `${t.pdf.medications}: ${dog?.medications || '-'}`,
    `${t.pdf.primaryVet}: ${dog?.vetClinicName || '-'} ${dog?.vetClinicPhone ? `(${dog.vetClinicPhone})` : ''}`,
  ];
  for (const line of patientLines) {
    const wrapped = doc.splitTextToSize(line, infoWidth) as string[];
    for (const wl of wrapped) {
      doc.text(wl, margin, y);
      y += 14;
    }
  }

  if (imageThumbnailDataUrl) {
    try {
      doc.addImage(imageThumbnailDataUrl, 'JPEG', pageWidth - margin - 138, startPatientY - 4, 138, 104);
      y = Math.max(y, startPatientY + 112);
    } catch {
      y += 8;
    }
  } else {
    y += 8;
  }

  if (ownerNotes?.trim()) {
    writeBodyText(ownerNotes.trim(), t.pdf.ownerNotes);
  }

  writeSectionHeader(t.pdf.sec2);
  writeBodyText(analysis.howDogFeels, t.pdf.howFeels);
  writeBodyText(analysis.illnessPossibilities, t.pdf.illness);
  writeBodyText(
    `${analysis.imageQualityStatus.toUpperCase()} — ${analysis.imageQualityNotes}`,
    t.pdf.clarity
  );

  writeSectionHeader(t.pdf.sec3);
  writeBodyText('', t.pdf.visualCues);
  writeBulletList(analysis.visualObservations);
  writeBodyText('', t.pdf.limitations);
  writeBulletList(analysis.limitationsFromPhoto);

  if (analysis.emergencySteps && analysis.emergencySteps.length > 0) {
    writeSectionHeader(t.pdf.sec4);
    writeBulletList(analysis.emergencySteps);
  }

  writeSectionHeader(t.pdf.sec5);
  writeBodyText('', t.pdf.doRec);
  writeBulletList(analysis.actionableDo);
  writeBodyText('', t.pdf.avoidRec);
  writeBulletList(analysis.actionableAvoid);
  writeBodyText('', t.pdf.questionsRec);
  writeBulletList(analysis.vetQuestions);

  if (recentLogs && recentLogs.length > 0) {
    writeSectionHeader(t.pdf.sec6);
    const slice = recentLogs.slice(0, 8);
    doc.setFont('courier', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    ensureSpace(22);
    doc.text('DATE        COMFORT  ENERGY  APPETITE  WEIGHT    HYDRATION', margin, y);
    y += 14;
    doc.setFont('courier', 'normal');
    doc.setTextColor(30, 41, 59);
    for (const log of slice) {
      ensureSpace(16);
      const wStr = log.weightKg ? `${log.weightKg.toFixed(1)}kg` : '--   ';
      const row = `${log.recordedDate}   ${String(log.comfortScore).padEnd(2)}/10    ${String(log.energyScore).padEnd(2)}/10   ${String(log.appetiteScore).padEnd(2)}/10     ${wStr.padEnd(8)}  ${log.hydrationStatus}`;
      doc.text(row, margin, y);
      y += 14;
    }
    y += 6;
  }

  if (analysis.verifiedSources && analysis.verifiedSources.length > 0) {
    writeSectionHeader(t.pdf.sec7);
    for (const src of analysis.verifiedSources) {
      const badge = src.verifiedByProfessional ? '[DVM-Reviewed Source]' : '[Web Source]';
      const text = `${badge} ${src.publisher} — ${src.title}\n${src.url}`;
      const lines = doc.splitTextToSize(text, maxWidth) as string[];
      ensureSpace(lines.length * 13 + 6);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);
      for (const line of lines) {
        doc.text(line, margin, y);
        y += 13;
      }
      y += 4;
    }
  }

  if (chatHistory && chatHistory.length > 0) {
    writeSectionHeader(t.pdf.secChat);
    for (const msg of chatHistory.slice(-10)) {
      const prefix = msg.role === 'user' ? (t.pdf.owner || 'Owner') : 'CaninePulse AI';
      writeBodyText(msg.text, prefix);
    }
  }

  // Disclaimer Footer on last page
  ensureSpace(46);
  y += 6;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 14;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  const dLines = doc.splitTextToSize(t.pdf.disclaimer, maxWidth) as string[];
  for (const dl of dLines) {
    doc.text(dl, margin, y);
    y += 11;
  }

  const safeName = (dog?.name || 'dog').replace(/[^a-zA-Z0-9_-]/g, '_');
  const datePart = new Date().toISOString().slice(0, 10);
  doc.save(params.filename || `CaninePulse_Vet_Report_${safeName}_${datePart}.pdf`);
}
