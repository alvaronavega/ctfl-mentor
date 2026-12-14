import type { LocalAuthSession, LocalAuthUser } from '../types/auth';

type SignupPayload = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  passwordConfirm: string;
};

export async function signupLocal(payload: SignupPayload): Promise<{ user: Omit<LocalAuthUser, 'passwordHash'>; session: LocalAuthSession }> {
  if (!payload.firstName.trim()) throw new Error('Nome é obrigatório.');
  if (!payload.lastName.trim()) throw new Error('Sobrenome é obrigatório.');
  if (!payload.email.trim()) throw new Error('Email é obrigatório.');
  if (!payload.password) throw new Error('Senha é obrigatória.');
  if (payload.password !== payload.passwordConfirm) throw new Error('As senhas não conferem.');

  const res = await fetch('/api/auth/local/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: payload.firstName,
      lastName: payload.lastName,
      email: payload.email,
      password: payload.password,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Falha ao cadastrar.');
  return data;
}

export async function loginLocal(payload: { email: string; password: string }): Promise<{ session: LocalAuthSession }> {
  const res = await fetch('/api/auth/local/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Falha ao entrar.');
  return data;
}

export async function getLocalSession(): Promise<LocalAuthSession | null> {
  const res = await fetch('/api/auth/local/session', { credentials: 'same-origin' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return null;
  // Server only returns session details when this browser presents the
  // HttpOnly binding cookie; otherwise just { loggedIn: true } without email.
  return data.session || null;
}

export async function logoutLocal(): Promise<void> {
  await fetch('/api/auth/local/logout', { method: 'POST', credentials: 'same-origin' });
}
