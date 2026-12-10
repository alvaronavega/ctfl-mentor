import React from 'react';
import {
  Volume2,
  ChevronDown,
  Play,
  Square,
  AlertCircle,
  Loader2,
  Globe,
  Cpu,
  Zap,
  ShieldCheck,
  Download,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  TTSSettings,
  TTSPrimaryProvider,
  TTSFallbackProvider,
  KokoroPtBrVoiceId,
  PiperPtBrVoiceId,
  KOKORO_PTBR_VOICES,
  PIPER_PTBR_VOICES,
  getTTSSettings,
  saveTTSSettings,
  getOnlinePtVoices,
  speakText,
  stopSpeech,
  loadKokoro,
  isKokoroReady,
  getStoredPiperVoices,
  downloadPiperVoice,
  removePiperVoice,
} from '../../lib/tts';

export type { TTSSettings };

export const AudioSettings = () => {
  const [ttsSettings, setTtsSettings] = React.useState<TTSSettings>(() => getTTSSettings());
  const [onlineVoices, setOnlineVoices] = React.useState<SpeechSynthesisVoice[]>([]);
  const [isTestSpeaking, setIsTestSpeaking] = React.useState(false);
  const [ttsStatus, setTtsStatus] = React.useState<string | null>(null);
  const [ttsError, setTtsError] = React.useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = React.useState<'saving' | 'saved' | null>(null);
  const [storedPiperVoices, setStoredPiperVoices] = React.useState<string[]>([]);
  const [kokoroReady, setKokoroReady] = React.useState<boolean>(() => isKokoroReady());
  const [downloadingTarget, setDownloadingTarget] = React.useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = React.useState<string | null>(null);

  const refreshCacheState = React.useCallback(async () => {
    const piperCached = await getStoredPiperVoices();
    setStoredPiperVoices(piperCached);
    setKokoroReady(isKokoroReady());
  }, []);

  const handleDownloadKokoro = React.useCallback(async () => {
    if (downloadingTarget) return;
    setTtsError(null);
    setDownloadingTarget('kokoro');
    setDownloadProgress('Iniciando download do Kokoro 82M (~92 MB)...');
    try {
      await loadKokoro((msg) => setDownloadProgress(msg));
      setKokoroReady(true);
      setDownloadProgress(null);
    } catch (err: any) {
      setTtsError(err?.message || 'Erro ao baixar o modelo Kokoro 82M.');
      setDownloadProgress(null);
    } finally {
      setDownloadingTarget(null);
    }
  }, [downloadingTarget]);

  const handleDownloadPiper = React.useCallback(
    async (voiceId: PiperPtBrVoiceId) => {
      if (downloadingTarget) return;
      setTtsError(null);
      setDownloadingTarget(voiceId);
      setDownloadProgress(`Baixando voz Piper (${voiceId})...`);
      try {
        await downloadPiperVoice(voiceId, (pct) => {
          setDownloadProgress(`Baixando voz Piper (${voiceId}): ${pct}%`);
        });
        await refreshCacheState();
        setDownloadProgress(null);
      } catch (err: any) {
        setTtsError(err?.message || `Erro ao baixar a voz Piper (${voiceId}).`);
        setDownloadProgress(null);
      } finally {
        setDownloadingTarget(null);
      }
    },
    [downloadingTarget, refreshCacheState]
  );

  React.useEffect(() => {
    if (saveFeedback !== 'saved') return;
    const t = setTimeout(() => setSaveFeedback(null), 2200);
    return () => clearTimeout(t);
  }, [saveFeedback]);

  const updateTtsSettings = React.useCallback(
    (newSettings: Partial<TTSSettings>) => {
      const updated = { ...getTTSSettings(), ...newSettings };
      setTtsSettings(updated);
      setSaveFeedback('saving');
      void saveTTSSettings(updated).then((ok) => {
        setSaveFeedback(ok ? 'saved' : null);
      });

      // Auto-download configured local voice models if not yet ready/cached
      if (!downloadingTarget) {
        if (
          (updated.primaryProvider === 'kokoro' || updated.fallbackProvider === 'kokoro') &&
          !kokoroReady
        ) {
          handleDownloadKokoro();
        } else if (
          updated.primaryProvider === 'piper' &&
          !storedPiperVoices.includes(updated.piperVoice)
        ) {
          handleDownloadPiper(updated.piperVoice);
        } else if (
          updated.fallbackProvider === 'piper' &&
          !storedPiperVoices.includes(updated.fallbackPiperVoice)
        ) {
          handleDownloadPiper(updated.fallbackPiperVoice);
        }
      }
    },
    [
      kokoroReady,
      storedPiperVoices,
      downloadingTarget,
      handleDownloadKokoro,
      handleDownloadPiper,
    ]
  );

  React.useEffect(() => {
    let active = true;
    const syncSettings = () => {
      if (active) setTtsSettings(getTTSSettings());
    };
    window.addEventListener('ctfl-tts-settings-updated', syncSettings);

    getStoredPiperVoices().then((piperCached) => {
      if (active) {
        setStoredPiperVoices(piperCached);
        setKokoroReady(isKokoroReady());
      }
    });

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return () => {
        active = false;
        window.removeEventListener('ctfl-tts-settings-updated', syncSettings);
      };
    }
    const synth = window.speechSynthesis;

    const loadOnlineVoices = () => {
      if (active) setOnlineVoices(getOnlinePtVoices());
    };

    loadOnlineVoices();
    synth.addEventListener('voiceschanged', loadOnlineVoices);
    const retryTimers = [200, 600, 1400].map((ms) => setTimeout(loadOnlineVoices, ms));

    return () => {
      active = false;
      window.removeEventListener('ctfl-tts-settings-updated', syncSettings);
      synth.removeEventListener('voiceschanged', loadOnlineVoices);
      retryTimers.forEach(clearTimeout);
      stopSpeech();
    };
  }, []);

  const handleTestVoice = () => {
    setTtsError(null);
    if (isTestSpeaking) {
      stopSpeech();
      setIsTestSpeaking(false);
      setTtsStatus(null);
      return;
    }

    speakText(
      'Olá! Eu sou o seu Mentor CTFL. Estou pronto para te ajudar a conquistar sua certificação com síntese de voz em português do Brasil.',
      {
        settings: ttsSettings,
        onStart: () => setIsTestSpeaking(true),
        onStatus: (msg) => setTtsStatus(msg),
        onEnd: () => {
          setIsTestSpeaking(false);
          setTtsStatus(null);
          refreshCacheState();
        },
        onError: (msg) => {
          setIsTestSpeaking(false);
          setTtsStatus(null);
          setTtsError(msg);
        },
      }
    );
  };

  const handleRemovePiper = async (voiceId: PiperPtBrVoiceId) => {
    await removePiperVoice(voiceId);
    await refreshCacheState();
  };

  const primaryOptions: Array<{
    id: TTSPrimaryProvider;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'online',
      title: 'Online (Navegador)',
      subtitle: 'Apenas vozes online pt-BR do navegador',
      icon: <Globe className="w-4 h-4" />,
    },
    {
      id: 'kokoro',
      title: 'Kokoro 82M (Local)',
      subtitle: 'Neural expressivo em CPU (~92 MB)',
      icon: <Cpu className="w-4 h-4" />,
    },
    {
      id: 'piper',
      title: 'Piper TTS (Local)',
      subtitle: 'Neural ultrarrápido (~63 MB/voz)',
      icon: <Zap className="w-4 h-4" />,
    },
  ];

  const fallbackOptions: Array<{
    id: TTSFallbackProvider;
    title: string;
    subtitle: string;
  }> = [
    { id: 'none', title: 'Desativado', subtitle: 'Sem fallback local' },
    { id: 'kokoro', title: 'Kokoro 82M (Local)', subtitle: 'Modelo neural pt-BR (~92 MB)' },
    { id: 'piper', title: 'Piper TTS (Local)', subtitle: 'Modelo leve pt-BR (~63 MB)' },
  ];

  const renderPiperCacheBadge = (voiceId: PiperPtBrVoiceId) => {
    const isCached = storedPiperVoices.includes(voiceId);
    const isBusy = downloadingTarget === voiceId;

    return (
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <div className="flex items-center gap-2 text-xs">
          {isCached ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Voz em cache offline no navegador
            </span>
          ) : (
            <span className="text-white/40 font-medium">
              Baixada sob demanda apenas esta voz pt-BR (~63 MB)
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!isCached ? (
            <button
              type="button"
              disabled={!!downloadingTarget}
              onClick={() => handleDownloadPiper(voiceId)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-[11px] font-bold hover:bg-indigo-500/30 disabled:opacity-40 cursor-pointer"
            >
              {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              {isBusy ? 'Baixando...' : 'Pré-baixar Voz'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleRemovePiper(voiceId)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/50 hover:text-rose-300 text-[11px] font-bold cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              Limpar cache
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderKokoroCacheBadge = () => {
    const isBusy = downloadingTarget === 'kokoro';
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <div className="flex items-center gap-2 text-xs">
          {kokoroReady ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Kokoro 82M carregado em memória
            </span>
          ) : (
            <span className="text-white/40 font-medium">
              Modelo base (~92 MB) + apenas voz pt-BR selecionada (~500 KB)
            </span>
          )}
        </div>
        {!kokoroReady && (
          <button
            type="button"
            disabled={!!downloadingTarget}
            onClick={handleDownloadKokoro}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-[11px] font-bold hover:bg-indigo-500/30 disabled:opacity-40 cursor-pointer"
          >
            {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            {isBusy ? 'Baixando...' : 'Pré-carregar Modelo'}
          </button>
        )}
      </div>
    );
  };

  const matchedOnlineVoice =
    (ttsSettings.onlineVoiceURI
      ? onlineVoices.find((v) => v.voiceURI === ttsSettings.onlineVoiceURI)
      : null) ||
    (ttsSettings.onlineVoiceName
      ? onlineVoices.find(
          (v) => v.name.trim().toLowerCase() === ttsSettings.onlineVoiceName!.trim().toLowerCase()
        )
      : null);
  const selectedOnlineVoiceValue = matchedOnlineVoice
    ? matchedOnlineVoice.voiceURI
    : ttsSettings.onlineVoiceURI;
  const hasUnlistedSavedVoice =
    Boolean(selectedOnlineVoiceValue) &&
    !onlineVoices.some((v) => v.voiceURI === selectedOnlineVoiceValue);

  return (
    <div className="space-y-8 max-w-3xl">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-500/15 text-indigo-400 rounded-xl border border-indigo-500/20">
            <Volume2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white leading-tight">Síntese de Voz (TTS)</h3>
            <p className="text-xs text-white/40 font-medium mt-1">
              Escolha sua voz principal em pt-BR e configure um modelo neural local de fallback.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {saveFeedback === 'saving' && (
            <span className="text-xs text-slate-400 font-medium">Salvando padrão...</span>
          )}
          {saveFeedback === 'saved' && (
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Voz padrão salva no SQLite
            </span>
          )}
          <button
            type="button"
            onClick={handleTestVoice}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md cursor-pointer ${
              isTestSpeaking
                ? 'bg-rose-500 text-white animate-pulse'
                : 'bg-white text-black hover:scale-[1.02] active:scale-95'
            }`}
          >
            {isTestSpeaking ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            {isTestSpeaking ? 'Parar Teste' : 'Testar Voz'}
          </button>
        </div>
      </header>

      {(ttsStatus || downloadProgress) && (
        <div className="bg-indigo-500/10 border border-indigo-400/30 rounded-2xl p-4 flex items-center gap-3 text-indigo-200 text-xs font-medium">
          <Loader2 className="w-4 h-4 text-indigo-400 animate-spin shrink-0" />
          <span>{downloadProgress || ttsStatus}</span>
        </div>
      )}

      {ttsError && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 flex items-center gap-3 text-rose-200 text-xs font-medium">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{ttsError}</span>
        </div>
      )}

      {/* 1. Primary Voice Selection */}
      <div className="space-y-4">
        <div>
          <span className="font-bold text-[10px] text-indigo-400 uppercase tracking-widest block">
            1. Voz Principal (Qualquer opção pt-BR)
          </span>
          <p className="text-xs text-white/40 mt-1">
            Vozes locais robóticas do sistema operacional foram removidas — permanecem apenas vozes online e os modelos neurais locais.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {primaryOptions.map((opt) => {
            const active = ttsSettings.primaryProvider === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateTtsSettings({ primaryProvider: opt.id })}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-indigo-500/15 border-indigo-400 text-white shadow-lg shadow-indigo-500/10'
                    : 'bg-black/20 border-white/10 text-white/60 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2 font-black text-xs uppercase tracking-wider mb-1">
                  <span className={active ? 'text-indigo-400' : 'text-white/40'}>{opt.icon}</span>
                  {opt.title}
                </div>
                <p className="text-[11px] text-white/45 leading-snug">{opt.subtitle}</p>
              </button>
            );
          })}
        </div>

        {ttsSettings.primaryProvider === 'online' && (
          <div className="space-y-2 bg-black/20 border border-white/10 rounded-2xl p-4">
            <span className="font-bold text-[10px] text-white/50 uppercase tracking-widest block">
              Voz Online do Navegador (pt-BR)
            </span>
            <div className="relative group">
              <select
                value={selectedOnlineVoiceValue}
                onChange={(e) => {
                  const uri = e.target.value;
                  const found = onlineVoices.find((v) => v.voiceURI === uri);
                  updateTtsSettings({
                    onlineVoiceURI: uri,
                    onlineVoiceName: found ? found.name : '',
                  });
                }}
                className="w-full bg-black/40 border border-white/10 rounded-xl p-3.5 appearance-none font-bold text-sm text-white/85 focus:outline-none focus:border-indigo-500/50 transition-all cursor-pointer"
              >
                <option value="" className="bg-gray-900 text-white font-bold">
                  Automática (Melhor voz online pt-BR)
                </option>
                {hasUnlistedSavedVoice && (
                  <option value={selectedOnlineVoiceValue} className="bg-gray-900 text-white font-bold">
                    {ttsSettings.onlineVoiceName || selectedOnlineVoiceValue} (Padrão salvo)
                  </option>
                )}
                {onlineVoices.map((voice) => (
                  <option key={voice.voiceURI} value={voice.voiceURI} className="bg-gray-900 text-white font-bold">
                    {voice.name.includes('Thalita') ? `✨ ${voice.name} (Recomendada)` : voice.name} ({voice.lang})
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none" />
            </div>
            {onlineVoices.length === 0 && (
              <p className="text-[11px] text-amber-300/80 font-medium pt-1">
                Nenhuma voz online pt-BR detectada neste navegador no momento. Se clicar em ouvir, o fallback local configurado abaixo assumirá automaticamente.
              </p>
            )}
          </div>
        )}

        {ttsSettings.primaryProvider === 'kokoro' && (
          <div className="space-y-2 bg-black/20 border border-white/10 rounded-2xl p-4">
            <span className="font-bold text-[10px] text-white/50 uppercase tracking-widest block">
              Voz Kokoro 82M (pt-BR)
            </span>
            <div className="relative group">
              <select
                value={ttsSettings.kokoroVoice}
                onChange={(e) => updateTtsSettings({ kokoroVoice: e.target.value as KokoroPtBrVoiceId })}
                className="w-full bg-black/40 border border-white/10 rounded-xl p-3.5 appearance-none font-bold text-sm text-white/85 focus:outline-none focus:border-indigo-500/50 transition-all cursor-pointer"
              >
                {KOKORO_PTBR_VOICES.map((voice) => (
                  <option key={voice.id} value={voice.id} className="bg-gray-900 text-white font-bold">
                    {voice.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none" />
            </div>
            {renderKokoroCacheBadge()}
          </div>
        )}

        {ttsSettings.primaryProvider === 'piper' && (
          <div className="space-y-2 bg-black/20 border border-white/10 rounded-2xl p-4">
            <span className="font-bold text-[10px] text-white/50 uppercase tracking-widest block">
              Voz Piper TTS (pt-BR)
            </span>
            <div className="relative group">
              <select
                value={ttsSettings.piperVoice}
                onChange={(e) => updateTtsSettings({ piperVoice: e.target.value as PiperPtBrVoiceId })}
                className="w-full bg-black/40 border border-white/10 rounded-xl p-3.5 appearance-none font-bold text-sm text-white/85 focus:outline-none focus:border-indigo-500/50 transition-all cursor-pointer"
              >
                {PIPER_PTBR_VOICES.map((voice) => (
                  <option key={voice.id} value={voice.id} className="bg-gray-900 text-white font-bold">
                    {voice.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none" />
            </div>
            {renderPiperCacheBadge(ttsSettings.piperVoice)}
          </div>
        )}
      </div>

      {/* 2. Local-Only Fallback Selection */}
      <div className="space-y-4 border-t border-white/10 pt-6">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
          <div>
            <span className="font-bold text-[10px] text-emerald-400 uppercase tracking-widest block">
              2. Fallback Automático (Somente Modelo Local pt-BR)
            </span>
            <p className="text-xs text-white/40 mt-1">
              Entra em ação automaticamente se a voz principal falhar (ex.: voz online indisponível ou bloqueada). Apenas modelos neurais locais estão disponíveis aqui.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {fallbackOptions.map((opt) => {
            const active = ttsSettings.fallbackProvider === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateTtsSettings({ fallbackProvider: opt.id })}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-500/15 border-emerald-400 text-white shadow-lg shadow-emerald-500/10'
                    : 'bg-black/20 border-white/10 text-white/60 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="font-black text-xs uppercase tracking-wider mb-1">{opt.title}</div>
                <p className="text-[11px] text-white/45 leading-snug">{opt.subtitle}</p>
              </button>
            );
          })}
        </div>

        {ttsSettings.fallbackProvider === 'kokoro' && (
          <div className="space-y-2 bg-black/20 border border-white/10 rounded-2xl p-4">
            <span className="font-bold text-[10px] text-white/50 uppercase tracking-widest block">
              Voz de Fallback — Kokoro 82M (pt-BR)
            </span>
            <div className="relative group">
              <select
                value={ttsSettings.fallbackKokoroVoice}
                onChange={(e) => updateTtsSettings({ fallbackKokoroVoice: e.target.value as KokoroPtBrVoiceId })}
                className="w-full bg-black/40 border border-white/10 rounded-xl p-3.5 appearance-none font-bold text-sm text-white/85 focus:outline-none focus:border-emerald-500/50 transition-all cursor-pointer"
              >
                {KOKORO_PTBR_VOICES.map((voice) => (
                  <option key={voice.id} value={voice.id} className="bg-gray-900 text-white font-bold">
                    {voice.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none" />
            </div>
            {renderKokoroCacheBadge()}
          </div>
        )}

        {ttsSettings.fallbackProvider === 'piper' && (
          <div className="space-y-2 bg-black/20 border border-white/10 rounded-2xl p-4">
            <span className="font-bold text-[10px] text-white/50 uppercase tracking-widest block">
              Voz de Fallback — Piper TTS (pt-BR)
            </span>
            <div className="relative group">
              <select
                value={ttsSettings.fallbackPiperVoice}
                onChange={(e) => updateTtsSettings({ fallbackPiperVoice: e.target.value as PiperPtBrVoiceId })}
                className="w-full bg-black/40 border border-white/10 rounded-xl p-3.5 appearance-none font-bold text-sm text-white/85 focus:outline-none focus:border-emerald-500/50 transition-all cursor-pointer"
              >
                {PIPER_PTBR_VOICES.map((voice) => (
                  <option key={voice.id} value={voice.id} className="bg-gray-900 text-white font-bold">
                    {voice.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none" />
            </div>
            {renderPiperCacheBadge(ttsSettings.fallbackPiperVoice)}
          </div>
        )}
      </div>

      {/* Speed Selection */}
      <div className="space-y-4 border-t border-white/10 pt-6">
        <div className="flex items-center justify-between">
          <span className="font-bold text-[10px] text-indigo-400 uppercase tracking-widest">Velocidade da Leitura</span>
          <span className="text-xl font-black text-white">{ttsSettings.rate.toFixed(1)}x</span>
        </div>

        <div className="relative h-2 bg-white/5 rounded-full border border-white/5">
          <input
            type="range"
            min="0.5"
            max="2.0"
            step="0.1"
            value={ttsSettings.rate}
            onChange={(e) => updateTtsSettings({ rate: parseFloat(e.target.value) })}
            className="absolute inset-0 w-full opacity-0 cursor-pointer z-10"
          />
          <motion.div
            className="absolute left-0 top-0 h-full bg-indigo-500 rounded-full shadow-[0_0_12px_rgba(99,102,241,0.5)]"
            initial={false}
            animate={{ width: `${((ttsSettings.rate - 0.5) / 1.5) * 100}%` }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          />
        </div>

        <div className="flex justify-between text-[9px] font-black text-white/20 uppercase tracking-wider">
          <span>Devagar (0.5x)</span>
          <span>Normal (1.0x)</span>
          <span>Rápido (2.0x)</span>
        </div>
      </div>

      {/* Master Volume Selection */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="font-bold text-[10px] text-emerald-400 uppercase tracking-widest">Volume Mestre</span>
          <span className="text-xl font-black text-white">{Math.round(ttsSettings.volume * 100)}%</span>
        </div>

        <div className="relative h-2 bg-white/5 rounded-full border border-white/5">
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={ttsSettings.volume}
            onChange={(e) => updateTtsSettings({ volume: parseFloat(e.target.value) })}
            className="absolute inset-0 w-full opacity-0 cursor-pointer z-10"
          />
          <motion.div
            className="absolute left-0 top-0 h-full bg-emerald-500 rounded-full shadow-[0_0_12px_rgba(16,185,129,0.5)]"
            initial={false}
            animate={{ width: `${ttsSettings.volume * 100}%` }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          />
        </div>

        <div className="flex justify-between text-[9px] font-black text-white/20 uppercase tracking-wider">
          <span>Mudo (0%)</span>
          <span>Médio (50%)</span>
          <span>Máximo (100%)</span>
        </div>
      </div>
    </div>
  );
};
