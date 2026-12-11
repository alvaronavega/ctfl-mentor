import type { RemoteKeyProvider } from '../types/ai';

export async function generateStructuredJsonOnServer(input: {
  provider: RemoteKeyProvider;
  model: string;
  prompt: string;
}): Promise<any> {
  const res = await fetch('/api/ai/provider/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: input.provider,
      model: input.model,
      prompt: input.prompt,
      config: { responseMimeType: 'application/json' },
    }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Falha ao gerar JSON via provedor de IA');
  }
  return await res.json();
}
