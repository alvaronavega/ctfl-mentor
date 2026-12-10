export interface OfflineFaqEntry {
  id: string;
  title: string;
  chapter: number;
  keywords: string[];
  summary: string;
  example: string;
  examTip: string;
}

export const OFFLINE_FAQ_BANK: OfflineFaqEntry[] = [
  {
    id: 'faq-erro-defeito-falha',
    title: 'Diferença entre Erro, Defeito e Falha',
    chapter: 1,
    keywords: ['erro', 'mistake', 'defeito', 'bug', 'fault', 'falha', 'failure', 'diferenca', 'causa'],
    summary:
      'No CTFL v4.0.1, um **Erro** (engano humano) pode introduzir um **Defeito** (imperfeição ou bug em um produto de trabalho, como código ou requisito). Quando esse defeito é executado (ou impede uma função esperada), pode gerar uma **Falha** observável.',
    example:
      'Um desenvolvedor troca `>` por `<` na regra de frete grátis (**erro**). Essa linha errada no arquivo é o **defeito**. Quando um cliente compra acima do mínimo e ainda paga frete, ocorre a **falha**.',
    examTip:
      'Nem todo defeito vira falha imediatamente — ele pode permanecer latente até receber uma entrada específica.'
  },
  {
    id: 'faq-qa-vs-qc',
    title: 'Garantia de Qualidade (QA) vs. Controle de Qualidade (QC)',
    chapter: 1,
    keywords: ['qa', 'qc', 'garantia', 'controle', 'qualidade', 'processo', 'produto'],
    summary:
      '**Garantia de Qualidade (QA)** é preventiva e orientada a **processos**, garantindo que as práticas de trabalho sejam eficazes. **Controle de Qualidade (QC)** é orientado ao **produto** e inclui as atividades de teste para validar que os requisitos de qualidade foram atingidos.',
    example:
      'Definir checklists padrão e políticas de code review é QA; executar testes de sistema ou revisões sobre um requisito específico é QC.',
    examTip:
      'O teste de software é uma atividade de Controle de Qualidade (QC), não de QA — embora seus resultados alimentem melhorias no processo de QA.'
  },
  {
    id: 'faq-7-principios',
    title: 'Os 7 Princípios do Teste de Software',
    chapter: 1,
    keywords: ['principios', 'sete', 'pesticida', 'desgastam', 'exaustivo', 'ausencia', 'contexto', 'agrupamento', 'cluster'],
    summary:
      '1) O teste mostra presença de defeitos, não ausência; 2) Teste exaustivo é impossível; 3) Teste antecipado economiza tempo e dinheiro; 4) Defeitos se agrupam em poucos módulos; 5) Testes se desgastam (*Tests wear out*); 6) O teste depende do contexto; 7) Falácia da ausência de defeitos.',
    example:
      'Se uma suíte de regressão roda idêntica há 18 meses sem novos cenários, ela para de achar bugs nas funcionalidades novas (Princípio 5: testes se desgastam).',
    examTip:
      'Na v4.0.1, "Paradoxo do Pesticida" foi atualizado para "Os testes se desgastam" (*Tests wear out*).'
  },
  {
    id: 'faq-verificacao-validacao',
    title: 'Verificação vs. Validação',
    chapter: 1,
    keywords: ['verificacao', 'validacao', 'verificar', 'validar', 'work product', 'especificacao', 'necessidade'],
    summary:
      '**Verificação** confere se os produtos de trabalho atendem aos requisitos especificados ("construímos o sistema corretamente?"). **Validação** confere se o sistema atende às necessidades reais dos usuários e stakeholders no contexto de uso ("construímos o sistema certo?").',
    example:
      'Confirmar que o campo aceita até 11 dígitos conforme o documento é verificação; confirmar em teste beta que o cliente conclui o cadastro com facilidade é validação.',
    examTip:
      'Verificação olha para conformidade com a especificação; Validação olha para valor e uso real.'
  },
  {
    id: 'faq-depuracao-vs-teste',
    title: 'Teste vs. Depuração (Debugging)',
    chapter: 1,
    keywords: ['depuracao', 'debugging', 'debug', 'corrigir', 'confirmacao', 'reteste'],
    summary:
      'O **teste** encontra falhas (dinâmico) ou defeitos diretamente (estático). A **depuração** é uma atividade de desenvolvimento que encontra a causa raiz, analisa e corrige o defeito no código. Depois ocorre o **teste de confirmação**.',
    example:
      'QA reporta erro HTTP 500 ao aplicar cupom (teste); dev encontra NullPointerException no serviço e corrige (depuração); QA retesta o cupom (confirmação).',
    examTip:
      'Testadores não fazem depuração como atividade principal de teste; depuração pertence ao desenvolvimento.'
  },
  {
    id: 'faq-analise-vs-modelagem',
    title: 'Análise de Teste vs. Modelagem (Design) vs. Implementação',
    chapter: 1,
    keywords: ['analise', 'modelagem', 'design', 'implementacao', 'processo', 'atividades', 'condicoes', 'testware'],
    summary:
      '**Análise** define **O QUÊ testar** (condições de teste a partir da base de teste). **Modelagem (Design)** define **COMO testar** (casos de teste, cobertura e pré-condições). **Implementação** cria o **testware** executável (dados, scripts e suítes).',
    example:
      'Análise: "validar limites de idade". Modelagem: criar casos com idades 17, 18 e 65. Implementação: gravar massa no banco de teste e script Playwright.',
    examTip:
      'Análise = O quê (condições); Modelagem = Como (casos); Implementação = Montar suítes e dados.'
  },
  {
    id: 'faq-whole-team',
    title: 'Abordagem de Equipe Completa (Whole-Team) e Independência',
    chapter: 1,
    keywords: ['whole', 'equipe', 'completa', 'independencia', 'vies', 'colaboracao', 'papeis'],
    summary:
      'A **Abordagem de Equipe Completa** afirma que qualidade é responsabilidade coletiva e qualquer integrante com habilidade pode atuar em testes. Já a **Independência** reduz o viés cognitivo do autor, embora independência extrema possa causar isolamento.',
    example:
      'Em um squad ágil, devs escrevem testes de unidade e revisão cruzada enquanto o QA lidera riscos e exploratórios (equilibrando Whole-Team e independência moderada).',
    examTip:
      'Whole-Team NÃO significa eliminar especialistas de teste, mas sim compartilhar responsabilidade e colaborar desde cedo.'
  },
  {
    id: 'faq-shift-left-test-first',
    title: 'Shift-Left e Abordagens Test-First (TDD, ATDD, BDD)',
    chapter: 2,
    keywords: ['shift', 'left', 'tdd', 'atdd', 'bdd', 'test-first', 'antecipado', 'sdlc', 'devops', 'ci'],
    summary:
      '**Shift-Left** antecipa testes e revisões para as etapas iniciais do SDLC (requisitos, arquitetura e código inicial). **TDD, ATDD e BDD** são práticas *Test-First* em que testes são escritos antes do código de produção.',
    example:
      'Revisar critérios de aceitação Given/When/Then antes de codificar evita implementar regras erradas por dias.',
    examTip:
      'Shift-Left reduz drasticamente o custo de correção ao prevenir defeitos antes da codificação.'
  },
  {
    id: 'faq-niveis-teste',
    title: 'Os 5 Níveis de Teste e Integração de Sistemas vs. Componentes',
    chapter: 2,
    keywords: ['niveis', 'componente', 'unitario', 'integracao', 'sistema', 'aceitacao', 'uat', 'alfa', 'beta'],
    summary:
      'Os 5 níveis são: 1) Componente; 2) Integração de Componentes (interfaces internas); 3) Sistema (sistema completo); 4) Integração de Sistemas (interfaces com sistemas externos); 5) Aceitação (UAT, operacional, contratual, alfa/beta).',
    example:
      'Testar comunicação do checkout com o gateway externo de Pix é **Integração de Sistemas**; testar o serviço de carrinho chamando o serviço interno de estoque é **Integração de Componentes**.',
    examTip:
      'Preste atenção à diferença entre os dois níveis de integração — é um clássico do CTFL v4.0.1.'
  },
  {
    id: 'faq-confirmacao-vs-regressao',
    title: 'Teste de Confirmação vs. Teste de Regressão',
    chapter: 2,
    keywords: ['confirmacao', 'regressao', 'mudanca', 'reteste', 'efeito', 'colateral'],
    summary:
      '**Teste de Confirmação** reexecuta o cenário que falhou para provar que o defeito corrigido foi resolvido. **Teste de Regressão** verifica se alterações ou correções não introduziram defeitos novos em áreas inalteradas do sistema.',
    example:
      'Corrigiu-se o cálculo de ICMS no estado de SP: retestar SP é confirmação; testar RJ, MG e emissão de boleto para garantir que nada quebrou é regressão.',
    examTip:
      'Ambos fazem parte dos testes relacionados a mudanças e são grandes candidatos à automação.'
  },
  {
    id: 'faq-teste-manutencao',
    title: 'Teste de Manutenção e Análise de Impacto',
    chapter: 2,
    keywords: ['manutencao', 'migracao', 'aposentadoria', 'retirement', 'impacto', 'hotfix'],
    summary:
      'Ocorre em sistemas já em produção após **modificações** (hotfixes/melhorias), **migrações** (nuvem, banco, SO) ou **aposentadoria** (desativação e arquivamento de dados). A **análise de impacto** define quais áreas e testes precisam rodar.',
    example:
      'Ao aposentar um ERP legado, testa-se o arquivamento seguro e a restauração histórica de notas fiscais.',
    examTip:
      'Lembre dos 3 gatilhos: Modificação, Migração e Aposentadoria (Retirement).'
  },
  {
    id: 'faq-estatico-vs-dinamico',
    title: 'Teste Estático vs. Teste Dinâmico e Revisões',
    chapter: 3,
    keywords: ['estatico', 'dinamico', 'revisao', 'inspecao', 'walkthrough', 'tecnica', 'informal', 'moderador', 'escriba'],
    summary:
      'O **Teste Estático** avalia artefatos sem executar o código (revisões manuais e análise estática como linters/SAST), encontrando defeitos diretamente. Tipos de revisão: Informal, Walkthrough (liderado pelo autor), Revisão Técnica e Inspeção (mais formal, com moderador, escriba, métricas e checklists).',
    example:
      'O autor apresenta o documento de requisitos passo a passo para alinhar dúvidas da equipe = **Walkthrough**.',
    examTip:
      'Walkthrough = liderado pelo Autor; Inspeção = mais formal, conduzida por Moderador treinado.'
  },
  {
    id: 'faq-ep-bva',
    title: 'Particionamento de Equivalência (EP) e Valor Limite (BVA)',
    chapter: 4,
    keywords: ['particionamento', 'equivalencia', 'ep', 'limite', 'bva', 'fronteira', 'invalida', 'mascaramento', '2 valores', '3 valores'],
    summary:
      'O **EP** agrupa valores equivalentes; na v4.0.1, **partições inválidas devem ser testadas individualmente** para evitar mascaramento de defeitos. O **BVA** testa fronteiras ordenadas: **2 valores** (limite + vizinho adjacente) e **3 valores** (anterior + limite + posterior).',
    example:
      'Faixa válida 1..100 -> BVA 2 valores: {0, 1, 100, 101}. BVA 3 valores: {0, 1, 2, 99, 100, 101}.',
    examTip:
      'Se a questão falar em combinação de múltiplos campos inválidos no mesmo teste, lembre que partições inválidas devem ser testadas uma por vez.'
  },
  {
    id: 'faq-tabela-estado',
    title: 'Tabela de Decisão e Transição de Estados',
    chapter: 4,
    keywords: ['tabela', 'decisao', 'estado', 'transicao', '0-switch', 'guarda', 'caixa-preta'],
    summary:
      '**Tabela de Decisão** combina múltiplas condições booleanas ou de regra para verificar ações correspondentes. **Transição de Estados** testa sequências de estados, eventos, ações e transições válidas (cobertura 0-switch) ou inválidas.',
    example:
      'Bloqueio de conta após 3 tentativas de senha erradas = Transição de Estados; Desconto conforme tipo de cliente + cupom + frete = Tabela de Decisão.',
    examTip:
      'Coisas com "ciclo de vida / estados / tentativas" = Transição de Estados; "combinações de regras" = Tabela de Decisão.'
  },
  {
    id: 'faq-caixa-branca',
    title: 'Cobertura de Instruções vs. Cobertura de Ramos (Caixa-Branca)',
    chapter: 4,
    keywords: ['caixa-branca', 'branca', 'instrucoes', 'statement', 'ramos', 'branch', 'subsunção', 'codigo'],
    summary:
      '**Cobertura de Instruções** mede quantas linhas executáveis rodaram; **Cobertura de Ramos** mede quantos desvios verdadeiro/falso de controle rodaram. **100% de Ramos garante 100% de Instruções**, mas o inverso é falso.',
    example:
      'Em `if (x > 0) y = 1;`, testar apenas `x = 5` dá 100% de instruções e 50% de ramos (falta o caminho falso `x = 0`).',
    examTip:
      'Nem 100% de cobertura de ramos detecta requisitos omitidos no código!'
  },
  {
    id: 'faq-experiencia',
    title: 'Técnicas Baseadas na Experiência (Exploratório, Error Guessing, Checklist)',
    chapter: 4,
    keywords: ['experiencia', 'exploratorio', 'charter', 'suposicao', 'guessing', 'checklist'],
    summary:
      '**Teste Exploratório** projeta, executa e aprende ao mesmo tempo usando *test charters* em sessões cronometradas. **Suposição de Erro** ataca bugs históricos prováveis. **Checklist** guia verificações com base em conhecimento acumulado.',
    example:
      'Sistema chegou sem requisitos detalhados e precisa de avaliação rápida em 1 hora = Teste Exploratório com Charter focado.',
    examTip:
      'Checklists devem ser atualizados continuamente para não perder eficácia (Tests wear out).'
  },
  {
    id: 'faq-colaboracao-45',
    title: 'Seção 4.5: User Stories (INVEST, 3Cs), Critérios de Aceitação e ATDD',
    chapter: 4,
    keywords: ['invest', '3cs', 'user story', 'historia', 'criterio', 'aceitacao', 'given', 'when', 'then', 'atdd', '4.5'],
    summary:
      'User Stories seguem **3Cs** (*Card, Conversation, Confirmation*) e **INVEST** (*Independent, Negotiable, Valuable, Estimable, Small, Testable*). Critérios de aceitação usam **Given/When/Then** ou listas de regras. No **ATDD**, os testes de aceitação são escritos antes da implementação.',
    example:
      'DADO que o carrinho tem R$ 150, QUANDO aplicar cupom de 10%, ENTÃO o total passa a ser R$ 135.',
    examTip:
      'Se a história não tem como ser testada objetivamente, ela viola o T de INVEST e o C de Confirmation.'
  },
  {
    id: 'faq-planejamento-estimativa',
    title: 'Pirâmide, Quadrantes e Estimativa de Três Pontos / Wideband Delphi',
    chapter: 5,
    keywords: ['piramide', 'quadrantes', 'estimativa', 'pert', 'tres pontos', 'delphi', 'extrapolacao', 'indices', 'entrada', 'saida', 'dor', 'dod'],
    summary:
      '**Critérios de Entrada** habilitam iniciar testes; **Critérios de Saída** liberam conclusão. **Pirâmide** prioriza muitos testes unitários rápidos na base e poucos de UI no topo. Estimativas: Índices, Extrapolação, Wideband Delphi (consenso anônimo) e Três Pontos: `E = (a + 4m + b) / 6`.',
    example:
      'Com otimista=2, provável=5 e pessimista=14 -> `(2 + 20 + 14)/6 = 6` dias.',
    examTip:
      'Memorize a fórmula `(a + 4m + b) / 6` e os 4 métodos de estimativa do Cap. 5.'
  },
  {
    id: 'faq-riscos',
    title: 'Risco de Produto vs. Risco de Projeto e Teste Baseado em Risco',
    chapter: 5,
    keywords: ['risco', 'riscos', 'produto', 'projeto', 'probabilidade', 'impacto', 'mitigacao'],
    summary:
      'Risco = **probabilidade × impacto**. **Risco de Produto** ameaça a qualidade do software (bug de cálculo, segurança, lentidão). **Risco de Projeto** ameaça prazos, orçamento, pessoas ou infraestrutura. O Teste Baseado em Risco prioriza profundidade e ordem pelos maiores riscos de produto.',
    example:
      'Atraso de hardware é risco de projeto; falha no cálculo de imposto do checkout é risco de produto.',
    examTip:
      'Risco de Produto -> qualidade do software; Risco de Projeto -> gestão, equipe, prazo e ambiente.'
  },
  {
    id: 'faq-defeitos-config',
    title: 'Gerenciamento de Defeitos (Severidade vs. Prioridade) e Configuração',
    chapter: 5,
    keywords: ['defeito', 'relatorio', 'severidade', 'prioridade', 'configuracao', 'versao', 'build', 'reproduzir'],
    summary:
      'Um bom relatório de defeito traz título claro, passos para reproduzir, esperado vs. real, versão/ambiente e evidências. **Severidade** mede impacto técnico/negócio; **Prioridade** mede urgência de correção. **Gerenciamento de Configuração** mantém testware, dados e builds versionados em sincronia.',
    example:
      'Erro de digitação na marca na página principal tem baixa severidade técnica, mas altíssima prioridade antes de um evento.',
    examTip:
      'Defeito só fecha após **Teste de Confirmação** comprovar a correção na build certa.'
  },
  {
    id: 'faq-ferramentas-automacao',
    title: 'Ferramentas de Teste, Benefícios e Riscos da Automação',
    chapter: 6,
    keywords: ['ferramenta', 'automacao', 'beneficio', 'risco', 'manutencao', 'roi', 'script', 'sast'],
    summary:
      'Ferramentas apoiam gestão/ALM, análise estática, modelagem, execução/cobertura e carga/segurança. A **automação** traz velocidade e repetibilidade na regressão, mas tem **riscos**: expectativas irreais de ROI e **subestimar o esforço contínuo de manutenção** dos scripts.',
    example:
      'Automatizar UI em telas que mudam todo dia gera alto custo de manutenção; testes de API costumam ter ROI melhor na Pirâmide.',
    examTip:
      'Risco número 1 cobrado no Cap. 6: subestimar o custo contínuo de manutenção e ter expectativas irreais.'
  }
];
