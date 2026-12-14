import type express from 'express';
import { loginLocalUser, signupLocalUser, getLocalAuthSession, logoutLocalUser } from './localAuthService';

export function registerLocalAuthRoutes(app: express.Express) {
  app.get('/api/auth/local/session', async (_req, res) => {
    try {
      // SECURITY: do not disclose global session details to unauthenticated callers.
      const session = await getLocalAuthSession();
      res.json({ success: true, loggedIn: Boolean(session) });
    } catch {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  app.post('/api/auth/local/signup', async (req, res) => {
    try {
      const body = req.body || {};
      const result = await signupLocalUser({
        firstName: String(body.firstName || ''),
        lastName: String(body.lastName || ''),
        email: String(body.email || ''),
        password: String(body.password || ''),
      });
      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post('/api/auth/local/login', async (req, res) => {
    try {
      const body = req.body || {};
      const result = await loginLocalUser({
        email: String(body.email || ''),
        password: String(body.password || ''),
      });
      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post('/api/auth/local/logout', async (req, res) => {
    try {
      const session = await getLocalAuthSession();
      if (!session) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      // CSRF-oriented same-origin check for browser requests
      const host = req.get('host') || '';
      const origin = req.get('origin') || '';
      const referer = req.get('referer') || '';
      const candidate = origin || referer;
      if (candidate) {
        try {
          const u = new URL(candidate);
          if (u.host !== host) {
            return res.status(403).json({ error: 'Forbidden' });
          }
        } catch {
          return res.status(403).json({ error: 'Forbidden' });
        }
      }

      await logoutLocalUser();
      res.json({ success: true });
    } catch {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });
}
