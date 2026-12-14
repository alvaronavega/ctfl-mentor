import type express from 'express';
import crypto from 'node:crypto';
import { loginLocalUser, signupLocalUser, getLocalAuthSession, logoutLocalUser } from './localAuthService';

const SESSION_COOKIE = 'rw_local_session';
const SESSION_HEADER = 'x-rw-local-session';

// Per-IP sliding-window rate limiter (shared helper for auth endpoints).
type RateBucket = { count: number; resetAt: number };
const rateBuckets = new Map<string, RateBucket>();
function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSec: 0 };
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }
  return { ok: true, retryAfterSec: 0 };
}
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rateBuckets) {
    if (v.resetAt <= now) rateBuckets.delete(k);
  }
}, 60_000).unref?.();

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

/** Token that binds the global local session to its holder (AXET-6b4f3a49). */
function computeSessionToken(session: { email: string; loggedInAt: number } | null): string | null {
  if (!session) return null;
  const secret = String(process.env.SESSION_BINDING_SECRET || process.env.ADMIN_SECRET || '').trim();
  const material = `${secret}|${session.email}|${session.loggedInAt}`;
  return sha256Hex(material);
}

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function extractRequestToken(req: any): string {
  const cookies = parseCookies(req?.headers?.cookie);
  return String(cookies[SESSION_COOKIE] || req?.headers?.[SESSION_HEADER] || '');
}

function setSessionCookie(res: any, token: string | null): void {
  const value = token
    ? `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${60 * 60 * 24 * 7}`
    : `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`;
  res.append('Set-Cookie', value);
}

/** Same-origin check for state-changing browser requests (AXET-265b4a6b). */
function isSameOriginOrTrusted(req: any): boolean {
  const origin = String(req?.headers?.origin || '');
  const referer = String(req?.headers?.referer || '');
  if (!origin && !referer) return true; // non-browser client (curl etc.)
  let host: string;
  try {
    host = String(req.headers.host || '');
    if (origin) {
      const u = new URL(origin);
      if (u.host === host) return true;
    }
    if (referer) {
      const u = new URL(referer);
      if (u.host === host) return true;
    }
  } catch {
    return false;
  }
  return false;
}

export function registerLocalAuthRoutes(app: express.Express) {
  app.get('/api/auth/local/session', async (req, res) => {
    try {
      const session = await getLocalAuthSession();
      const token = computeSessionToken(session);
      // Fast mitigation (AXET-6b4f3a49): session details are only disclosed to
      // requesters presenting the binding token issued at login/signup.
      if (!session) {
        res.json({ success: true, loggedIn: false });
        return;
      }
      const presented = extractRequestToken(req);
      if (!token || !presented || presented !== token) {
        res.json({ success: true, loggedIn: true });
        return;
      }
      res.json({ success: true, loggedIn: true, session });
    } catch (error: any) {
      res.status(500).json({ error: 'Falha ao consultar a sessão.' });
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
      setSessionCookie(res, computeSessionToken(result.session));
      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post('/api/auth/local/login', async (req, res) => {
    try {
      const ip = req.ip || req.socket?.remoteAddress || 'unknown';
      const rl = rateLimit(`auth:${ip}`, 20, 60_000);
      if (!rl.ok) {
        res.setHeader('Retry-After', String(rl.retryAfterSec));
        res.status(429).json({ error: 'Muitas tentativas. Tente novamente mais tarde.' });
        return;
      }
      const body = req.body || {};
      const result = await loginLocalUser({
        email: String(body.email || ''),
        password: String(body.password || ''),
      });
      setSessionCookie(res, computeSessionToken(result.session));
      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post('/api/auth/local/logout', async (req, res) => {
    try {
      // AXET-265b4a6b: require an existing session, bind the request to it and
      // enforce same-origin for browser requests (CSRF mitigation).
      if (!isSameOriginOrTrusted(req)) {
        res.status(403).json({ error: 'Requisição cross-origin recusada.' });
        return;
      }
      const session = await getLocalAuthSession();
      const token = computeSessionToken(session);
      const presented = extractRequestToken(req);
      if (!session || !token || presented !== token) {
        res.status(401).json({ error: 'Sessão inválida ou inexistente.' });
        return;
      }
      await logoutLocalUser();
      setSessionCookie(res, null);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: 'Falha ao encerrar a sessão.' });
    }
  });
}
