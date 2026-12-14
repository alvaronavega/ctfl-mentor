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
  // Compare fixed-length digests to avoid length-based early returns or exceptions
  // (timingSafeEqual throws if buffer lengths differ).
  const aDigest = crypto.createHash('sha256').update(a, 'utf8').digest();
  const bDigest = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(aDigest, bDigest);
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

const LOGIN_THROTTLE_KEY = 'auth_login_throttle_v1';

type LoginThrottleState = {
  failedCount: number;
  lockoutUntil: number;
  lastFailedAt: number;
};

function computeLockoutMs(failedCount: number): number {
  const threshold = 5;
  if (failedCount < threshold) return 0;
  const baseMs = 30_000;
  const exp = Math.min(failedCount - threshold, 5);
  const ms = baseMs * Math.pow(2, exp);
  return Math.min(ms, 15 * 60_000);
}

async function getLoginThrottleState(): Promise<LoginThrottleState> {
  const s = await getSetting<LoginThrottleState>(LOGIN_THROTTLE_KEY);
  const failedCount = Number(s?.failedCount ?? 0);
  const lockoutUntil = Number(s?.lockoutUntil ?? 0);
  const lastFailedAt = Number(s?.lastFailedAt ?? 0);
  return {
    failedCount: Number.isFinite(failedCount) && failedCount > 0 ? Math.floor(failedCount) : 0,
    lockoutUntil: Number.isFinite(lockoutUntil) && lockoutUntil > 0 ? Math.floor(lockoutUntil) : 0,
    lastFailedAt: Number.isFinite(lastFailedAt) && lastFailedAt > 0 ? Math.floor(lastFailedAt) : 0,
  };
}

async function recordFailedLoginAttempt(now: number): Promise<void> {
  const state = await getLoginThrottleState();
  const failedCount = (state.failedCount || 0) + 1;
  const lockoutMs = computeLockoutMs(failedCount);
  const lockoutUntil = lockoutMs > 0 ? now + lockoutMs : 0;
  await setSetting(LOGIN_THROTTLE_KEY, { failedCount, lockoutUntil, lastFailedAt: now } as LoginThrottleState);
}

async function clearLoginThrottleState(): Promise<void> {
  await setSetting(LOGIN_THROTTLE_KEY, { failedCount: 0, lockoutUntil: 0, lastFailedAt: 0 } as LoginThrottleState);
}

async function enforceLoginThrottle(now: number): Promise<void> {
  const state = await getLoginThrottleState();
  if (state.lockoutUntil && now < state.lockoutUntil) {
    throw new Error('Email ou senha inválidos.');
  }
}

export async function loginLocalUser(input: { email: string; password: string }): Promise<{ session: LocalAuthSession }> {
  const email = (input.email || '').trim().toLowerCase();
  const password = input.password || '';

  const now = Date.now();
  await enforceLoginThrottle(now);

  const user = await getLocalAuthUser();
  if (!user) throw new Error('Nenhum usuário cadastrado.');

  const ok = user.email === email && verifyPassword(password, user.passwordHash);
  if (!ok) {
    await recordFailedLoginAttempt(now);
    throw new Error('Email ou senha inválidos.');
  }

  await clearLoginThrottleState();

  const session: LocalAuthSession = { email, loggedInAt: now };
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
