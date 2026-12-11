import type { AuthMode, SessionInfo, SessionUser } from './contracts';

export function isAdminUser(user: SessionUser | null | undefined): boolean {
  return Boolean(user?.roles?.includes('admin'));
}

export function getAuthModeFromServerEnv(): AuthMode {
  const raw = typeof process !== 'undefined' ? String(process.env.AUTH_MODE || '').trim() : '';
  return raw === 'server' ? 'server' : 'personal';
}

// Temporary guard: until real auth is implemented, only allow admin routes in personal mode.
export function assertAdminRouteAllowed(session: SessionInfo | null, authMode: AuthMode): void {
  if (authMode !== 'personal') {
    throw new Error('Admin routes not enabled without authentication');
  }
  // In personal mode (single user), allow for now.
  void session;
}
