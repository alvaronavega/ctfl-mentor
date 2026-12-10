import {
  generateContent,
  getAISettings,
  getLessonCache,
  isAIConfigured,
  saveLessonCache,
} from "../lib/geminiClient";
import {
  getCuratedSectionExplanation,
  searchOfflineKnowledge,
} from "../lib/offlineIntelligence";

export interface TutorMessage {
  role: 'user' | 'model';
  text: string;
}

export interface SectionTutorExplanationResult {
  text: string;
  source: 'cache' | 'ai' | 'offline';
}

function canUseOnlineAI(): boolean {
  const settings = getAISettings();
  if (!isAIConfigured(settings)) return false;
  if (
    typeof navigator !== 'undefined' &&
    navigator.onLine === false &&
    settings.provider !== 'local' &&
    settings.provider !== 'ollama'
  ) {
    return false;
  }
  return true;
}

function cleanSpokenExplanation(raw: string): string {
  return (raw || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`#>~•▪▫]/g, '')
    .replace(/^\s*[-+]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function getOfflineTutorAnswer(
  question: string,
  lessonContext: { title: string; sectionSubtitle: string; sectionContent: string }
): Promise<string> {
  let docs: Array<{ title?: string; content?: string; source?: string }> = [];
  try {
    const res = await fetch('/api/db/knowledge');
    if (res.ok) {
      const parsed = await res.json();
      if (Array.isArray(parsed)) docs = parsed;
    }
  } catch {
    // Continue using built-in curated CTFL knowledge bank & FAQ
  }

  return searchOfflineKnowledge(question, lessonContext, docs);
}

export const getSectionTutorExplanation = async (
  lessonKey: string,
  sectionIndex: number,
  section: { subtitle: string; content: string; tutorExplanation?: string },
  options?: { forceRefresh?: boolean }
): Promise<SectionTutorExplanationResult> => {
  const scriptKey = String(sectionIndex);

  if (!options?.forceRefresh) {
    const cached = await getLessonCache(lessonKey);
    const cachedText = cached?.tutorScripts?.[scriptKey];
    if (cachedText && cachedText.trim()) {
      return { text: cachedText.trim(), source: 'cache' };
    }
  }

  if (canUseOnlineAI()) {
    const prompt = `
      Você é um mentor especialista na certificação ISTQB CTFL v4.0.1 conversando em voz alta com um aluno brasileiro.
      Lição: "${lessonKey}"
      Seção: "${section.subtitle}"
      Conteúdo da seção: "${section.content}"

      Crie uma explicação falada natural, clara e didática em Português do Brasil com 3 a 5 frases:
      1. Explique a essência do conceito com suas próprias palavras (sem repetir o texto literalmente).
      2. Dê 1 exemplo prático concreto do dia a dia de QA / engenharia de software.
      3. Feche com 1 dica objetiva de como o exame CTFL v4.0.1 costuma cobrar ou criar pegadinha nesse tema.

      Regras obrigatórias de formato:
      - Escreva exclusivamente em texto corrido natural para leitura em voz alta (TTS).
      - NÃO use markdown, asteriscos, títulos, listas com traços, emojis ou blocos de código.
    `;

    try {
      const raw = await generateContent(prompt);
      const cleaned = cleanSpokenExplanation(raw);
      if (cleaned) {
        await saveLessonCache(lessonKey, {
          tutorScripts: { [scriptKey]: cleaned },
        });
        return { text: cleaned, source: 'ai' };
      }
    } catch (err) {
      console.warn('Falha ao gerar explicação do tutor via IA; usando base curada offline:', err);
    }
  }

  const offlineText =
    section.tutorExplanation?.trim() ||
    getCuratedSectionExplanation(lessonKey, section.subtitle, sectionIndex, section.content);

  return { text: offlineText, source: 'offline' };
};

export const askTutor = async (
  question: string,
  lessonContext: { title: string; sectionSubtitle: string; sectionContent: string },
  history: TutorMessage[]
) => {
  if (!canUseOnlineAI()) {
    return getOfflineTutorAnswer(question, lessonContext);
  }

  const prompt = `
    Você é um mentor especialista na certificação ISTQB CTFL v4.0.1.
    O aluno está estudando a lição: "${lessonContext.title}".
    A seção atual é: "${lessonContext.sectionSubtitle}".
    Conteúdo da seção: "${lessonContext.sectionContent}"

    Pergunta do aluno: "${question}"

    Instruções para você:
    1. Responda de forma clara, didática e focada no Syllabus CTFL v4.0.1.
    2. Se a dúvida permitir, dê um exemplo prático de teste.
    3. Mantenha um tom encorajador.
    4. Seja conciso.
  `;

  try {
    const contents = [
      ...history.map((m) => ({
        role: m.role === 'model' ? 'assistant' : m.role,
        content: m.text,
      })),
      { role: 'user', content: prompt },
    ];

    const text = await generateContent(contents);
    return text;
  } catch (error) {
    console.error("Tutor Error:", error);
    const offlineFallback = await getOfflineTutorAnswer(question, lessonContext);
    return `${offlineFallback}\n\n*(Observação: o provedor de IA online não respondeu no momento, então utilizei a base inteligente offline.)*`;
  }
};
