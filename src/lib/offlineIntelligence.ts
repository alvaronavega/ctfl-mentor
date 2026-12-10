import { ALL_OFFLINE_LESSONS } from '../data/offlineSyllabus';
import { OFFLINE_FAQ_BANK } from '../data/offlineFaq';

const STOPWORDS = new Set([
  'a', 'o', 'e', 'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'nos', 'nas',
  'um', 'uma', 'uns', 'umas', 'para', 'por', 'com', 'sem', 'sobre', 'entre',
  'que', 'qual', 'quais', 'como', 'quando', 'onde', 'porque', 'por que', 'pra',
  'ser', 'esta', 'estar', 'sao', 'é', 'foi', 'tem', 'ter', 'pode', 'posso',
  'me', 'te', 'se', 'eu', 'voce', 'isso', 'isto', 'esse', 'essa', 'aquele',
  'mais', 'muito', 'bem', 'nao', 'sim', 'ou', 'ao', 'aos', 'as', 'os',
]);

const SYNONYMS: Record<string, string[]> = {
  bva: ['limite', 'fronteira', 'valores', 'boundary'],
  limite: ['bva', 'fronteira', 'valor'],
  ep: ['particionamento', 'equivalencia', 'particao'],
  particionamento: ['ep', 'equivalencia', 'particao', 'invalida', 'mascaramento'],
  equivalencia: ['ep', 'particionamento', 'particao'],
  regressao: ['mudanca', 'alteracao', 'efeito', 'colateral'],
  confirmacao: ['reteste', 'corrigido', 'defeito'],
  reteste: ['confirmacao'],
  depuracao: ['debugging', 'debug', 'corrigir', 'causa'],
  debugging: ['depuracao', 'debug'],
  erro: ['mistake', 'engano', 'humano'],
  defeito: ['bug', 'fault', 'imperfeicao', 'falha'],
  bug: ['defeito', 'falha', 'erro'],
  falha: ['failure', 'defeito'],
  estatico: ['revisao', 'inspecao', 'walkthrough', 'linter', 'sast'],
  revisao: ['estatico', 'inspecao', 'walkthrough', 'moderador', 'escriba'],
  inspecao: ['revisao', 'formal', 'moderador', 'checklist'],
  walkthrough: ['revisao', 'autor'],
  branca: ['branch', 'ramos', 'instrucoes', 'statement', 'codigo', 'estrutural'],
  branch: ['ramos', 'branca', 'desvio'],
  ramos: ['branch', 'branca', 'instrucoes', 'subsunção'],
  statement: ['instrucoes', 'branca'],
  instrucoes: ['statement', 'branca', 'ramos'],
  exploratorio: ['charter', 'sessao', 'experiencia'],
  charter: ['exploratorio', 'sessao'],
  invest: ['user', 'story', 'historia', 'aceitacao'],
  '3cs': ['user', 'story', 'confirmation', 'conversation', 'card'],
  pert: ['tres', 'pontos', 'estimativa', 'delphi'],
  estimativa: ['pert', 'delphi', 'extrapolacao', 'indices', 'tres', 'pontos'],
  risco: ['produto', 'projeto', 'probabilidade', 'impacto', 'mitigacao'],
  riscos: ['produto', 'projeto', 'probabilidade', 'impacto'],
  severidade: ['prioridade', 'defeito', 'impacto'],
  prioridade: ['severidade', 'defeito', 'urgencia'],
  automacao: ['ferramentas', 'manutencao', 'roi', 'riscos'],
  testware: ['artefatos', 'casos', 'planos', 'dados', 'scripts'],
  'shift-left': ['antecipado', 'cedo', 'sdlc', 'tdd', 'bdd', 'atdd'],
  shift: ['left', 'antecipado', 'cedo'],
  whole: ['equipe', 'completa', 'colaboracao'],
  pesticida: ['desgastam', 'principios', 'wear'],
  desgastam: ['pesticida', 'principios'],
};

function normalizeText(input: string): string {
  return (input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeWithSynonyms(query: string): string[] {
  const baseTokens = normalizeText(query)
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));

  const expanded = new Set<string>(baseTokens);
  for (const tok of baseTokens) {
    const syns = SYNONYMS[tok];
    if (syns) {
      for (const s of syns) expanded.add(s);
    }
  }
  return Array.from(expanded);
}

function scoreDocument(docText: string, docTitle: string, queryTokens: string[], rawTokens: string[]): number {
  const normDoc = normalizeText(docText);
  const normTitle = normalizeText(docTitle);
  let score = 0;

  for (const tok of rawTokens) {
    if (normTitle.includes(tok)) score += 6;
    if (normDoc.includes(tok)) score += 2.5;
  }
  for (const tok of queryTokens) {
    if (!rawTokens.includes(tok)) {
      if (normTitle.includes(tok)) score += 2.5;
      if (normDoc.includes(tok)) score += 1.0;
    }
  }
  return score;
}

export interface OfflineLessonContext {
  title: string;
  sectionSubtitle: string;
  sectionContent: string;
}

export function getCuratedSectionExplanation(
  lessonTitle: string,
  sectionSubtitle: string,
  sectionIndex: number,
  sectionContent: string
): string {
  const normTitle = normalizeText(lessonTitle);
  const normSub = normalizeText(sectionSubtitle);

  for (const [titleKey, lesson] of Object.entries(ALL_OFFLINE_LESSONS)) {
    const kNorm = normalizeText(titleKey);
    const codeMatch = normTitle.match(/^(\d+\.\d+)/);
    const isSameLesson =
      kNorm === normTitle ||
      normTitle.includes(kNorm) ||
      (codeMatch && kNorm.startsWith(codeMatch[1]));

    if (isSameLesson) {
      const bySub = lesson.sections.find(
        (s) => normalizeText(s.subtitle) === normSub || normSub.includes(normalizeText(s.subtitle))
      );
      const target = bySub || lesson.sections[sectionIndex] || lesson.sections[0];
      if (target?.tutorExplanation) {
        return target.tutorExplanation;
      }
    }
  }

  // Fallback spoken explanation synthesized cleanly from current section content
  const cleanSnippet = (sectionContent || '')
    .replace(/[#*`>_]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 420);

  return `Vamos entender melhor ${sectionSubtitle}. Na prática de qualidade de software alinhada ao CTFL quatro ponto zero ponto um, o ponto central aqui é: ${cleanSnippet}. Procure sempre conectar esse conceito a exemplos reais do seu projeto e à redução de riscos para acertar as questões de cenário da prova.`;
}

export function searchOfflineKnowledge(
  question: string,
  lessonContext: OfflineLessonContext,
  knowledgeDocs: Array<{ title?: string; content?: string; source?: string }> = []
): string {
  const rawTokens = normalizeText(question)
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
  const expandedTokens = tokenizeWithSynonyms(question);

  if (expandedTokens.length === 0) {
    const fallbackExp = getCuratedSectionExplanation(
      lessonContext.title,
      lessonContext.sectionSubtitle,
      0,
      lessonContext.sectionContent
    );
    return `**[Modo Offline · Mentor CTFL v4.0.1]**\n\nVocê está estudando **${lessonContext.sectionSubtitle}** (*${lessonContext.title}*).\n\n${fallbackExp}`;
  }

  // 1. Score curated FAQ entries
  const rankedFaqs = OFFLINE_FAQ_BANK.map((faq) => {
    const fullText = `${faq.title} ${faq.keywords.join(' ')} ${faq.summary} ${faq.example} ${faq.examTip}`;
    return {
      faq,
      score: scoreDocument(fullText, faq.title, expandedTokens, rawTokens),
    };
  })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score);

  // 2. Score curated curriculum sections
  const lessonHits: Array<{ lessonTitle: string; subtitle: string; explanation: string; example?: string; score: number }> = [];
  for (const lesson of Object.values(ALL_OFFLINE_LESSONS)) {
    const isCurrentBonus = normalizeText(lesson.title) === normalizeText(lessonContext.title) ? 2.5 : 0;
    for (const sec of lesson.sections) {
      const fullText = `${lesson.title} ${sec.subtitle} ${sec.keyConcepts.join(' ')} ${sec.content} ${sec.tutorExplanation}`;
      const score = scoreDocument(fullText, `${lesson.title} ${sec.subtitle}`, expandedTokens, rawTokens) + isCurrentBonus;
      if (score >= 4) {
        lessonHits.push({
          lessonTitle: lesson.title,
          subtitle: sec.subtitle,
          explanation: sec.tutorExplanation,
          example: lesson.examples[0] ? `${lesson.examples[0].title}: ${lesson.examples[0].description}` : undefined,
          score,
        });
      }
    }
  }
  lessonHits.sort((a, b) => b.score - a.score);

  // 3. Score SQLite knowledge_base docs (including custom user PDFs!)
  const customHits = (knowledgeDocs || [])
    .map((doc) => ({
      doc,
      score: scoreDocument(doc.content || '', doc.title || '', expandedTokens, rawTokens) + (doc.source !== 'official' ? 2 : 0),
    }))
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score);

  // Pick best synthesized answer
  if (rankedFaqs.length > 0 && rankedFaqs[0].score >= (lessonHits[0]?.score || 0)) {
    const best = rankedFaqs[0].faq;
    const secondaryDoc = customHits[0]?.doc;
    let answer = `**[Mentor Offline · ${best.title}]**\n\n${best.summary}\n\n**Exemplo prático:** ${best.example}\n\n**Dica para a prova CTFL v4.0.1:** ${best.examTip}`;
    if (secondaryDoc && customHits[0].score >= 6) {
      answer += `\n\n---\n*Referência adicional em "${secondaryDoc.title}":*\n${(secondaryDoc.content || '').slice(0, 320).trim()}...`;
    }
    return answer;
  }

  if (customHits.length > 0 && customHits[0].score > (lessonHits[0]?.score || 0)) {
    const doc = customHits[0].doc;
    return `**[Mentor Offline · Material Importado / Base]**\n\nEncontrei referência relevante em **${doc.title}**:\n\n${(doc.content || '').slice(0, 700).trim()}${(doc.content || '').length > 700 ? '...' : ''}`;
  }

  if (lessonHits.length > 0) {
    const hit = lessonHits[0];
    let answer = `**[Mentor Offline · ${hit.lessonTitle}]**\n\nSobre **${hit.subtitle}**:\n\n${hit.explanation}`;
    if (hit.example) {
      answer += `\n\n**Exemplo prático:** ${hit.example}`;
    }
    return answer;
  }

  // Contextual fallback using current section's curated explanation
  const currentExplanation = getCuratedSectionExplanation(
    lessonContext.title,
    lessonContext.sectionSubtitle,
    0,
    lessonContext.sectionContent
  );
  return `**[Mentor Offline · ${lessonContext.sectionSubtitle}]**\n\nNão encontrei um tópico específico com exatamente essas palavras na base offline, mas no contexto da seção atual (**${lessonContext.title}**):\n\n${currentExplanation}\n\n*Dica: tente perguntar usando termos do Syllabus como "Particionamento", "Shift-Left", "Ramos", "Risco de Produto", "Inspeção", "INVEST" ou "Confirmação vs Regressão".*`;
}
