import React from 'react';
import {
  Eye,
  EyeOff,
  ExternalLink,
  ShieldCheck,
  Info,
  HelpCircle,
  Sparkles,
  KeyRound,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  getAISettings,
  saveAISettings,
  fetchAvailableModels,
  getEnvKeyStatus,
  refreshEnvKeyStatus,
  saveEnvKeys,
  deleteEnvKey,
  isAIConfigured,
} from '../../lib/geminiClient';
import {
  AISettings,
  AIProviderType,
  DEFAULT_AI_SETTINGS,
  EnvKeyStatusMap,
  RemoteKeyProvider,
} from '../../types/ai';
import { LocalLLMSettings } from './LocalLLMSettings';

const REMOTE_PROVIDERS: Array<{
  id: RemoteKeyProvider;
  label: string;
  envVar: string;
  placeholder: string;
}> = [
  { id: 'gemini', label: 'Google Gemini', envVar: 'GEMINI_API_KEY', placeholder: 'AIza...' },
  { id: 'openai', label: 'OpenAI', envVar: 'OPENAI_API_KEY', placeholder: 'sk-...' },
  { id: 'openrouter', label: 'OpenRouter', envVar: 'OPENROUTER_API_KEY', placeholder: 'sk-or-...' },
  { id: 'custom', label: 'Provedor Customizado', envVar: 'CUSTOM_AI_API_KEY', placeholder: 'sk-...' },
];

const PROVIDER_DEFAULTS: Record<AIProviderType, { baseUrl: string; model: string }> = {
  offline: { baseUrl: '', model: '' },
  gemini: { baseUrl: '', model: 'gemini-4-hydrogen' },
  openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  openrouter: { baseUrl: 'https://openrouter.ai/api/v1', model: 'google/gemini-2.5-flash' },
  ollama: { baseUrl: 'http://localhost:11434', model: 'llama3.2' },
  custom: { baseUrl: 'http://localhost:1234/v1', model: '' },
  local: { baseUrl: '', model: '' },
};

const GEMINI_PRESETS = [
  'gemini-4-hydrogen',
  'gemini-3.8-flash',
  'gemini-3.1-flash-lite',
  'gemini-4-neon',
];

export const VoiceSettings = () => {
  const [aiSettings, setAiSettings] = React.useState<AISettings>(getAISettings);
  const [envStatus, setEnvStatus] = React.useState<EnvKeyStatusMap>(getEnvKeyStatus);
  const [keyInputs, setKeyInputs] = React.useState<Partial<Record<RemoteKeyProvider, string>>>({});
  const [visibleKeys, setVisibleKeys] = React.useState<Partial<Record<RemoteKeyProvider, boolean>>>({});
  const [availableModels, setAvailableModels] = React.useState<string[]>([]);
  const [isLoadingModels, setIsLoadingModels] = React.useState(false);
  const [saveSuccess, setSaveSuccess] = React.useState(false);
  const [isSavingEnv, setIsSavingEnv] = React.useState(false);
  const [envFeedback, setEnvFeedback] = React.useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  React.useEffect(() => {
    refreshEnvKeyStatus().then((status) => setEnvStatus(status));
    const sync = () => {
      setAiSettings(getAISettings());
      setEnvStatus(getEnvKeyStatus());
    };
    window.addEventListener('ctfl-ai-settings-updated', sync);
    return () => window.removeEventListener('ctfl-ai-settings-updated', sync);
  }, []);

  const handleSelectProvider = (nextProvider: AIProviderType) => {
    setAvailableModels([]);
    setAiSettings((prev) => {
      const updatedProfiles = {
        ...(prev.providerProfiles || {}),
        [prev.provider]: {
          baseUrl: prev.baseUrl,
          model: prev.model,
        },
      };
      const savedProfile = updatedProfiles[nextProvider];
      const defaults = PROVIDER_DEFAULTS[nextProvider];
      return {
        ...prev,
        provider: nextProvider,
        baseUrl: savedProfile?.baseUrl !== undefined ? savedProfile.baseUrl : defaults.baseUrl,
        model: savedProfile?.model !== undefined ? savedProfile.model : defaults.model,
        providerProfiles: updatedProfiles,
      };
    });
  };

  const handleFetchModels = async () => {
    if (!aiSettings.baseUrl) return;
    setIsLoadingModels(true);
    try {
      const models = await fetchAvailableModels(aiSettings.baseUrl, undefined, aiSettings.provider);
      setAvailableModels(models);
    } finally {
      setIsLoadingModels(false);
    }
  };

  const handleSaveAISettings = () => {
    saveAISettings(aiSettings);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const handleSaveEnvKeys = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnvFeedback(null);
    const hasPendingInput = Object.values(keyInputs).some((v) => typeof v === 'string' && v.trim().length > 0);
    if (!hasPendingInput) {
      setEnvFeedback({ type: 'err', text: 'Preencha pelo menos uma chave para gravar no arquivo .env.' });
      return;
    }

    setIsSavingEnv(true);
    try {
      const updated = await saveEnvKeys(keyInputs);
      setEnvStatus(updated);
      setKeyInputs({});
      setEnvFeedback({ type: 'ok', text: 'Chaves gravadas no arquivo .env com segurança.' });
      setTimeout(() => setEnvFeedback(null), 3500);
    } catch (err: any) {
      setEnvFeedback({ type: 'err', text: err?.message || 'Erro ao gravar chaves no .env.' });
    } finally {
      setIsSavingEnv(false);
    }
  };

  const handleDeleteEnvKey = async (provider: RemoteKeyProvider) => {
    setEnvFeedback(null);
    try {
      const updated = await deleteEnvKey(provider);
      setEnvStatus(updated);
      setEnvFeedback({ type: 'ok', text: `Chave ${envStatus[provider].envVar} removida do .env.` });
      setTimeout(() => setEnvFeedback(null), 3000);
    } catch (err: any) {
      setEnvFeedback({ type: 'err', text: err?.message || 'Erro ao remover chave.' });
    }
  };

  const handleReloadEnv = async () => {
    const refreshed = await refreshEnvKeyStatus();
    setEnvStatus(refreshed);
    setEnvFeedback({ type: 'ok', text: 'Status do arquivo .env recarregado.' });
    setTimeout(() => setEnvFeedback(null), 2500);
  };

  const isRemoteProvider =
    aiSettings.provider === 'gemini' ||
    aiSettings.provider === 'openai' ||
    aiSettings.provider === 'openrouter' ||
    aiSettings.provider === 'custom';

  const activeEnvInfo = isRemoteProvider
    ? envStatus[aiSettings.provider as RemoteKeyProvider]
    : null;
  const activeReady = isAIConfigured(aiSettings);

  return (
    <div className="space-y-10 max-w-4xl pb-6">
      {/* Page Header */}
      <header className="space-y-2">
        <h2 className="text-3xl font-black text-white tracking-tight">Provedor de Inteligência Artificial</h2>
        <p className="text-white/40 font-medium">
          Configure múltiplos provedores remotos (chaves no arquivo <code className="text-blue-300">.env</code>) ou rode modelos 100% offline com Ollama e GGUF local.
        </p>
      </header>

      {/* Grid containing Config, Multi-Key Vault & Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
        {/* Left Column: AI CONFIGURATION + MULTI-KEY .ENV VAULT (Span 3) */}
        <div className="lg:col-span-3 space-y-8">
          {/* Active Provider Card */}
          <div className="glass-panel p-8 space-y-6 border-white/10 relative overflow-hidden bg-white/5">
            <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />

            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/5 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white leading-tight">Provedor Ativo (Cérebro)</h3>
                  <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold mt-1">
                    Preferências salvas no SQLite local
                  </p>
                </div>
              </div>

              <div className="flex gap-1.5 flex-wrap justify-end">
                {(['gemini', 'openai', 'openrouter', 'custom', 'ollama', 'local'] as AIProviderType[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handleSelectProvider(p)}
                    className={`text-xs px-3 py-1.5 rounded-lg font-semibold uppercase tracking-wider border transition-colors cursor-pointer ${
                      aiSettings.provider === p
                        ? 'bg-sky-500 border-sky-400 text-slate-950'
                        : 'bg-[#121b2b] border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {aiSettings.provider === 'local' ? (
              <LocalLLMSettings
                settings={aiSettings}
                onUpdate={(updates) => setAiSettings((prev) => ({ ...prev, ...updates }))}
              />
            ) : (
              <div className="space-y-6">
                {/* Key / Runtime status indicator */}
                <div
                  className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                    activeReady
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                      : 'bg-amber-500/10 border-amber-500/25 text-amber-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {activeReady ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                    <div>
                      {activeEnvInfo ? (
                        activeEnvInfo.configured ? (
                          <span>
                            Chave <strong>{activeEnvInfo.envVar}</strong> ativa no <code className="text-white/80">.env</code>{' '}
                            (<code className="text-emerald-200">{activeEnvInfo.masked}</code>)
                          </span>
                        ) : (
                          <span>
                            Configure <strong>{activeEnvInfo.envVar}</strong> no cofre <code className="text-white/80">.env</code> abaixo para ativar este provedor.
                          </span>
                        )
                      ) : (
                        <span>Modo local Ollama — não exige chave de API.</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Base URL */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-300">
                    Base URL (API)
                  </label>
                  <input
                    type="text"
                    value={aiSettings.baseUrl}
                    onChange={(e) => setAiSettings((prev) => ({ ...prev, baseUrl: e.target.value }))}
                    placeholder={
                      aiSettings.provider === 'ollama'
                        ? 'http://localhost:11434'
                        : aiSettings.provider === 'gemini'
                          ? 'Padrão SDK Oficial Google Gemini (deixe vazio)'
                          : 'https://api...'
                    }
                    className="w-full bg-[#090d16] border border-slate-800 rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>

                {/* Model Selection */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-300">
                      Modelo Selecionado
                    </label>
                    <button
                      type="button"
                      onClick={handleFetchModels}
                      disabled={isLoadingModels || !aiSettings.baseUrl}
                      className="text-xs text-sky-400 hover:text-sky-300 font-semibold disabled:opacity-30 cursor-pointer"
                    >
                      {isLoadingModels ? 'Carregando...' : 'Carregar Modelos Disponíveis'}
                    </button>
                  </div>

                  {aiSettings.provider === 'gemini' && (
                    <div className="flex gap-2 flex-wrap">
                      {GEMINI_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setAiSettings((prev) => ({ ...prev, model: preset }))}
                          className={`text-xs font-mono px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                            aiSettings.model === preset
                              ? 'bg-sky-500 border-sky-400 text-slate-950 font-bold'
                              : 'bg-[#121b2b] border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2 flex-wrap">
                    {availableModels.length > 0 ? (
                      availableModels.slice(0, 12).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setAiSettings((prev) => ({ ...prev, model: m }))}
                          className={`text-xs font-mono px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                            aiSettings.model === m
                              ? 'bg-sky-500 border-sky-400 text-slate-950 font-bold'
                              : 'bg-[#121b2b] border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          {m}
                        </button>
                      ))
                    ) : (
                      <input
                        type="text"
                        value={aiSettings.model}
                        onChange={(e) => setAiSettings((prev) => ({ ...prev, model: e.target.value }))}
                        placeholder="Ex: gemini-4-hydrogen, gpt-4o-mini, llama3.2"
                        className="w-full bg-[#090d16] border border-slate-800 rounded-xl py-3 px-4 text-sm font-mono text-white focus:outline-none focus:border-sky-400"
                      />
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Save Provider Preferences Button */}
            <div className="flex items-center gap-4 pt-2">
              <button
                type="button"
                onClick={handleSaveAISettings}
                className="flex items-center justify-center gap-2 px-8 py-3 bg-blue-500 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-blue-500/10 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
              >
                {saveSuccess ? 'Provedor Salvo no SQLite!' : 'Salvar Provedor Ativo'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setAiSettings(DEFAULT_AI_SETTINGS);
                  saveAISettings(DEFAULT_AI_SETTINGS);
                }}
                className="text-[10px] text-white/25 hover:text-rose-400 font-bold uppercase tracking-widest transition-colors cursor-pointer"
              >
                Resetar Padrão
              </button>
            </div>
          </div>

          {/* Multi-Provider .env Key Vault */}
          <form
            onSubmit={handleSaveEnvKeys}
            className="glass-panel p-8 space-y-6 border-white/10 bg-white/5"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/5 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white leading-tight">
                    Cofre Multi-Provedores (.env)
                  </h3>
                  <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold mt-1">
                    Salve múltiplas chaves remotas direto no arquivo .env
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleReloadEnv}
                className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-white/50 hover:text-white bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg cursor-pointer"
                title="Reler arquivo .env do disco"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reler .env
              </button>
            </div>

            {envFeedback && (
              <div
                className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
                  envFeedback.type === 'ok'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {envFeedback.type === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{envFeedback.text}</span>
              </div>
            )}

            <div className="space-y-4">
              {REMOTE_PROVIDERS.map((item) => {
                const status = envStatus[item.id];
                const isVisible = Boolean(visibleKeys[item.id]);
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-black/25 border border-white/10 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-white">{item.label}</span>
                        <code className="text-[10px] text-blue-300 bg-blue-500/10 px-2 py-0.5 rounded">
                          {item.envVar}
                        </code>
                      </div>

                      <div className="flex items-center gap-2">
                        {status?.configured ? (
                          <>
                            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                              Configurada ({status.masked})
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteEnvKey(item.id)}
                              className="p-1.5 rounded-lg text-white/30 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                              title={`Remover ${item.envVar} do .env`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <span className="text-[10px] font-bold text-white/30 bg-white/5 border border-white/10 px-2.5 py-0.5 rounded-full">
                            Não configurada
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="relative">
                      <input
                        type={isVisible ? 'text' : 'password'}
                        value={keyInputs[item.id] || ''}
                        onChange={(e) =>
                          setKeyInputs((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder={
                          status?.configured
                            ? `Nova chave para substituir ${item.envVar}...`
                            : `Cole sua chave ${item.placeholder}`
                        }
                        autoComplete="off"
                        className="w-full bg-black/40 border border-white/10 rounded-xl py-2.5 px-3.5 pr-10 text-xs text-white focus:outline-none focus:border-emerald-500/50"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setVisibleKeys((prev) => ({ ...prev, [item.id]: !isVisible }))
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/25 hover:text-white cursor-pointer"
                      >
                        {isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-white/40">
                Você também pode editar o arquivo <code className="text-white/70">.env</code> diretamente no disco.
              </p>
              <button
                type="submit"
                disabled={isSavingEnv}
                className="flex items-center justify-center gap-2 px-6 py-3 bg-emerald-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-emerald-500/15 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
              >
                {isSavingEnv ? 'Gravando...' : 'Salvar Chaves no .env'}
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: MANUAL & PRIVACY (Span 2) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel p-6 bg-gradient-to-br from-blue-500/10 to-indigo-500/5 border-white/5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />

            <h3 className="text-xs font-black text-white/30 uppercase tracking-[0.2em] mb-5 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-400" />
              Segurança &amp; Arquitetura Local
            </h3>

            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="w-1 bg-blue-500/30 rounded-full flex-shrink-0" />
                <div>
                  <p className="text-xs font-black text-white">Zero Browser Storage</p>
                  <p className="text-[11px] text-white/50 leading-relaxed mt-1">
                    Nenhuma chave ou configuração fica no navegador. Segredos permanecem apenas no <code className="text-white/70">.env</code> do servidor e preferências vão para o SQLite local.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="w-1 bg-emerald-500/30 rounded-full flex-shrink-0" />
                <div>
                  <p className="text-xs font-black text-white">Multi-Provedores Simultâneos</p>
                  <p className="text-[11px] text-white/50 leading-relaxed mt-1">
                    Mantenha Gemini, OpenAI, OpenRouter, Ollama e GGUF configurados ao mesmo tempo e alterne o provedor ativo quando quiser.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="w-1 bg-purple-500/30 rounded-full flex-shrink-0" />
                <div>
                  <p className="text-xs font-black text-white">RAG Automático com Syllabus 4.0.1</p>
                  <p className="text-[11px] text-white/50 leading-relaxed mt-1">
                    O servidor local busca trechos relevantes da Knowledge Base antes de consultar o provedor ativo.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="glass-panel p-6 border-white/5 space-y-5 bg-black/20">
            <h3 className="text-xs font-black text-white/30 uppercase tracking-[0.2em] flex items-center gap-2 border-b border-white/5 pb-3">
              <HelpCircle className="w-4 h-4 text-purple-400" />
              Guia Rápido (Multi-Chaves &amp; Local)
            </h3>

            <ol className="space-y-4 font-sans text-xs">
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-white/5 border border-white/10 text-white font-bold flex items-center justify-center text-[10px]">
                  1
                </span>
                <p className="text-white/70 leading-relaxed pt-0.5">
                  Para usar Gemini gratuito, gere uma chave no{' '}
                  <a
                    href="https://aistudio.google.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 font-extrabold hover:underline inline-flex items-center gap-1"
                  >
                    Google AI Studio <ExternalLink className="w-3 h-3" />
                  </a>{' '}
                  e salve em <code className="text-blue-300">GEMINI_API_KEY</code> no cofre <code className="text-white/80">.env</code>.
                </p>
              </li>

              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-white/5 border border-white/10 text-white font-bold flex items-center justify-center text-[10px]">
                  2
                </span>
                <p className="text-white/70 leading-relaxed pt-0.5">
                  Para Ollama, selecione <strong className="text-white font-bold">ollama</strong>, mantenha{' '}
                  <code className="text-blue-300">http://localhost:11434</code> e clique em{' '}
                  <strong className="text-white font-bold">Carregar Modelos Disponíveis</strong>.
                </p>
              </li>

              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-white/5 border border-white/10 text-white font-bold flex items-center justify-center text-[10px]">
                  3
                </span>
                <p className="text-white/70 leading-relaxed pt-0.5">
                  Cada provedor guarda sua própria URL e modelo no SQLite — basta trocar o provedor ativo no topo e salvar.
                </p>
              </li>
            </ol>

            <div className="p-3 bg-indigo-500/5 rounded-xl border border-indigo-500/10 flex gap-2">
              <Info className="w-4 h-4 text-indigo-400 mt-0.5 flex-shrink-0" />
              <p className="text-[10px] text-indigo-300 leading-relaxed">
                As configurações de leitura em voz alta (TTS, velocidade e volume) ficam na aba{' '}
                <strong>Voz &amp; Áudio</strong> e também são salvas no SQLite.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
