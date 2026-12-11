import React from 'react';
import { loginLocal, signupLocal, getLocalSession } from '../../lib/localAuthClient';

export function LocalAuthGate({
  onAuthenticated,
}: {
  onAuthenticated: (displayName: string) => void;
}) {
  const [mode, setMode] = React.useState<'signup' | 'login'>('signup');
  const [busy, setBusy] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [firstName, setFirstName] = React.useState('');
  const [lastName, setLastName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [passwordConfirm, setPasswordConfirm] = React.useState('');

  React.useEffect(() => {
    let active = true;
    getLocalSession()
      .then((sess) => {
        if (!active) return;
        if (sess?.email) {
          // auto-login already active
          onAuthenticated('Estudante');
        }
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [onAuthenticated]);

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { user } = await signupLocal({
          firstName,
          lastName,
          email,
          password,
          passwordConfirm,
        });
        onAuthenticated(`${user.firstName} ${user.lastName}`.trim());
      } else {
        await loginLocal({ email, password });
        onAuthenticated('Estudante');
      }
    } catch (e: any) {
      setError(e?.message || 'Falha.');
    } finally {
      setBusy(false);
    }
  };

  if (busy) {
    return (
      <div className="h-dvh w-full flex items-center justify-center bg-[#090d16] text-sky-400">
        Carregando…
      </div>
    );
  }

  return (
    <div className="min-h-dvh w-full bg-[#090d16] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-xl astryx-panel p-7 sm:p-8 space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-bold tracking-tight">Conta local</h2>
          <p className="text-sm text-slate-400">
            Este cadastro cria uma identidade local (no seu SQLite) para permitir, no futuro, proteger áreas
            administrativas e guardar segredos com segurança. Se você esquecer a senha, será necessário fazer
            um reset local e reconfigurar chaves.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`px-3 py-2 rounded-lg text-xs font-semibold border ${
              mode === 'signup'
                ? 'bg-sky-500 text-slate-950 border-sky-400'
                : 'bg-transparent text-slate-300 border-slate-700'
            }`}
          >
            Cadastrar
          </button>
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`px-3 py-2 rounded-lg text-xs font-semibold border ${
              mode === 'login'
                ? 'bg-sky-500 text-slate-950 border-sky-400'
                : 'bg-transparent text-slate-300 border-slate-700'
            }`}
          >
            Entrar
          </button>
        </div>

        {mode === 'signup' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Nome</label>
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full bg-[#090d16] border border-slate-800 rounded-xl py-3 px-4 text-white text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Sobrenome</label>
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full bg-[#090d16] border border-slate-800 rounded-xl py-3 px-4 text-white text-sm"
              />
            </div>
          </div>
        )}

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-300">Email</label>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-[#090d16] border border-slate-800 rounded-xl py-3 px-4 text-white text-sm"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-300">Senha</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-[#090d16] border border-slate-800 rounded-xl py-3 px-4 text-white text-sm"
          />
        </div>

        {mode === 'signup' && (
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Confirmar senha</label>
            <input
              type="password"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              className="w-full bg-[#090d16] border border-slate-800 rounded-xl py-3 px-4 text-white text-sm"
            />
          </div>
        )}

        {error && <div className="text-xs text-red-200 bg-red-500/10 border border-red-500/30 rounded-lg p-3">{error}</div>}

        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="w-full flex items-center justify-center gap-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 py-3.5 px-6 rounded-xl font-bold text-sm disabled:opacity-50"
        >
          {mode === 'signup' ? 'Cadastrar e entrar' : 'Entrar'}
        </button>

        <p className="text-xs text-slate-500">
          IA (offline/chaves) você configura depois em <strong className="text-slate-300">Configurações</strong>.
        </p>
      </div>
    </div>
  );
}
