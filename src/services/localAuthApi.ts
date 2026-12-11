import type express from 'express';
import { loginLocalUser, signupLocalUser, getLocalAuthSession, logoutLocalUser } from './localAuthService';

export function registerLocalAuthRoutes(app: express.Express) {
  app.get('/api/auth/local/session', async (_req, res) => {
    try {
      const session = await getLocalAuthSession();
      res.json({ success: true, session });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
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

  app.post('/api/auth/local/logout', async (_req, res) => {
    try {
      await logoutLocalUser();
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
}
