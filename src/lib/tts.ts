import { normalizePtBrForSpeech, phonemizePtBrWithEspeak } from './ptBrPhonemizer';
import {
  LOCAL_MODEL_FILES,
  assertLocalModelAvailable,
  installLocalModelRedirect,
} from './localModels';

installLocalModelRedirect();

export type TTSPrimaryProvider = 'online' | 'kokoro' | 'piper';
export type TTSFallbackProvider = 'none' | 'kokoro' | 'piper';
export type KokoroPtBrVoiceId = 'pf_dora' | 'pm_alex' | 'pm_santa';
export type PiperPtBrVoiceId = 'pt_BR-faber-medium' | 'pt_BR-edresson-low';

export interface TTSSettings {
  primaryProvider: TTSPrimaryProvider;
  onlineVoiceURI: string;
  onlineVoiceName?: string;
  kokoroVoice: KokoroPtBrVoiceId;
  piperVoice: PiperPtBrVoiceId;
  fallbackProvider: TTSFallbackProvider;
  fallbackKokoroVoice: KokoroPtBrVoiceId;
  fallbackPiperVoice: PiperPtBrVoiceId;
  rate: number;
  volume: number;
}

export const KOKORO_PTBR_VOICES: Array<{ id: KokoroPtBrVoiceId; name: string; description: string }> = [
  { id: 'pf_dora', name: 'Dora (Feminina · pt-BR)', description: 'Voz neural natural feminina em português' },
  { id: 'pm_alex', name: 'Alex (Masculina · pt-BR)', description: 'Voz neural natural masculina em português' },
  { id: 'pm_santa', name: 'Santa (Masculina · pt-BR)', description: 'Voz neural grave masculina em português' },
];

export const PIPER_PTBR_VOICES: Array<{ id: PiperPtBrVoiceId; name: string; description: string }> = [
  { id: 'pt_BR-faber-medium', name: 'Faber (Masculina · Média · ~63 MB)', description: 'Modelo VITS equilibrado para pt-BR' },
  { id: 'pt_BR-edresson-low', name: 'Edresson (Masculina · Leve · ~63 MB)', description: 'Modelo VITS rápido para CPUs modestas' },
];

export const DEFAULT_TTS_SETTINGS: TTSSettings = {
  primaryProvider: 'online',
  onlineVoiceURI: '',
  onlineVoiceName: '',
  kokoroVoice: 'pf_dora',
  piperVoice: 'pt_BR-faber-medium',
  fallbackProvider: 'piper',
  fallbackKokoroVoice: 'pf_dora',
  fallbackPiperVoice: 'pt_BR-faber-medium',
  rate: 1.0,
  volume: 1.0,
};

const KOKORO_MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';

const VALID_PRIMARY_PROVIDERS = new Set<TTSPrimaryProvider>(['online', 'kokoro', 'piper']);
const VALID_FALLBACK_PROVIDERS = new Set<TTSFallbackProvider>(['none', 'kokoro', 'piper']);
const VALID_KOKORO_VOICES = new Set<KokoroPtBrVoiceId>(KOKORO_PTBR_VOICES.map((v) => v.id));
const VALID_PIPER_VOICES = new Set<PiperPtBrVoiceId>(PIPER_PTBR_VOICES.map((v) => v.id));

let cachedTTSSettings: TTSSettings = { ...DEFAULT_TTS_SETTINGS };
let hasHydratedTTSSettings = false;

function normalizeTTSSettings(raw: Partial<TTSSettings> | null | undefined): TTSSettings {
  if (!raw) return { ...DEFAULT_TTS_SETTINGS };

  const primaryProvider = VALID_PRIMARY_PROVIDERS.has(raw.primaryProvider as TTSPrimaryProvider)
    ? (raw.primaryProvider as TTSPrimaryProvider)
    : DEFAULT_TTS_SETTINGS.primaryProvider;

  const fallbackProvider = VALID_FALLBACK_PROVIDERS.has(raw.fallbackProvider as TTSFallbackProvider)
    ? (raw.fallbackProvider as TTSFallbackProvider)
    : DEFAULT_TTS_SETTINGS.fallbackProvider;

  const kokoroVoice = VALID_KOKORO_VOICES.has(raw.kokoroVoice as KokoroPtBrVoiceId)
    ? (raw.kokoroVoice as KokoroPtBrVoiceId)
    : DEFAULT_TTS_SETTINGS.kokoroVoice;

  const fallbackKokoroVoice = VALID_KOKORO_VOICES.has(raw.fallbackKokoroVoice as KokoroPtBrVoiceId)
    ? (raw.fallbackKokoroVoice as KokoroPtBrVoiceId)
    : DEFAULT_TTS_SETTINGS.fallbackKokoroVoice;

  const piperVoice = VALID_PIPER_VOICES.has(raw.piperVoice as PiperPtBrVoiceId)
    ? (raw.piperVoice as PiperPtBrVoiceId)
    : DEFAULT_TTS_SETTINGS.piperVoice;

  const fallbackPiperVoice = VALID_PIPER_VOICES.has(raw.fallbackPiperVoice as PiperPtBrVoiceId)
    ? (raw.fallbackPiperVoice as PiperPtBrVoiceId)
    : DEFAULT_TTS_SETTINGS.fallbackPiperVoice;

  const parsedRate = Number(raw.rate);
  const parsedVolume = Number(raw.volume);

  return {
    primaryProvider,
    onlineVoiceURI: String(raw.onlineVoiceURI ?? (raw as any).voiceURI ?? ''),
    onlineVoiceName: String(raw.onlineVoiceName ?? ''),
    kokoroVoice,
    piperVoice,
    fallbackProvider,
    fallbackKokoroVoice,
    fallbackPiperVoice,
    rate: Number.isFinite(parsedRate) ? Math.min(2, Math.max(0.5, parsedRate)) : DEFAULT_TTS_SETTINGS.rate,
    volume: Number.isFinite(parsedVolume) ? Math.min(1, Math.max(0, parsedVolume)) : DEFAULT_TTS_SETTINGS.volume,
  };
}

function notifyTTSSettingsUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ctfl-tts-settings-updated'));
  }
}

export function hydrateTTSSettings(saved: Partial<TTSSettings> | null | undefined): TTSSettings {
  cachedTTSSettings = normalizeTTSSettings(saved);
  hasHydratedTTSSettings = true;
  notifyTTSSettingsUpdated();
  return cachedTTSSettings;
}

export function getTTSSettings(): TTSSettings {
  return cachedTTSSettings;
}

export async function ensureTTSSettingsHydrated(): Promise<TTSSettings> {
  if (hasHydratedTTSSettings) return cachedTTSSettings;
  try {
    const res = await fetch('/api/db/settings');
    if (res.ok) {
      const dbSettings = await res.json();
      if (dbSettings?.tts_settings) {
        return hydrateTTSSettings(dbSettings.tts_settings);
      }
    }
  } catch (err) {
    console.error('Erro ao carregar configurações de TTS:', err);
  }
  hasHydratedTTSSettings = true;
  return cachedTTSSettings;
}

export async function saveTTSSettings(settings: TTSSettings): Promise<boolean> {
  cachedTTSSettings = normalizeTTSSettings(settings);
  hasHydratedTTSSettings = true;
  notifyTTSSettingsUpdated();
  try {
    const res = await fetch('/api/db/settings/tts_settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cachedTTSSettings),
      keepalive: true,
    });
    return res.ok;
  } catch (err) {
    console.error('Erro ao salvar configurações de TTS:', err);
    return false;
  }
}

export function getOnlinePtVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis
    .getVoices()
    .filter((v) => !v.localService && v.lang.toLowerCase().startsWith('pt'));
}

function splitAtClauses(sentence: string, maxLen: number): string[] {
  // Split preserving trailing punctuation (;, :, —, ,) so prosody stays intact
  const clauses = sentence.match(/[^,;:—]+[,;:—]*\s*/g) || [sentence];
  const out: string[] = [];
  let current = '';

  for (const rawClause of clauses) {
    const c = rawClause.trim();
    if (!c) continue;
    if ((current ? `${current} ${c}` : c).length <= maxLen) {
      current = current ? `${current} ${c}` : c;
    } else {
      if (current) out.push(current);
      if (c.length <= maxLen) {
        current = c;
      } else {
        const words = c.split(/\s+/);
        let part = '';
        for (const w of words) {
          if ((part ? `${part} ${w}` : w).length <= maxLen) {
            part = part ? `${part} ${w}` : w;
          } else {
            if (part) out.push(part);
            part = w;
          }
        }
        current = part;
      }
    }
  }
  if (current) out.push(current);
  return out;
}

export function splitIntoSpeechChunks(text: string, maxLen = 260): string[] {
  const sentences = text.match(/[^.!?…]+[.!?…]*/g) || [text];
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    const s = sentence.trim();
    if (!s) continue;

    if ((current ? `${current} ${s}` : s).length <= maxLen) {
      current = current ? `${current} ${s}` : s;
    } else {
      if (current) chunks.push(current);
      if (s.length <= maxLen) {
        current = s;
      } else {
        const clauseParts = splitAtClauses(s, maxLen);
        for (let i = 0; i < clauseParts.length - 1; i++) {
          chunks.push(clauseParts[i]);
        }
        current = clauseParts[clauseParts.length - 1] || '';
      }
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

// --- Active Playback Session State ---
let activeSessionId = 0;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let activeAudioEl: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;
let startTimer: ReturnType<typeof setTimeout> | null = null;
let watchdogTimer: ReturnType<typeof setTimeout> | null = null;

function clearTimers() {
  if (startTimer) {
    clearTimeout(startTimer);
    startTimer = null;
  }
  if (watchdogTimer) {
    clearTimeout(watchdogTimer);
    watchdogTimer = null;
  }
}

function cleanupAudioElement() {
  if (activeAudioEl) {
    activeAudioEl.onended = null;
    activeAudioEl.onerror = null;
    activeAudioEl.pause();
    activeAudioEl.src = '';
    activeAudioEl = null;
  }
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
  }
}

export function stopSpeech(): boolean {
  activeSessionId += 1;
  clearTimers();
  cleanupAudioElement();
  if (activeUtterance) {
    activeUtterance.onstart = null;
    activeUtterance.onend = null;
    activeUtterance.onerror = null;
    activeUtterance = null;
  }
  let cancelledSynth = false;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending || synth.paused) {
      synth.cancel();
      cancelledSynth = true;
    }
  }
  return cancelledSynth;
}

// --- Kokoro 82M Singleton & Helpers ---
type KokoroTTSInstance = import('kokoro-js').KokoroTTS;
let kokoroPromise: Promise<KokoroTTSInstance> | null = null;
let kokoroLoaded = false;

export function isKokoroReady(): boolean {
  return kokoroLoaded;
}

export async function loadKokoro(
  onProgress?: (msg: string) => void
): Promise<KokoroTTSInstance> {
  if (kokoroPromise) return kokoroPromise;

  kokoroPromise = (async () => {
    onProgress?.('Carregando motor Kokoro 82M...');
    const { KokoroTTS, env } = await import('kokoro-js');
    env.wasmPaths = '/ort-wasm/';

    const fileProgress = new Map<string, { loaded: number; total: number }>();
    const tts = await KokoroTTS.from_pretrained(KOKORO_MODEL_ID, {
      dtype: 'q8',
      device: 'wasm',
      progress_callback: (info: any) => {
        if (info?.status === 'progress' && info.file) {
          fileProgress.set(info.file, {
            loaded: Number(info.loaded) || 0,
            total: Number(info.total) || 0,
          });
          let loadedSum = 0;
          let totalSum = 0;
          fileProgress.forEach((v) => {
            loadedSum += v.loaded;
            totalSum += v.total;
          });
          if (totalSum > 0) {
            const pct = Math.min(99, Math.round((loadedSum / totalSum) * 100));
            onProgress?.(`Baixando Kokoro 82M (pt-BR): ${pct}%`);
          }
        }
      },
    });
    kokoroLoaded = true;
    return tts;
  })();

  try {
    return await kokoroPromise;
  } catch (err) {
    kokoroPromise = null;
    kokoroLoaded = false;
    throw err;
  }
}

// --- Piper TTS Helpers ---
export async function getStoredPiperVoices(): Promise<string[]> {
  try {
    const piper = await import('@mintplex-labs/piper-tts-web');
    return await piper.stored();
  } catch {
    return [];
  }
}

export async function downloadPiperVoice(
  voiceId: PiperPtBrVoiceId,
  onProgress?: (pct: number) => void
): Promise<void> {
  const piper = await import('@mintplex-labs/piper-tts-web');
  await piper.download(voiceId as any, (p) => {
    if (p.total > 0) {
      onProgress?.(Math.min(100, Math.round((p.loaded / p.total) * 100)));
    }
  });
}

export async function removePiperVoice(voiceId: PiperPtBrVoiceId): Promise<void> {
  const piper = await import('@mintplex-labs/piper-tts-web');
  await piper.remove(voiceId as any);
  if (piper.TtsSession._instance?.voiceId === voiceId) {
    piper.TtsSession._instance = null;
  }
}

async function getPiperSession(
  voiceId: PiperPtBrVoiceId,
  onProgress?: (msg: string) => void
) {
  const piper = await import('@mintplex-labs/piper-tts-web');
  if (piper.TtsSession._instance && piper.TtsSession._instance.voiceId !== voiceId) {
    piper.TtsSession._instance = null;
  }

  onProgress?.(`Preparando voz Piper (${voiceId})...`);
  const session = await piper.TtsSession.create({
    voiceId: voiceId as any,
    wasmPaths: {
      onnxWasm: '/ort-wasm/',
      piperData: '/piper-wasm/piper_phonemize.data',
      piperWasm: '/piper-wasm/piper_phonemize.wasm',
    },
    progress: (p) => {
      if (p.url !== piper.INFERENCE_PROGRESS_URL && p.total > 0) {
        const pct = Math.min(99, Math.round((p.loaded / p.total) * 100));
        onProgress?.(`Baixando voz Piper (${voiceId}): ${pct}%`);
      }
    },
  });
  return session;
}

// --- Audio Blob Sequential Player ---
function playAudioBlob(
  blob: Blob,
  rate: number,
  volume: number,
  sessionId: number
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (sessionId !== activeSessionId) {
      resolve();
      return;
    }

    cleanupAudioElement();
    const url = URL.createObjectURL(blob);
    activeAudioUrl = url;

    const audio = new Audio(url);
    audio.volume = Math.min(1, Math.max(0, volume));
    audio.playbackRate = Math.min(2, Math.max(0.5, rate));
    activeAudioEl = audio;

    audio.onended = () => {
      cleanupAudioElement();
      resolve();
    };
    audio.onerror = () => {
      cleanupAudioElement();
      reject(new Error('Falha ao reproduzir o áudio sintetizado no navegador.'));
    };

    audio.play().catch((err) => {
      cleanupAudioElement();
      reject(err instanceof Error ? err : new Error('O navegador bloqueou a reprodução de áudio.'));
    });
  });
}

async function waitForOnlinePtVoices(
  sessionId: number,
  timeoutMs = 1500
): Promise<SpeechSynthesisVoice[]> {
  const initial = getOnlinePtVoices();
  if (initial.length > 0) return initial;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];

  const synth = window.speechSynthesis;
  return new Promise((resolve) => {
    let settled = false;
    let pollId: ReturnType<typeof setInterval> | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      synth.removeEventListener('voiceschanged', checkVoices);
      if (pollId) clearInterval(pollId);
      if (timeoutId) clearTimeout(timeoutId);
    };

    const finish = (voices: SpeechSynthesisVoice[]) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(voices);
    };

    const checkVoices = () => {
      if (sessionId !== activeSessionId) {
        finish([]);
        return;
      }
      const list = getOnlinePtVoices();
      if (list.length > 0) {
        finish(list);
      }
    };

    synth.addEventListener('voiceschanged', checkVoices);
    pollId = setInterval(checkVoices, 150);
    timeoutId = setTimeout(() => {
      finish(getOnlinePtVoices());
    }, timeoutMs);
  });
}

// --- Providers ---
async function playWithOnlineSpeech(
  chunks: string[],
  settings: TTSSettings,
  sessionId: number,
  didCancelPreviously: boolean
): Promise<void> {
  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    throw new Error('Navegador sem suporte à Web Speech API.');
  }

  const synth = window.speechSynthesis;
  const onlineVoices = await waitForOnlinePtVoices(sessionId, 1500);
  if (sessionId !== activeSessionId) return;
  if (onlineVoices.length === 0) {
    throw new Error('Nenhuma voz online em português disponível no navegador.');
  }

  const normalizedSavedName = (settings.onlineVoiceName || '').trim().toLowerCase();
  const selectedVoice =
    (settings.onlineVoiceURI
      ? onlineVoices.find((v) => v.voiceURI === settings.onlineVoiceURI)
      : null) ||
    (normalizedSavedName
      ? onlineVoices.find((v) => v.name.trim().toLowerCase() === normalizedSavedName)
      : null) ||
    onlineVoices.find((v) => v.name.includes('Thalita')) ||
    onlineVoices.find((v) => v.lang === 'pt-BR') ||
    onlineVoices[0];

  const needsCancel = synth.speaking || synth.pending || synth.paused;
  if (needsCancel) {
    synth.cancel();
  }
  if (didCancelPreviously || needsCancel) {
    await new Promise((r) => {
      startTimer = setTimeout(r, 80);
    });
  }

  for (let i = 0; i < chunks.length; i++) {
    if (sessionId !== activeSessionId) return;

    await new Promise<void>((resolve, reject) => {
      if (sessionId !== activeSessionId) {
        resolve();
        return;
      }

      clearTimers();
      const utterance = new SpeechSynthesisUtterance(chunks[i]);
      utterance.lang = selectedVoice.lang || 'pt-BR';
      utterance.voice = selectedVoice;
      utterance.rate = Math.min(2, Math.max(0.5, Number(settings.rate) || 1.0));
      utterance.volume = Math.min(1, Math.max(0, typeof settings.volume === 'number' ? settings.volume : 1.0));

      let hasStarted = false;
      let settled = false;

      utterance.onstart = () => {
        hasStarted = true;
        clearTimers();
      };

      utterance.onend = () => {
        if (settled) return;
        settled = true;
        clearTimers();
        resolve();
      };

      utterance.onerror = (event) => {
        if (settled) return;
        settled = true;
        clearTimers();
        const errCode = (event as SpeechSynthesisErrorEvent).error;
        if (errCode === 'canceled' || errCode === 'interrupted') {
          resolve();
          return;
        }
        reject(new Error(`Erro na voz online (${errCode || 'indisponível'}).`));
      };

      activeUtterance = utterance;
      synth.speak(utterance);
      if (synth.paused) synth.resume();

      watchdogTimer = setTimeout(() => {
        if (settled || sessionId !== activeSessionId) return;
        if (!hasStarted && !synth.speaking) {
          settled = true;
          if (synth.speaking || synth.pending || synth.paused) {
            synth.cancel();
          }
          reject(new Error('A voz online não respondeu a tempo.'));
        }
      }, 2500);
    });
  }

  activeUtterance = null;
}

interface SpeechChunkItem {
  text: string;
  pauseAfterMs: number;
}

function getPauseForChunk(chunkText: string, isPartBoundary: boolean, rate: number): number {
  const safeRate = Math.min(2, Math.max(0.5, Number(rate) || 1.0));
  let baseMs = 35;
  if (isPartBoundary) {
    baseMs = 240;
  } else if (/[.!?…]$/.test(chunkText)) {
    baseMs = 115;
  } else if (/[,;:—]$/.test(chunkText)) {
    baseMs = 65;
  }
  return Math.round(baseMs / Math.sqrt(safeRate));
}

function waitPause(ms: number, sessionId: number): Promise<void> {
  if (ms <= 0 || sessionId !== activeSessionId) return Promise.resolve();
  return new Promise((resolve) => {
    startTimer = setTimeout(() => {
      startTimer = null;
      resolve();
    }, ms);
  });
}

async function playWithKokoro(
  chunks: SpeechChunkItem[],
  voiceId: KokoroPtBrVoiceId,
  settings: TTSSettings,
  sessionId: number,
  onStatus?: (msg: string | null) => void
): Promise<void> {
  await assertLocalModelAvailable('Kokoro', LOCAL_MODEL_FILES.kokoro);
  const tts = await loadKokoro((msg) => {
    if (sessionId === activeSessionId) onStatus?.(msg);
  });
  if (sessionId !== activeSessionId) return;

  // Calibrate Kokoro slightly slower (0.94x) for clearer pt-BR articulation and pauses
  const rawRate = Math.min(2, Math.max(0.5, Number(settings.rate) || 1.0));
  const kokoroSpeed = Math.min(2, Math.max(0.5, rawRate * 0.94));

  const synthesizeChunk = async (chunk: string): Promise<Blob> => {
    const ipa = await phonemizePtBrWithEspeak(chunk);
    const { input_ids } = tts.tokenizer(ipa || chunk, { truncation: true });
    const rawAudio = await tts.generate_from_ids(input_ids, {
      voice: voiceId as any,
      speed: kokoroSpeed,
    });
    return new Blob([rawAudio.toWav()], { type: 'audio/wav' });
  };

  onStatus?.('Gerando áudio neural (Kokoro)...');
  let nextBlobPromise: Promise<Blob> | null = synthesizeChunk(chunks[0].text);

  for (let i = 0; i < chunks.length; i++) {
    if (sessionId !== activeSessionId || !nextBlobPromise) return;
    const blob = await nextBlobPromise;
    if (sessionId !== activeSessionId) return;

    nextBlobPromise = i + 1 < chunks.length ? synthesizeChunk(chunks[i + 1].text) : null;
    onStatus?.(null);
    await playAudioBlob(blob, 1.0, settings.volume, sessionId);
    if (i + 1 < chunks.length && sessionId === activeSessionId) {
      await waitPause(chunks[i].pauseAfterMs, sessionId);
    }
  }
}

async function playWithPiper(
  chunks: SpeechChunkItem[],
  voiceId: PiperPtBrVoiceId,
  settings: TTSSettings,
  sessionId: number,
  onStatus?: (msg: string | null) => void
): Promise<void> {
  await assertLocalModelAvailable('Piper', LOCAL_MODEL_FILES.piper(voiceId));
  const session = await getPiperSession(voiceId, (msg) => {
    if (sessionId === activeSessionId) onStatus?.(msg);
  });
  if (sessionId !== activeSessionId) return;

  onStatus?.('Gerando áudio neural (Piper)...');
  let nextBlobPromise: Promise<Blob> | null = session.predict(chunks[0].text);

  for (let i = 0; i < chunks.length; i++) {
    if (sessionId !== activeSessionId || !nextBlobPromise) return;
    const blob = await nextBlobPromise;
    if (sessionId !== activeSessionId) return;

    nextBlobPromise = i + 1 < chunks.length ? session.predict(chunks[i + 1].text) : null;
    onStatus?.(null);
    await playAudioBlob(blob, settings.rate, settings.volume, sessionId);
    if (i + 1 < chunks.length && sessionId === activeSessionId) {
      await waitPause(chunks[i].pauseAfterMs, sessionId);
    }
  }
}

export interface SpeakOptions {
  settings?: TTSSettings;
  onStart?: () => void;
  onStatus?: (status: string | null) => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

function ensureSentencePunctuation(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  return /[.!?…]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function buildSpeechChunksForProvider(
  normalizedParts: string[],
  maxLen: number,
  rate: number
): SpeechChunkItem[] {
  const items: SpeechChunkItem[] = [];
  normalizedParts.forEach((part, partIdx) => {
    const partChunks = splitIntoSpeechChunks(part, maxLen);
    partChunks.forEach((text, chunkIdx) => {
      const isLastInPart = chunkIdx === partChunks.length - 1;
      const isPartBoundary = isLastInPart && partIdx < normalizedParts.length - 1;
      items.push({
        text,
        pauseAfterMs: getPauseForChunk(text, isPartBoundary, rate),
      });
    });
  });
  return items;
}

export async function speakTextSequence(
  rawTexts: string[],
  options: SpeakOptions = {}
): Promise<void> {
  const normalizedParts: string[] = [];
  for (const part of rawTexts) {
    const normalized = normalizePtBrForSpeech(part || '');
    if (!normalized) continue;
    normalizedParts.push(ensureSentencePunctuation(normalized));
  }

  if (normalizedParts.length === 0) {
    options.onError?.('Não há texto disponível para leitura.');
    return;
  }

  const didCancelPreviously = stopSpeech();
  const sessionId = activeSessionId;
  const settings = options.settings ?? (await ensureTTSSettingsHydrated());
  if (sessionId !== activeSessionId) return;

  options.onStart?.();

  const runProvider = async (
    provider: TTSPrimaryProvider,
    kokoroVoice: KokoroPtBrVoiceId,
    piperVoice: PiperPtBrVoiceId
  ) => {
    if (provider === 'online') {
      const onlineChunks = buildSpeechChunksForProvider(normalizedParts, 200, settings.rate);
      await playWithOnlineSpeech(
        onlineChunks.map((c) => c.text),
        settings,
        sessionId,
        didCancelPreviously
      );
    } else if (provider === 'kokoro') {
      const neuralChunks = buildSpeechChunksForProvider(normalizedParts, 260, settings.rate);
      await playWithKokoro(neuralChunks, kokoroVoice, settings, sessionId, options.onStatus);
    } else {
      const neuralChunks = buildSpeechChunksForProvider(normalizedParts, 270, settings.rate);
      await playWithPiper(neuralChunks, piperVoice, settings, sessionId, options.onStatus);
    }
  };

  try {
    await runProvider(settings.primaryProvider, settings.kokoroVoice, settings.piperVoice);
    if (sessionId === activeSessionId) {
      options.onStatus?.(null);
      options.onEnd?.();
    }
  } catch (primaryErr: any) {
    if (sessionId !== activeSessionId) return;

    if (settings.fallbackProvider !== 'none') {
      const fallbackName = settings.fallbackProvider === 'kokoro' ? 'Kokoro 82M' : 'Piper TTS';
      options.onStatus?.(`Voz principal indisponível. Usando fallback local (${fallbackName})...`);
      try {
        await runProvider(
          settings.fallbackProvider,
          settings.fallbackKokoroVoice,
          settings.fallbackPiperVoice
        );
        if (sessionId === activeSessionId) {
          options.onStatus?.(null);
          options.onEnd?.();
        }
        return;
      } catch (fallbackErr: any) {
        if (sessionId !== activeSessionId) return;
        options.onStatus?.(null);
        options.onError?.(
          fallbackErr?.message ||
            primaryErr?.message ||
            'Falha na voz principal e no fallback local.'
        );
        return;
      }
    }

    options.onStatus?.(null);
    options.onError?.(
      primaryErr?.message ||
        'A voz principal falhou. Ative um fallback local (Kokoro ou Piper) nas Configurações.'
    );
  }
}

export async function speakText(rawText: string, options: SpeakOptions = {}): Promise<void> {
  return speakTextSequence([rawText], options);
}
