import type { RemoteKeyProvider } from '../types/ai';

import { buildSyllabusExtractPrompt } from '../lib/syllabusImportPrompt';
import { generateStructuredJsonOnServer } from './aiServerClient';

export async function extractSyllabusJson(input: {
  provider: RemoteKeyProvider;
  model: string;
  extractedText: string;
}): Promise<any> {
  const prompt = buildSyllabusExtractPrompt(input.extractedText);
  return await generateStructuredJsonOnServer({
    provider: input.provider,
    model: input.model,
    prompt,
  });
}
