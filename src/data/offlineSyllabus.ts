import { OFFLINE_CURRICULUM_PART_1, CuratedLesson, CuratedSection } from './offlineCurriculumPart1';
import { OFFLINE_CURRICULUM_PART_2 } from './offlineCurriculumPart2';

export type OfflineLesson = CuratedLesson;
export type OfflineSection = CuratedSection;

export interface OfflineExamQuestion {
  id: string;
  chapter: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const ALL_OFFLINE_LESSONS: Record<string, CuratedLesson> = {
  ...OFFLINE_CURRICULUM_PART_1,
  ...OFFLINE_CURRICULUM_PART_2,
};

export const OFFLINE_EXAM_BANK: OfflineExamQuestion[] = [
  {
    id: "q-401-1",
    chapter: 1,
    question: "Segundo o CTFL v4.0.1, qual das alternativas descreve corretamente a relação entre erro, defeito e falha?",
    options: [
      "Um defeito no código sempre gera uma falha visível imediatamente.",
      "Um erro humano pode introduzir um defeito em um produto de trabalho, que ao ser executado pode causar uma falha.",
      "Uma falha é sempre causada por erro de hardware, nunca por defeito de software.",
      "Erro e defeito são sinônimos exatos no glossário ISTQB."
    ],
    correctIndex: 1,
    explanation: "Pessoas cometem erros (engano), que podem introduzir defeitos (bugs) em um produto de trabalho; quando executado, um defeito pode resultar em uma falha."
  },
  {
    id: "q-401-2",
    chapter: 1,
    question: "Na versão 4.0.1 do Syllabus, o que caracteriza a 'Abordagem de Equipe Completa' (Whole-Team Approach)?",
    options: [
      "Apenas testadores independentes participam das cerimônias de qualidade.",
      "Qualquer membro da equipe com conhecimento e habilidades necessárias pode realizar tarefas de teste, compartilhando a responsabilidade pela qualidade.",
      "Desenvolvedores não devem escrever testes unitários para manter independência.",
      "O gerente de projetos executa todos os testes de aceitação."
    ],
    correctIndex: 1,
    explanation: "A abordagem de equipe completa promove colaboração entre todos os membros da equipe, tornando a qualidade responsabilidade coletiva."
  },
  {
    id: "q-401-3",
    chapter: 2,
    question: "O que representa a prática 'Shift-Left' no contexto do ciclo de vida de desenvolvimento (SDLC)?",
    options: [
      "Adiar os testes de sistema para após a implantação em produção.",
      "Realizar atividades de teste o mais cedo possível no ciclo de vida, como revisar requisitos e aplicar TDD.",
      "Executar apenas testes manuais antes dos testes automatizados.",
      "Substituir testes de integração por testes de manutenção."
    ],
    correctIndex: 1,
    explanation: "Shift-Left significa antecipar testes e revisões para fases iniciais do SDLC para prevenir defeitos e reduzir custos."
  },
  {
    id: "q-401-4",
    chapter: 2,
    question: "Quais são os dois tipos de teste relacionados a mudanças após uma correção ou alteração no software?",
    options: [
      "Teste estático e teste exploratório",
      "Teste de confirmação e teste de regressão",
      "Teste de componente e teste de aceitação",
      "Teste de caixa-branca e teste de usabilidade"
    ],
    correctIndex: 1,
    explanation: "Teste de confirmação verifica se o defeito foi corrigido; teste de regressão verifica se nenhuma parte inalterada foi afetada negativamente."
  },
  {
    id: "q-401-5",
    chapter: 3,
    question: "Qual das afirmações sobre Teste Estático no CTFL v4.0.1 está CORRETA?",
    options: [
      "Teste estático requer a execução do código em ambiente de homologação.",
      "Teste estático detecta defeitos diretamente em produtos de trabalho sem executá-los.",
      "Apenas código-fonte compilável pode passar por teste estático.",
      "Inspeções formais não possuem papéis definidos."
    ],
    correctIndex: 1,
    explanation: "O teste estático avalia produtos de trabalho (documentos, código, histórias) sem execução, por meio de revisões ou análise estática."
  },
  {
    id: "q-401-6",
    chapter: 4,
    question: "De acordo com a clarificação do CTFL v4.0.1 sobre Particionamento de Equivalência, como devem ser testadas as partições inválidas?",
    options: [
      "Sempre combinando todas as entradas inválidas em um único caso de teste para economizar tempo.",
      "Individualmente (uma entrada inválida por vez), para evitar mascaramento de defeitos.",
      "Apenas em testes de caixa-branca.",
      "Somente após 100% de cobertura de ramos."
    ],
    correctIndex: 1,
    explanation: "A v4.0.1 reforça que partições inválidas devem ser testadas individualmente para evitar que uma falha impeça a detecção de outra."
  },
  {
    id: "q-401-7",
    chapter: 4,
    question: "Qual técnica de teste pertence às 'Abordagens Baseadas em Colaboração' (Seção 4.5 do CTFL v4.0.1)?",
    options: [
      "Teste de Transição de Estados",
      "Cobertura de Ramos",
      "Desenvolvimento Orientado a Testes de Aceitação (ATDD)",
      "Suposição de Erro (Error Guessing)"
    ],
    correctIndex: 2,
    explanation: "A seção 4.5 aborda Escrita de User Stories, Critérios de Aceitação e ATDD."
  },
  {
    id: "q-401-8",
    chapter: 5,
    question: "Qual é a diferença entre Risco de Produto e Risco de Projeto no gerenciamento de riscos (Seção 5.2)?",
    options: [
      "Risco de produto está ligado à qualidade do objeto de teste (ex.: cálculo incorreto); risco de projeto afeta cronograma, orçamento ou recursos.",
      "Risco de projeto só existe em metodologias cascata.",
      "Risco de produto nunca influencia a priorização de testes.",
      "Não há distinção no CTFL v4.0.1."
    ],
    correctIndex: 0,
    explanation: "Riscos de produto referem-se a falhas potenciais nas características de qualidade do sistema; riscos de projeto envolvem gestão, pessoas, prazos e ferramentas."
  },
  {
    id: "q-401-9",
    chapter: 5,
    question: "Qual ferramenta conceitual da Seção 5.1 organiza tipos de teste em torno de suporte à equipe vs. crítica ao produto e tecnologia vs. negócio?",
    options: [
      "Tabela de Decisão",
      "Quadrantes de Teste",
      "Grafo de Fluxo de Controle",
      "Matriz RACI"
    ],
    correctIndex: 1,
    explanation: "Os Quadrantes de Teste (Q1 a Q4) agrupam níveis e tipos de teste de acordo com foco em tecnologia/negócio e suporte à equipe/crítica ao produto."
  },
  {
    id: "q-401-10",
    chapter: 6,
    question: "Qual dos itens abaixo é um RISCO conhecido da automação de testes (Capítulo 6)?",
    options: [
      "Redução de trabalho repetitivo manual.",
      "Expectativas irreais sobre os benefícios e subestimação do esforço de manutenção dos scripts.",
      "Maior consistência e repetibilidade na execução de regressão.",
      "Feedback mais rápido em pipelines de CI/CD."
    ],
    correctIndex: 1,
    explanation: "Entre os riscos da automação estão expectativas irreais, custo contínuo de manutenção dos scripts e falsa sensação de cobertura."
  }
];

function findCuratedLesson(topic: string): CuratedLesson | null {
  if (!topic) return null;
  if (ALL_OFFLINE_LESSONS[topic]) return ALL_OFFLINE_LESSONS[topic];

  const normalized = topic.trim().toLowerCase();
  const codeMatch = normalized.match(/^(\d+\.\d+)/);
  for (const [key, lesson] of Object.entries(ALL_OFFLINE_LESSONS)) {
    const keyLower = key.toLowerCase();
    if (keyLower === normalized || keyLower.includes(normalized) || normalized.includes(keyLower)) {
      return lesson;
    }
    if (codeMatch && keyLower.startsWith(codeMatch[1])) {
      return lesson;
    }
  }
  return null;
}

export function hasOfflineLesson(topic: string): boolean {
  return Boolean(findCuratedLesson(topic));
}

export function getOfflineLesson(topic: string, pdfContent?: string): CuratedLesson {
  if (!pdfContent) {
    const curated = findCuratedLesson(topic);
    if (curated) return curated;
  }

  const cleanSource = pdfContent ? pdfContent.trim() : '';
  const summarySnippet = cleanSource
    ? cleanSource.slice(0, 1400) + (cleanSource.length > 1400 ? '...' : '')
    : `Este módulo faz parte do currículo oficial **ISTQB CTFL v4.0.1** e aborda os conceitos essenciais de **${topic}**.`;

  return {
    title: pdfContent ? `Estudo Dirigido: ${topic.slice(0, 48)}` : `${topic} (CTFL v4.0.1)`,
    chapter: 1,
    sections: [
      {
        subtitle: `Visão Geral: ${topic}`,
        content: `${summarySnippet}\n\n### Pontos-chave para o exame CTFL v4.0.1\n- Utilize a terminologia oficial do Glossário ISTQB (*work products*, *testware*, rastreabilidade).\n- Relacione a teoria com situações práticas do dia a dia de QA e com os níveis cognitivos K1, K2 e K3.\n- Revise os critérios de entrada, saída e o impacto em qualidade e redução de riscos.`,
        keyConcepts: ["CTFL v4.0.1", "Testware", "Work Products", "Níveis K1/K2/K3"],
        tutorExplanation: `Vamos analisar este material sobre ${topic} com foco direto na prova do CTFL quatro ponto zero ponto um. Ao revisar este trecho, procure identificar três pontos essenciais: qual é o risco que estamos mitigando, quais produtos de trabalho ou testware estão envolvidos e como validar os critérios de aceitação com rastreabilidade clara.`
      },
      {
        subtitle: "Aplicação Prática e Armadilhas de Prova",
        content: `Na certificação **CTFL v4.0.1**, muitas questões exigem distinguir responsabilidade técnica de boas práticas colaborativas.\n\n- **Dica 1:** Sempre avalie se a atividade ocorre de forma estática (sem execução) ou dinâmica (com execução).\n- **Dica 2:** Lembre-se da rastreabilidade bidirecional entre base de teste, condições de teste, casos de teste e defeitos.\n- **Dica 3:** Conecte **${topic}** à prevenção de defeitos o mais cedo possível (*Shift-Left*).`,
        keyConcepts: ["Rastreabilidade", "Shift-Left", "Prevenção de Defeitos"],
        tutorExplanation: `Na prática de QA e nas questões da prova, o segredo é nunca decorar frases soltas: pense sempre se o teste acontece antes do código rodar, de forma estática, ou com o software executando. Além disso, mantenha rastreabilidade entre o requisito original e os casos de teste para responder rapidamente a qualquer mudança de escopo.`
      }
    ],
    examples: [
      {
        title: `Cenário Prático em ${topic}`,
        description: `Ao aplicar os conceitos de ${topic} desde o refinamento de requisitos, a equipe reduz retrabalho, melhora a cobertura de riscos e mantém o testware rastreável.`
      }
    ],
    quiz: [
      {
        question: `No contexto de "${topic}" segundo o CTFL v4.0.1, qual prática contribui diretamente para maior qualidade e rastreabilidade?`,
        options: [
          "Manter vínculo bidirecional entre a base de teste e o testware produzido.",
          "Executar testes apenas após a entrega em produção.",
          "Eliminar revisões estáticas para acelerar entregas.",
          "Ignorar critérios de entrada e saída."
        ],
        correctIndex: 0,
        explanation: "A rastreabilidade bidirecional entre base de teste e testware facilita análise de impacto, cobertura e auditoria de qualidade."
      },
      {
        question: "Qual é a nota mínima de aprovação e duração padrão do exame ISTQB CTFL v4.0.1?",
        options: [
          "50% (20 de 40 questões) em 90 minutos.",
          "65% (26 de 40 questões) em 60 minutos.",
          "75% (30 de 40 questões) em 45 minutos.",
          "80% (32 de 40 questões) em 120 minutos."
        ],
        correctIndex: 1,
        explanation: "O exame CTFL v4.0.1 exige 65% de acertos (26 de 40 questões) em 60 minutos (75 min para não nativos)."
      },
      {
        question: "Como a versão 4.0.1 orienta o teste de partições inválidas no Particionamento de Equivalência?",
        options: [
          "Agrupar todas as entradas inválidas em um único teste.",
          "Testar partições inválidas individualmente para evitar mascaramento de defeitos.",
          "Ignorar partições inválidas se o código compilar.",
          "Aplicar apenas em testes de performance."
        ],
        correctIndex: 1,
        explanation: "Testar partições inválidas uma por vez evita que um erro mascare outro defeito na validação."
      }
    ],
    flashcards: [
      {
        front: `Qual o foco principal de "${topic}" no CTFL v4.0.1?`,
        back: `Aplicar boas práticas do Syllabus v4.0.1 com foco em testware rastreável, redução de riscos e feedback contínuo.`
      },
      {
        front: "Qual a estrutura oficial da prova CTFL v4.0.1?",
        back: "40 questões de múltipla escolha, 60 minutos de duração e 65% (26 acertos) para aprovação."
      }
    ]
  };
}

export function getOfflineExamQuestions(topic: string = "Geral CTFL 4.0.1"): OfflineExamQuestion[] {
  const chapterMatch = topic.match(/Módulo\s+(\d+)/i) || topic.match(/^(\d+)\./);
  if (chapterMatch) {
    const ch = parseInt(chapterMatch[1], 10);
    const filtered = OFFLINE_EXAM_BANK.filter(q => q.chapter === ch);
    if (filtered.length > 0) return filtered;
  }
  return OFFLINE_EXAM_BANK;
}
