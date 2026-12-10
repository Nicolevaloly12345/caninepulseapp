import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  getHealthPayload,
  processAnalyzeDog,
  processEmergencyGuidance,
  processVetChat,
} from './server/geminiHandlers';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json(getHealthPayload());
  });

  app.post('/api/analyze-dog', async (req, res) => {
    const result = await processAnalyzeDog((req.body ?? {}) as Record<string, unknown>);
    return res.status(result.status).json(result.data);
  });

  app.post('/api/emergency-guidance', async (req, res) => {
    const result = await processEmergencyGuidance((req.body ?? {}) as Record<string, unknown>);
    return res.status(result.status).json(result.data);
  });

  app.post('/api/vet-chat', async (req, res) => {
    const result = await processVetChat((req.body ?? {}) as Record<string, unknown>);
    return res.status(result.status).json(result.data);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`CaninePulse server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CaninePulse server:', err);
  process.exit(1);
});
