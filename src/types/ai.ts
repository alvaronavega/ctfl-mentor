export type AIProviderType = 'offline' | 'gemini' | 'openai' | 'ollama' | 'openrouter' | 'custom' | 'local';

export type RemoteKeyProvider = 'gemini' | 'openai' | 'openrouter' | 'custom';

export interface EnvKeyStatus {
  configured: boolean;
  envVar: string;
  masked: string;
}

export type EnvKeyStatusMap = Record<RemoteKeyProvider, EnvKeyStatus>;

export interface AISettings {
  provider: AIProviderType;
  baseUrl: string;
  model: string;
  apiKey?: string;
  localConfig?: {
    gpuLayers: number;
    threads: number;
  };
  providerProfiles?: Partial<Record<AIProviderType, { baseUrl?: string; model?: string }>>;
}

export const DEPRECATED_GEMINI_MODELS = new Set([
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-pro',
  'gemini-2.0-flash',
  'gemini-2.0-pro',
  'gemini-2.0-flash-thinking',
]);

export function normalizeProviderModel(provider: AIProviderType, model?: string): string {
  if (provider !== 'gemini') {
    return (model || '').trim();
  }
  const cleaned = (model || '').trim().replace(/^models\//, '');
  if (!cleaned || DEPRECATED_GEMINI_MODELS.has(cleaned)) {
    return 'gemini-4-hydrogen';
  }
  return cleaned;
}

export const DEFAULT_AI_SETTINGS: AISettings = {
  provider: 'gemini',
  baseUrl: '',
  model: 'gemini-4-hydrogen',
  localConfig: {
    gpuLayers: 0,
    threads: 4,
  },
  providerProfiles: {},
};

export const DEFAULT_ENV_KEY_STATUS: EnvKeyStatusMap = {
  gemini: { configured: false, envVar: 'GEMINI_API_KEY', masked: '' },
  openai: { configured: false, envVar: 'OPENAI_API_KEY', masked: '' },
  openrouter: { configured: false, envVar: 'OPENROUTER_API_KEY', masked: '' },
  custom: { configured: false, envVar: 'CUSTOM_AI_API_KEY', masked: '' },
};

export type TutorNarrationMode = 'read' | 'explain' | 'read_and_explain';

export interface TutorVoicePrefs {
  autoLessonNarration: boolean;
  lessonMode: TutorNarrationMode;
  autoChatNarration: boolean;
}

export const DEFAULT_TUTOR_VOICE_PREFS: TutorVoicePrefs = {
  autoLessonNarration: false,
  lessonMode: 'read_and_explain',
  autoChatNarration: false,
};
