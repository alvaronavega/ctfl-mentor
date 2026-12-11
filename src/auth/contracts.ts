export type AuthMode = 'personal' | 'server';

export interface SessionUser {
  id: string;
  email?: string;
  displayName?: string;
  roles?: string[];
}

export interface SessionInfo {
  authenticated: boolean;
  user: SessionUser | null;
}

export interface AuthProvider {
  mode: AuthMode;

  getSession(): Promise<SessionInfo>;
  signIn(payload: { email: string; password: string }): Promise<SessionInfo>;
  signOut(): Promise<void>;
}
