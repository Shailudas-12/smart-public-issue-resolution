import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIREBASE_PROJECT_ID = 'smartpublicissuereporting';

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: FIREBASE_PROJECT_ID });

const adminAuth = getAuth(adminApp);

async function startServer() {
  const app = express();
  app.use(express.json());

  // Server-side verification of Firebase ID Token & admin custom claim (needs no IAM)
  app.post('/api/admin/verify', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        authorized: false,
        error: 'Missing authentication token.',
      });
      return;
    }

    const idToken = authHeader.slice(7).trim();
    if (!idToken || idToken.length < 20) {
      res.status(401).json({
        authorized: false,
        error: 'Invalid authentication token.',
      });
      return;
    }

    try {
      const decoded = await adminAuth.verifyIdToken(idToken);
      if (decoded.admin !== true) {
        res.status(403).json({
          authorized: false,
          error: "You don't have administrator permissions.",
        });
        return;
      }

      res.json({
        authorized: true,
        uid: decoded.uid,
        email: decoded.email ?? null,
        admin: true,
      });
    } catch {
      res.status(401).json({
        authorized: false,
        error: 'Session verification failed or expired. Please sign in again.',
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`CivicConnect server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
