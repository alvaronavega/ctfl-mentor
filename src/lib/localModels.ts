const HF_ORIGIN = 'https://huggingface.co/';
const LOCAL_HF_PREFIX = '/models/hf/';

const REMOTE_TO_LOCAL: Array<[string, string]> = [
  [HF_ORIGIN, LOCAL_HF_PREFIX],
  [
    'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize',
    '/piper-wasm/piper_phonemize',
  ],
];

export const LOCAL_MODEL_FILES = {
  kokoro: '/models/hf/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/onnx/model_quantized.onnx',
  piper: (voiceId: string) => {
    const [locale, speaker, quality] = voiceId.split('-');
    const lang = locale.split('_')[0];
    return `/models/hf/diffusionstudio/piper-voices/resolve/main/${lang}/${locale}/${speaker}/${quality}/${voiceId}.onnx`;
  },
};

export function toLocalModelUrl(url: string): string {
  for (const [remote, local] of REMOTE_TO_LOCAL) {
    if (url.startsWith(remote)) return local + url.slice(remote.length);
  }
  return url;
}

let installed = false;

export function installLocalModelRedirect(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  const originalFetch = window.fetch.bind(window);
  window.fetch = (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
    if (typeof input === 'string') {
      const rewritten = toLocalModelUrl(input);
      return originalFetch(rewritten, init);
    }
    if (input instanceof URL) {
      const rewritten = toLocalModelUrl(input.href);
      return originalFetch(rewritten === input.href ? input : rewritten, init);
    }
    if (input instanceof Request) {
      const rewritten = toLocalModelUrl(input.url);
      return originalFetch(rewritten === input.url ? input : new Request(rewritten, input), init);
    }
    return originalFetch(input, init);
  };
}

export async function assertLocalModelAvailable(
  kind: 'Kokoro' | 'Piper',
  url: string
): Promise<void> {
  let ok: boolean;
  try {
    const res = await fetch(url, { method: 'HEAD' });
    const type = res.headers.get('content-type') || '';
    ok = res.ok && !type.includes('text/html');
  } catch {
    ok = false;
  }
  if (!ok) {
    throw new Error(
      `Modelo offline do ${kind} não encontrado em ${url}. ` +
        'Rode "npm run setup:tts" (com acesso ao huggingface.co) ou copie a pasta local-models/ de outra máquina.'
    );
  }
}
