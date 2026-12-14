import crypto from 'node:crypto';
import { getDatabase } from '../db/database';
import type { LocalAuthSession, LocalAuthUser } from '../types/auth';

function safeJsonParse<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

const USER_KEY = 'auth_user_v1';
const SESSION_KEY = 'auth_session_v1';

export function isValidEmail(email: string): boolean {
  const e = (email || '').trim();
  if (!e) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

export function validatePasswordStrength(password: string): { ok: boolean; reason?: string } {
  const p = password || '';
  if (p.length < 6) return { ok: false, reason: 'Senha muito curta (mínimo 6 caracteres).' };
  if (p.length > 128) return { ok: false, reason: 'Senha muito longa.' };
  // simple heuristic: avoid super weak passwords
  const weak = new Set(['123456', '1234567', '12345678', 'password', 'senha', 'qwerty']);
  if (weak.has(p.toLowerCase())) return { ok: false, reason: 'Senha muito fraca.' };
  return { ok: true };
}

function pbkdf2Hash(password: string, saltHex: string): string {
  const salt = Buffer.from(saltHex, 'hex');
  const iterations = 120_000;
  const keylen = 32;
  const digest = 'sha256';
  const dk = crypto.pbkdf2Sync(password, salt, iterations, keylen, digest);
  return `pbkdf2_sha256$${iterations}$${saltHex}$${dk.toString('hex')}`;
}

function constantTimeEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export function hashPassword(password: string): string {
  const saltHex = crypto.randomBytes(16).toString('hex');
  return pbkdf2Hash(password, saltHex);
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [alg, iterStr, saltHex] = stored.split('$');
    if (alg !== 'pbkdf2_sha256') return false;
    const it = Number(iterStr);
    if (!Number.isFinite(it) || it < 10_000) return false;
    if (!/^[0-9a-f]+$/i.test(saltHex || '') || saltHex.length < 16) return false;
    const expected = pbkdf2Hash(password, saltHex);
    return constantTimeEqual(expected, stored);
  } catch {
    return false;
  }
}

async function getSetting<T>(key: string): Promise<T | null> {
  const db = await getDatabase();
  const row = await db.get('SELECT value FROM app_settings WHERE key = ?', [key]);
  if (!row?.value) return null;
  return safeJsonParse<T>(row.value);
}

async function setSetting(key: string, value: any): Promise<void> {
  const db = await getDatabase();
  await db.run(
    'INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)',
    [key, JSON.stringify(value), Date.now()]
  );
}

export async function getLocalAuthUser(): Promise<LocalAuthUser | null> {
  return getSetting<LocalAuthUser>(USER_KEY);
}

export async function getLocalAuthSession(): Promise<LocalAuthSession | null> {
  return getSetting<LocalAuthSession>(SESSION_KEY);
}

export async function signupLocalUser(input: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}): Promise<{ user: Omit<LocalAuthUser, 'passwordHash'>; session: LocalAuthSession }> {
  const firstName = (input.firstName || '').trim();
  const lastName = (input.lastName || '').trim();
  const email = (input.email || '').trim().toLowerCase();
  const password = input.password || '';

  if (!firstName) throw new Error('Nome é obrigatório.');
  if (!lastName) throw new Error('Sobrenome é obrigatório.');
  if (!isValidEmail(email)) throw new Error('Email inválido.');

  const pw = validatePasswordStrength(password);
  if (!pw.ok) throw new Error(pw.reason || 'Senha inválida.');

  const existing = await getLocalAuthUser();
  if (existing && existing.email === email) {
    throw new Error('Usuário já cadastrado.');
  }
  if (existing && existing.email !== email) {
    throw new Error('Este app já tem um usuário cadastrado (modo local).');
  }

  const now = Date.now();
  const user: LocalAuthUser = {
    firstName,
    lastName,
    email,
    passwordHash: hashPassword(password),
    createdAt: now,
    updatedAt: now,
  };

  const session: LocalAuthSession = { email, loggedInAt: now };

  await setSetting(USER_KEY, user);
  await setSetting(SESSION_KEY, session);

  const safeUser = {
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
  return { user: safeUser, session };
}

// Per-identity login throttle (AXET-0aa137f2): keyed by sha256(email), NOT a
// single global key, so one attacker cannot lock out every user.
const THROTTLE_KEY = 'auth_login_throttle_v1';
const THROTTLE_WINDOW_MS = 15 * 60_000;
const THROTTLE_MAX_ATTEMPTS = 10;

type ThrottleEntry = { count: number; firstAttemptAt: number };
type ThrottleMap = Record<string, ThrottleEntry>;

function identityKey(email: string): string {
  return crypto.createHash('sha256').update(email.toLowerCase()).digest('hex');
}

async function getThrottleMap(): Promise<ThrottleMap> {
  return (await getSetting<ThrottleMap>(THROTTLE_KEY)) || {};
}

async function assertNotThrottled(key: string): Promise<void> {
  const map = await getThrottleMap();
  const entry = map[key];
  if (entry && Date.now() - entry.firstAttemptAt < THROTTLE_WINDOW_MS && entry.count >= THROTTLE_MAX_ATTEMPTS) {
    throw new Error('Muitas tentativas de login. Tente novamente mais tarde.');
  }
}

async function registerFailedAttempt(key: string): Promise<void> {
  const map = await getThrottleMap();
  const now = Date.now();
  const entry = map[key];
  if (!entry || now - entry.firstAttemptAt >= THROTTLE_WINDOW_MS) {
    map[key] = { count: 1, firstAttemptAt: now };
  } else {
    entry.count += 1;
  }
  // Bound the map size defensively.
  const keys = Object.keys(map);
  if (keys.length > 1000) {
    for (const k of keys) {
      if (now - map[k].firstAttemptAt >= THROTTLE_WINDOW_MS) delete map[k];
    }
  }
  await setSetting(THROTTLE_KEY, map);
}

async function clearThrottle(key: string): Promise<void> {
  // Clear only this identity's throttle state on success (AXET-0aa137f2).
  const map = await getThrottleMap();
  if (map[key]) {
    delete map[key];
    await setSetting(THROTTLE_KEY, map);
  }
}

export async function loginLocalUser(input: { email: string; password: string }): Promise<{ session: LocalAuthSession }> {
  const email = (input.email || '').trim().toLowerCase();
  const password = input.password || '';

  const key = identityKey(email);
  await assertNotThrottled(key);

  const user = await getLocalAuthUser();

  // Uniform failure messages + dummy verification to prevent user enumeration
  // and timing side-channels (AXET-6fe9d118).
  const INVALID = 'Email ou senha inválidos.';
  if (!user) {
    verifyPassword(password || 'x', 'pbkdf2_sha256$120000$0000000000000000$0000');
    await registerFailedAttempt(key);
    throw new Error(INVALID);
  }
  if (user.email !== email) {
    verifyPassword(password || 'x', user.passwordHash);
    await registerFailedAttempt(key);
    throw new Error(INVALID);
  }
  if (!verifyPassword(password, user.passwordHash)) {
    await registerFailedAttempt(key);
    throw new Error(INVALID);
  }

  await clearThrottle(key);
  const session: LocalAuthSession = { email, loggedInAt: Date.now() };
  await setSetting(SESSION_KEY, session);
  return { session };
}

export async function logoutLocalUser(): Promise<void> {
  await setSetting(SESSION_KEY, null);
}

export async function resetLocalUser(): Promise<void> {
  await setSetting(USER_KEY, null);
  await setSetting(SESSION_KEY, null);
}
