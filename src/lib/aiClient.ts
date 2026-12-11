import {
  AISettings,
  DEFAULT_AI_SETTINGS,
  DEFAULT_ENV_KEY_STATUS,
  DEFAULT_TUTOR_VOICE_PREFS,
  EnvKeyStatusMap,
  normalizeProviderModel,
  RemoteKeyProvider,
  TutorVoicePrefs,
} from '../types/ai';
import { hydrateTTSSettings } from './tts';
import { recordAppError } from './errorLog';

export interface LocalUser {
  displayName: string;
  photoURL?: string;
  isGuest: boolean;
  firstAccessShown?: boolean;
}

let cachedAISettings: AISettings = { ...DEFAULT_AI_SETTINGS };
let cachedEnvKeyStatus: EnvKeyStatusMap = { ...DEFAULT_ENV_KEY_STATUS };
let cachedTutorVoicePrefs: TutorVoicePrefs = { ...DEFAULT_TUTOR_VOICE_PREFS };

function notifySettingsUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ctfl-ai-settings-updated'));
  }
}

function notifyTutorPrefsUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ctfl-tutor-prefs-updated'));
  }
}

export async function initClientConfig(): Promise<{
  localUser: LocalUser | null;
  aiSettings: AISettings;
  envKeyStatus: EnvKeyStatusMap;
}> {
  try {
    const [dbRes, envRes] = await Promise.all([
      fetch('/api/db/settings'),
      fetch('/api/settings/env-keys'),
    ]);

    let localUser: LocalUser | null = null;
    if (dbRes.ok) {
      const dbSettings = await dbRes.json();
      if (dbSettings.local_user && dbSettings.local_user.displayName) {
        localUser = dbSettings.local_user;
      }
      if (dbSettings.ai_settings) {
        const cleanAi: AISettings = { ...DEFAULT_AI_SETTINGS, ...dbSettings.ai_settings };
        delete cleanAi.apiKey;
        cleanAi.model = normalizeProviderModel(cleanAi.provider, cleanAi.model);
        if (cleanAi.providerProfiles) {
          for (const [provider, profile] of Object.entries(cleanAi.providerProfiles)) {
            if (profile?.model) {
              (profile as any).model = normalizeProviderModel(provider as any, profile.model);
            }
          }
        }
        cachedAISettings = cleanAi;
      }
      if (dbSettings.tts_settings) {
        hydrateTTSSettings(dbSettings.tts_settings);
      }
      if (dbSettings.tutor_preferences) {
        const rawPrefs = dbSettings.tutor_preferences;
        const validModes = new Set(['read', 'explain', 'read_and_explain']);
        cachedTutorVoicePrefs = {
          autoLessonNarration: Boolean(rawPrefs.autoLessonNarration),
          lessonMode: validModes.has(rawPrefs.lessonMode)
            ? rawPrefs.lessonMode
            : DEFAULT_TUTOR_VOICE_PREFS.lessonMode,
          autoChatNarration: Boolean(rawPrefs.autoChatNarration),
        };
      }
    }

    if (envRes.ok) {
      cachedEnvKeyStatus = { ...DEFAULT_ENV_KEY_STATUS, ...(await envRes.json()) };
    }

    notifySettingsUpdated();
    notifyTutorPrefsUpdated();
    return { localUser, aiSettings: cachedAISettings, envKeyStatus: cachedEnvKeyStatus };
  } catch (err) {
    console.error('Erro ao inicializar configurações:', err);
    return { localUser: null, aiSettings: cachedAISettings, envKeyStatus: cachedEnvKeyStatus };
  }
}

export async function saveLocalUser(user: LocalUser | null): Promise<void> {
  await fetch('/api/db/settings/local_user', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(user || {}),
  });
}

export function getAISettings(): AISettings {
  return cachedAISettings;
}

export function saveAISettings(settings: AISettings): void {
  const clean: AISettings = {
    ...DEFAULT_AI_SETTINGS,
    ...settings,
  };
  delete clean.apiKey;
  clean.providerProfiles = {
    ...(cachedAISettings.providerProfiles || {}),
    ...(clean.providerProfiles || {}),
    [clean.provider]: {
      baseUrl: clean.baseUrl,
      model: clean.model,
    },
  };
  cachedAISettings = clean;
  notifySettingsUpdated();

  fetch('/api/db/settings/ai_settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(clean),
  }).catch((err) => console.error('Erro ao salvar configurações de IA no banco:', err));
}

export function getTutorVoicePrefs(): TutorVoicePrefs {
  return cachedTutorVoicePrefs;
}

export function saveTutorVoicePrefs(updates: Partial<TutorVoicePrefs>): TutorVoicePrefs {
  const next: TutorVoicePrefs = {
    ...cachedTutorVoicePrefs,
    ...updates,
  };
  cachedTutorVoicePrefs = next;
  notifyTutorPrefsUpdated();

  fetch('/api/db/settings/tutor_preferences', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(next),
  }).catch((err) => console.error('Erro ao salvar preferências de voz do tutor:', err));

  return next;
}

export interface LessonCacheEntry {
  lesson: any | null;
  tutorScripts: Record<string, string>;
  updatedAt: number | null;
}

export async function getLessonCache(topic: string): Promise<LessonCacheEntry | null> {
  if (!topic || !topic.trim()) return null;
  try {
    const res = await fetch(`/api/db/lesson-cache?topic=${encodeURIComponent(topic)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return {
      lesson: data.lesson ?? null,
      tutorScripts: data.tutorScripts && typeof data.tutorScripts === 'object' ? data.tutorScripts : {},
      updatedAt: data.updatedAt ?? null,
    };
  } catch {
    return null;
  }
}

export async function saveLessonCache(
  topic: string,
  payload: { lesson?: any; tutorScripts?: Record<string, string> }
): Promise<void> {
  if (!topic || !topic.trim()) return;
  try {
    await fetch('/api/db/lesson-cache', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, ...payload }),
    });
  } catch (err) {
    console.error('Erro ao salvar cache da lição no SQLite:', err);
  }
}

export async function clearLessonCache(topic: string): Promise<void> {
  if (!topic || !topic.trim()) return;
  try {
    await fetch(`/api/db/lesson-cache?topic=${encodeURIComponent(topic)}`, {
      method: 'DELETE',
    });
  } catch (err) {
    console.error('Erro ao limpar cache da lição:', err);
  }
}

export function getEnvKeyStatus(): EnvKeyStatusMap {
  return cachedEnvKeyStatus;
}

export async function refreshEnvKeyStatus(): Promise<EnvKeyStatusMap> {
  try {
    const res = await fetch('/api/settings/env-keys');
    if (res.ok) {
      cachedEnvKeyStatus = { ...DEFAULT_ENV_KEY_STATUS, ...(await res.json()) };
      notifySettingsUpdated();
    }
  } catch (err) {
    console.error('Erro ao consultar chaves .env:', err);
  }
  return cachedEnvKeyStatus;
}

export async function saveEnvKeys(
  keys: Partial<Record<RemoteKeyProvider, string>>
): Promise<EnvKeyStatusMap> {
  const res = await fetch('/api/settings/env-keys', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keys }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Falha ao salvar chaves no arquivo .env');
  }
  const data = await res.json();
  if (data.status) {
    cachedEnvKeyStatus = { ...DEFAULT_ENV_KEY_STATUS, ...data.status };
    notifySettingsUpdated();
  }
  return cachedEnvKeyStatus;
}

export async function deleteEnvKey(provider: RemoteKeyProvider): Promise<EnvKeyStatusMap> {
  const res = await fetch(`/api/settings/env-keys/${provider}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Falha ao remover chave do arquivo .env');
  }
  const data = await res.json();
  if (data.status) {
    cachedEnvKeyStatus = { ...DEFAULT_ENV_KEY_STATUS, ...data.status };
    notifySettingsUpdated();
  }
  return cachedEnvKeyStatus;
}

export function isAIConfigured(settings: AISettings = getAISettings()): boolean {
  if (settings.provider === 'offline') {
    return false;
  }
  if (settings.provider === 'local' || settings.provider === 'ollama') {
    return Boolean(settings.model && settings.model.trim());
  }
  if (settings.apiKey && settings.apiKey.trim()) {
    return true;
  }
  const envInfo = cachedEnvKeyStatus[settings.provider as RemoteKeyProvider];
  return Boolean(envInfo?.configured);
}

export async function fetchAvailableModels(
  baseUrl: string,
  apiKey?: string,
  provider?: string
): Promise<string[]> {
  try {
    const response = await fetch('/api/ai/proxy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        baseUrl,
        path: '/v1/models',
        method: 'GET',
        apiKey,
        provider,
      }),
    });

    if (!response.ok) return [];
    const data = await response.json();

    if (data.data && Array.isArray(data.data)) {
      return data.data.map((m: any) => m.id);
    }

    return [];
  } catch (error) {
    console.error('Error fetching models:', error);
    return [];
  }
}

function normalizeMessages(prompt: any): Array<{ role: string; content: string }> {
  if (!Array.isArray(prompt)) {
    return [{ role: 'user', content: String(prompt ?? '') }];
  }
  return prompt.map((m: any) => ({
    role: m.role === 'model' ? 'assistant' : m.role || 'user',
    content:
      typeof m.content === 'string'
        ? m.content
        : Array.isArray(m.parts)
          ? m.parts.map((p: any) => p.text || '').join('')
          : String(m ?? ''),
  }));
}

async function readJsonResponse(
  response: Response,
  fallbackError: string,
  meta?: { endpoint?: string; provider?: string; model?: string }
): Promise<any> {
  const raw = await response.text();
  let parsed: any;
  try {
    parsed = raw ? JSON.parse(raw) : null;
  } catch {
    parsed = null;
  }

  const trimmed = raw.trim();
  if (!response.ok) {
    const errMsg =
      parsed?.error?.message ||
      parsed?.error ||
      (trimmed.startsWith('<')
        ? `${fallbackError} (servidor retornou HTML ${response.status}; tente novamente em instantes)`
        : `${fallbackError} (HTTP ${response.status}${trimmed ? '' : ' — resposta vazia'})`);
    const err = new Error(errMsg);
    recordAppError('Provedor de IA', err, {
      endpoint: meta?.endpoint,
      provider: meta?.provider,
      model: meta?.model,
      httpStatus: response.status,
      rawSnippet: trimmed ? trimmed.slice(0, 300) : '(vazio)',
    });
    throw err;
  }

  if (!parsed) {
    const errMsg = trimmed.startsWith('<')
      ? `${fallbackError} (o servidor retornou uma página HTML inesperada)`
      : `${fallbackError} (resposta vazia ou não JSON recebida do servidor — HTTP ${response.status})`;
    const err = new Error(errMsg);
    recordAppError('Provedor de IA', err, {
      endpoint: meta?.endpoint,
      provider: meta?.provider,
      model: meta?.model,
      httpStatus: response.status,
      rawSnippet: trimmed ? trimmed.slice(0, 300) : '(vazio)',
    });
    throw err;
  }

  return parsed;
}

export async function generateContent(
  prompt: any,
  config?: any,
  modelOverride?: string,
  apiKeyOverride?: string
): Promise<string> {
  const settings = getAISettings();
  const apiKey = apiKeyOverride;
  const model = modelOverride || settings.model;

  // Local AI Inference (node-llama-cpp)
  if (settings.provider === 'local') {
    const promptText =
      typeof prompt === 'string'
        ? prompt
        : normalizeMessages(prompt)
            .map((m) => `${m.role === 'assistant' ? 'Mentor' : 'Aluno'}: ${m.content}`)
            .join('\n\n');

    const response = await fetch('/api/local-ai/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: promptText,
        modelName: model,
        gpuLayers: settings.localConfig?.gpuLayers || 0,
        threads: settings.localConfig?.threads || 4,
      }),
    });

    const data = await readJsonResponse(response, 'Falha na inferência local', {
      endpoint: '/api/local-ai/generate',
      provider: 'local',
      model,
    });
    return data.text;
  }

  // Gemini route (server resolves GEMINI_API_KEY from .env)
  if (settings.provider === 'gemini' && !settings.baseUrl) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiKey) headers['x-gemini-api-key'] = apiKey;

    const response = await fetch('/api/gemini/generate', {
      method: 'POST',
      headers,
      body: JSON.stringify({ prompt, config, model }),
    });

    const data = await readJsonResponse(response, 'Falha na comunicação com o Gemini', {
      endpoint: '/api/gemini/generate',
      provider: 'gemini',
      model,
    });
    return data.text;
  }

  // OpenAI / OpenRouter / Ollama / Custom proxy (server resolves provider key from .env)
  const messages = normalizeMessages(prompt);
  const body: any = {
    model,
    messages,
  };

  if (config?.responseMimeType === 'application/json') {
    if (settings.provider !== 'ollama') {
      body.response_format = { type: 'json_object' };
    }
    const lastMsg = messages[messages.length - 1];
    if (lastMsg && !lastMsg.content.toLowerCase().includes('json')) {
      lastMsg.content += '\n\nRetorne o resultado estritamente em formato JSON.';
    }
  }

  const response = await fetch('/api/ai/proxy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      baseUrl:
        settings.baseUrl ||
        (settings.provider === 'ollama' ? 'http://localhost:11434' : 'https://api.openai.com/v1'),
      path: '/v1/chat/completions',
      method: 'POST',
      provider: settings.provider,
      apiKey,
      body,
    }),
  });

  const data = await readJsonResponse(response, 'Falha na comunicação com o Provedor de IA', {
    endpoint: '/api/ai/proxy',
    provider: settings.provider,
    model,
  });
  return data.choices?.[0]?.message?.content || data.text || '';
}

export function getGeminiKey(): string | null {
  return cachedEnvKeyStatus.gemini?.configured ? 'env' : null;
}

export function hasCustomKey(): boolean {
  return Boolean(cachedEnvKeyStatus.gemini?.configured);
}
