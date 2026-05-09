import type { VercelRequest, VercelResponse } from '@vercel/node';

// Cache the initialized app across warm invocations
let initializedApp: any = null;
let initPromise: Promise<any> | null = null;

async function getInitializedApp() {
  if (initializedApp) return initializedApp;

  if (!initPromise) {
    initPromise = (async () => {
      // Set Vercel flag BEFORE importing so server/index.ts skips listen()
      process.env.VERCEL = 'true';

      // Import server source directly — Vercel Node builder will bundle it
      const mod: any = await import('../server/index.ts');
      const app = mod.default;

      // Wait for initialization (MongoDB, routes, static files) — capped at ~6s inside server/index.ts
      if (mod.appReady && typeof mod.appReady.then === 'function') {
        await mod.appReady;
      }

      initializedApp = app;
      return app;
    })();
  }

  return initPromise;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const app = await getInitializedApp();
    return app(req, res);
  } catch (error) {
    console.error('Serverless function error:', error);

    if (!res.headersSent) {
      return res.status(500).json({
        error: 'Internal Server Error',
        message: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      });
    }
  }
}
