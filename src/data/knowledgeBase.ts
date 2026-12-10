export interface KnowledgeDoc {
  id: string;
  title: string;
  content: string;
  category: 'syllabus' | 'exam_pattern' | 'official_test';
  tags: string[];
}

export const OFFICIAL_KNOWLEDGE_BASE: KnowledgeDoc[] = [
  {
    id: 'ctfl-401-intro',
    title: 'CTFL v4.0.1 - Fundamentos de Teste e Testware',
    category: 'syllabus',
    tags: ['capitulo 1', 'fundamentos', 'testware', 'rastreabilidade'],
    content: `No Syllabus ISTQB CTFL v4.0.1, o teste de software avalia a qualidade de produtos de trabalho (work products) e reduz o risco de falhas em produção.
    Principais atualizações v4.0.1: uso consistente de 'work products' (produtos de trabalho) e 'testware' (artefatos de teste como planos, casos, dados e scripts), além de rastreabilidade bidirecional entre base de teste e testware.
    Atividades do processo de teste: Planejamento, Monitoramento e Controle, Análise, Modelagem (Design), Implementação, Execução e Conclusão.
    Habilidades essenciais: abordagem de equipe completa (Whole-Team Approach) e independência de teste.`
  },
  {
    id: 'ctfl-401-sdlc-static',
    title: 'CTFL v4.0.1 - SDLC, Shift-Left, DevOps e Teste Estático',
    category: 'syllabus',
    tags: ['capitulo 2', 'capitulo 3', 'sdlc', 'shift-left', 'revisão', 'iso 25010'],
    content: `Capítulo 2 (v4.0.1): impacto do SDLC (sequencial, iterativo, incremental, ágil), abordagens Test-First (TDD, ATDD, BDD), Shift-Left, DevOps e retrospectivas.
    Níveis de teste: Componente, Integração de Componentes, Sistema, Integração de Sistemas e Aceitação.
    Tipos de teste: Funcional e Não Funcional (alinhado à ISO/IEC 25010:2023, incluindo capacidade de interação e flexibilidade), Caixa-Branca, Caixa-Preta e testes relacionados a mudanças (Confirmação e Regressão).
    Capítulo 3 (v4.0.1): Teste Estático analisa produtos de trabalho sem execução, gerando feedback antecipado via revisões (Informal, Walkthrough, Revisão Técnica e Inspeção).`
  },
  {
    id: 'ctfl-401-techniques-collab',
    title: 'CTFL v4.0.1 - Técnicas de Teste e Abordagens Colaborativas',
    category: 'syllabus',
    tags: ['capitulo 4', 'caixa-preta', 'caixa-branca', 'atdd', 'particionamento'],
    content: `Capítulo 4 (v4.0.1): Técnicas de Caixa-Preta (Particionamento de Equivalência — testando partições inválidas uma por vez para evitar mascaramento — Análise de Valor Limite de 2 e 3 valores, Tabela de Decisão e Transição de Estados).
    Técnicas de Caixa-Branca: Cobertura de Instruções (Statement) e Cobertura de Ramos (Branch).
    Técnicas Baseadas na Experiência: Suposição de Erro, Teste Exploratório e Baseado em Checklist.
    Seção 4.5 Abordagens Baseadas em Colaboração: Escrita de User Stories (INVEST e 3Cs), Critérios de Aceitação (Given/When/Then ou por regras) e ATDD.`
  },
  {
    id: 'ctfl-401-management-tools',
    title: 'CTFL v4.0.1 - Gerenciamento, Riscos, Configuração e Ferramentas',
    category: 'syllabus',
    tags: ['capitulo 5', 'capitulo 6', 'riscos', 'estratégia', 'defeitos', 'automação'],
    content: `Capítulo 5 (v4.0.1): Planejamento e Estratégia de Teste, Critérios de Entrada e Saída (DoR/DoD), Técnicas de Estimativa (Baseada em Índices, Extrapolação, Wideband Delphi, Estimativa de Três Pontos), Pirâmide de Teste e Quadrantes de Teste.
    Seção 5.2 Gerenciamento de Riscos (riscos de projeto vs. produto e teste baseado em risco).
    Seção 5.3 Monitoramento, Controle e Conclusão (métricas e relatórios).
    Seção 5.4 Gerenciamento de Configuração e Seção 5.5 Gerenciamento de Defeitos.
    Capítulo 6 (v4.0.1): Categorias de ferramentas de teste e Benefícios/Riscos da Automação.`
  },
  {
    id: 'exam-structure',
    title: 'Estrutura do Exame CTFL v4.0.1',
    category: 'exam_pattern',
    tags: ['exame', 'regras', '4.0.1'],
    content: `O exame oficial ISTQB CTFL v4.0.1 consiste em 40 questões de múltipla escolha.
    Duração: 60 minutos (75 minutos para candidatos em língua não nativa).
    Pontuação mínima: 65% (26 de 40 questões).
    Distribuição por capítulos: Cap 1 (8), Cap 2 (6), Cap 3 (5), Cap 4 (11), Cap 5 (8), Cap 6 (2).`
  },
  {
    id: 'sample-q1',
    title: 'Questão Oficial - Independência de Teste (v4.0.1)',
    category: 'official_test',
    tags: ['questão', 'independência'],
    content: `Pergunta: Qual nível de independência de teste é geralmente o mais eficaz para encontrar defeitos complexos por viés cognitivo reduzido?
    A) Testes realizados pela própria pessoa que escreveu o código.
    B) Testes realizados por outra pessoa da mesma equipe de desenvolvimento.
    C) Testes realizados por uma equipe de teste independente ou organização externa.
    D) Testes realizados apenas por usuários finais em produção.
    Resposta Correta: C. Explicação: Maior independência reduz o viés de confirmação do autor, embora deva ser equilibrada para evitar isolamento (abordagem de equipe completa).`
  }
];
