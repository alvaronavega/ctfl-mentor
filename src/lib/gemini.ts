import {
  generateContent,
  getAISettings,
  getLessonCache,
  isAIConfigured,
  saveLessonCache,
} from "./geminiClient";
import {
  getOfflineLesson,
  getOfflineExamQuestions,
  hasOfflineLesson,
} from "../data/offlineSyllabus";

function parseAIJson<T = any>(rawText: string, fallback: T): T {
  if (!rawText) return fallback;
  const cleaned = rawText
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/g, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("A resposta da IA não retornou um JSON válido.");
  }
}

export function canUseOnlineAI(): boolean {
  const settings = getAISettings();
  if (!isAIConfigured(settings)) return false;
  if (
    typeof navigator !== "undefined" &&
    navigator.onLine === false &&
    settings.provider !== "local" &&
    settings.provider !== "ollama"
  ) {
    return false;
  }
  return true;
}

export const generateLessonContent = async (
  topic: string,
  pdfContent?: string,
  options?: { forceRefresh?: boolean }
) => {
  // 1. Always prioritize SQLite cache and pre-seeded official offline syllabus
  if (!pdfContent && !options?.forceRefresh) {
    const cached = await getLessonCache(topic);
    if (cached?.lesson && Array.isArray(cached.lesson.sections) && cached.lesson.sections.length > 0) {
      return {
        ...cached.lesson,
        canonicalTopic: topic,
      };
    }

    if (hasOfflineLesson(topic)) {
      const offline = getOfflineLesson(topic);
      const lessonToStore = { ...offline, canonicalTopic: topic };
      void saveLessonCache(topic, { lesson: lessonToStore });
      return lessonToStore;
    }
  }

  // 2. If offline or AI disabled/not configured, build offline structured lesson cleanly
  if (!canUseOnlineAI()) {
    const offline = getOfflineLesson(topic, pdfContent);
    return {
      ...offline,
      canonicalTopic: pdfContent ? undefined : topic,
    };
  }

  const prompt = `
    Você é um mentor especialista na certificação ISTQB CTFL v4.0.1 (Certified Tester Foundation Level).
    Estude o seguinte conteúdo (ou tópico) e gere uma aula interativa completa em Português alinhada ao Syllabus v4.0.1.
    
    Conteúdo: ${pdfContent || topic}
    
    A aula deve ter:
    1. Título cativante.
    2. Introdução clara.
    3. Tópicos detalhados com conceitos-chave destacados (usando a terminologia oficial do Syllabus v4.0.1, como work products, testware e rastreabilidade).
    4. Exemplos práticos do mundo real de testes.
    5. Um pequeno quiz de 3 questões no final para validar o aprendizado.
    
    Retorne o resultado estritamente em formato JSON seguindo este esquema:
    {
      "title": "String",
      "sections": [
        { "subtitle": "String", "content": "Markdown text", "keyConcepts": ["String"] }
      ],
      "examples": [ { "title": "String", "description": "String" } ],
      "quiz": [
        { "question": "String", "options": ["String"], "correctIndex": 0, "explanation": "String" }
      ],
      "flashcards": [
        { "front": "String", "back": "String" }
      ]
    }
  `;

  try {
    const text = await generateContent(prompt, {
      responseMimeType: "application/json",
    });

    const parsed = parseAIJson<any>(text, {});
    if (!pdfContent && parsed && Array.isArray(parsed.sections) && parsed.sections.length > 0) {
      const lessonToCache = {
        ...parsed,
        canonicalTopic: topic,
      };
      await saveLessonCache(topic, { lesson: lessonToCache });
      return lessonToCache;
    }

    return parsed;
  } catch (error) {
    console.error("Erro ao gerar aula:", error);
    throw error;
  }
};

export const generateStudyPlan = async (userProgress: any) => {
  if (!canUseOnlineAI()) return null;

  const prompt = `
    Com base no progresso do usuário no CTFL v4.0.1: ${JSON.stringify(userProgress)}
    Gere um plano de estudo diário sugerindo o que revisar e o que estudar de novo hoje.
    Retorne em JSON com uma lista de tarefas.
  `;
  
  try {
    const text = await generateContent(prompt, { 
      responseMimeType: "application/json" 
    });
    
    return parseAIJson(text, null);
  } catch {
    return null;
  }
};

export const generateExamQuestions = async (
  topic: string = "Geral CTFL 4.0.1",
  count: number = 10,
  options?: { useAI?: boolean }
) => {
  // Prioritize offline bank by default; generate with AI only when explicitly requested by the user
  if (!options?.useAI || !canUseOnlineAI()) {
    return getOfflineExamQuestions(topic);
  }

  const prompt = `
    Gere ${count} questões de simulado para a certificação CTFL v4.0.1 da ISTQB sobre: ${topic}.
    As questões devem seguir o padrão oficial (K1, K2 ou K3) e a terminologia atualizada da v4.0.1.
    
    Retorne o resultado estritamente em formato JSON seguindo este esquema:
    {
      "questions": [
        {
          "id": "String",
          "question": "String",
          "options": ["String", "String", "String", "String"],
          "correctIndex": 0,
          "explanation": "String"
        }
      ]
    }
  `;

  try {
    const text = await generateContent(prompt, { 
      responseMimeType: "application/json" 
    });
    return parseAIJson<{ questions?: any[] }>(text, { questions: [] }).questions || [];
  } catch (error) {
    console.error("Erro ao gerar simulado:", error);
    throw error;
  }
};
