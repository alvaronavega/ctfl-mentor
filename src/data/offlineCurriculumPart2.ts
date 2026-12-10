import type { CuratedLesson } from './offlineCurriculumPart1';

export const OFFLINE_CURRICULUM_PART_2: Record<string, CuratedLesson> = {
  "4.1 Visão Geral das Técnicas de Teste": {
    title: "4.1 Visão Geral das Técnicas de Teste",
    chapter: 4,
    sections: [
      {
        subtitle: "Classificação das Técnicas no CTFL v4.0.1",
        content:
          "As **técnicas de teste** ajudam o testador a selecionar um subconjunto representativo e eficaz de condições e casos de teste:\n\n1. **Técnicas de Caixa-Preta (Comportamentais)**: baseadas na análise da documentação externa (requisitos, user stories, especificações), sem olhar a estrutura interna.\n2. **Técnicas de Caixa-Branca (Estruturais)**: baseadas na arquitetura, fluxos de controle ou código-fonte interno.\n3. **Técnicas Baseadas na Experiência**: apoiam-se no conhecimento, intuição e vivência prévia de testadores, desenvolvedores e usuários.",
        keyConcepts: ["Caixa-Preta", "Caixa-Branca", "Baseada na Experiência", "Base de Teste"],
        tutorExplanation:
          "O Capítulo 4 é o mais pesado da prova do CTFL, com onze questões! Antes de decorar fórmulas, entenda os três grupos: Caixa-Preta olha só o que entra e o que sai conforme a regra de negócio, sem abrir o capô. Caixa-Branca abre o código para medir quais linhas e desvios foram percorridos. Já a Baseada na Experiência usa o faro do QA experiente para achar falhas inesperadas."
      },
      {
        subtitle: "Critérios de Cobertura e Escolha da Técnica",
        content:
          "Não existe uma técnica única perfeita; em geral combinamos categorias:\n- **Caixa-Preta** garante que as regras de negócio funcionam conforme especificado.\n- **Caixa-Branca** revela código não exercitado (e lacunas nos testes de caixa-preta) medindo cobertura de instruções e ramos.\n- **Experiência** captura cenários incomuns que passaram despercebidos na especificação formal.\n\nA escolha depende do risco, complexidade, nível de teste, tipo de sistema e tempo disponível.",
        keyConcepts: ["Cobertura", "Combinação de Técnicas", "Risco e Contexto"],
        tutorExplanation:
          "Na prova, quando perguntarem qual técnica usar, observe o que está disponível como base de teste. Se a questão mencionar especificação de faixas numéricas ou regras de negócio, vá para Caixa-Preta. Se mostrar código com `if` e `else`, é Caixa-Branca. Se não houver documentação formal e o prazo for curto, aponte para técnicas baseadas na experiência."
      }
    ],
    examples: [
      {
        title: "Estratégia Combinada em API de Crédito",
        description:
          "Usar Tabela de Decisão (Caixa-Preta) para validar regras de aprovação, Cobertura de Ramos (Caixa-Branca) nos cálculos financeiros e Teste Exploratório (Experiência) para entradas malformadas."
      }
    ],
    quiz: [
      {
        question: "Qual categoria de técnicas de teste baseia-se exclusivamente na estrutura interna ou código-fonte do componente?",
        options: [
          "Técnicas de Caixa-Preta",
          "Técnicas de Caixa-Branca",
          "Técnicas Baseadas na Experiência",
          "Abordagens Baseadas em Colaboração"
        ],
        correctIndex: 1,
        explanation:
          "Técnicas de Caixa-Branca (estruturais) derivam testes a partir do código, fluxo de controle ou arquitetura interna."
      },
      {
        question: "Qual é a principal base de entrada para derivar testes usando técnicas de Caixa-Preta?",
        options: [
          "O código-fonte compilado em assembly.",
          "Especificações funcionais, requisitos, user stories e modelos de comportamento externo.",
          "Apenas a intuição do testador sem documentos.",
          "Logs antigos de banco de dados."
        ],
        correctIndex: 1,
        explanation:
          "Caixa-Preta avalia o comportamento externo especificado na base de teste sem examinar a implementação interna."
      },
      {
        question: "Por que equipes maduras combinam Caixa-Preta, Caixa-Branca e Experiência?",
        options: [
          "Porque o ISTQB proíbe usar apenas uma técnica em qualquer projeto.",
          "Porque cada categoria cobre lacunas que as outras podem deixar passar, elevando a eficácia.",
          "Para eliminar a necessidade de ambiente de teste.",
          "Porque substitui o gerenciamento de riscos."
        ],
        correctIndex: 1,
        explanation:
          "Combinar técnicas aumenta a cobertura de regras de negócio, estrutura de código e casos atípicos."
      }
    ],
    flashcards: [
      {
        front: "Quais são as 3 categorias clássicas de técnicas de teste no CTFL?",
        back: "Caixa-Preta (comportamental), Caixa-Branca (estrutural) e Baseadas na Experiência."
      },
      {
        front: "O que diferencia Caixa-Preta de Caixa-Branca?",
        back: "Caixa-Preta deriva testes de especificações externas; Caixa-Branca deriva testes da estrutura interna/código."
      }
    ]
  },

  "4.2 Técnicas de Caixa-Preta": {
    title: "4.2 Técnicas de Caixa-Preta",
    chapter: 4,
    sections: [
      {
        subtitle: "Particionamento de Equivalência (EP) e Análise de Valor Limite (BVA)",
        content:
          "**Particionamento de Equivalência (EP)** divide entradas ou saídas em partições que devem ser tratadas da mesma forma. Basta testar um valor por partição válida.\n**Regra chave da v4.0.1**: **partições inválidas devem ser testadas individualmente** (uma entrada inválida por vez) para evitar mascaramento de defeitos!\n\n**Análise de Valor Limite (BVA)** foca nas fronteiras das partições ordenadas:\n- **BVA de 2 valores**: testa o valor no limite e o vizinho mais próximo fora/dentro (ex.: para `1..10`, testa `0, 1, 10, 11`).\n- **BVA de 3 valores**: testa limite, anterior e posterior (`0, 1, 2` e `9, 10, 11`) — exige cobertura mais rigorosa.",
        keyConcepts: ["EP (Partições Inválidas Individuais)", "BVA 2 Valores", "BVA 3 Valores", "Mascaramento"],
        tutorExplanation:
          "Atenção redobrada aqui porque EP e BVA quase sempre vêm como cálculo K3 na prova! Primeiro, no Particionamento de Equivalência, a versão 4.0.1 deixou explícito que entradas inválidas devem ser testadas uma de cada vez: se você manda idade negativa e e-mail inválido juntos, o erro na idade pode impedir o sistema de validar o e-mail. Segundo, no Valor Limite de dois valores, teste cada fronteira e seu vizinho imediato; no de três valores, inclua um passo antes e um depois de cada limite."
      },
      {
        subtitle: "Tabela de Decisão e Teste de Transição de Estados",
        content:
          "- **Tabela de Decisão**: ideal quando existem múltiplas **condições combinadas** que determinam diferentes **ações** de negócio. Cada coluna representa uma regra única de combinação.\n- **Teste de Transição de Estados**: modela o sistema através de **estados**, **transições**, **eventos** e **ações/condições de guarda**.\n  - Cobertura de **todos os estados** (menor exigência);\n  - Cobertura de **transições válidas** (0-switch, mais comum);\n  - Cobertura de **todas as transições** (incluindo inválidas/negativas).",
        keyConcepts: ["Tabela de Decisão", "Transição de Estados", "0-Switch", "Transições Inválidas"],
        tutorExplanation:
          "Quando usar cada uma? Se o enunciado falar em combinações de regras como 'cliente VIP + pagamento à vista + cupom válido gera desconto X', é Tabela de Decisão na certa! Já se o problema descrever ciclos de vida com estados que mudam conforme ações — como pedido criado, pago, enviado ou cancelado, ou bloqueio de cartão após três senhas erradas — escolha Teste de Transição de Estados."
      }
    ],
    examples: [
      {
        title: "Desconto por Faixa Etária (BVA 2 vs. 3 Valores)",
        description:
          "Regra: gratuito para idade de 0 a 12 anos. Em BVA de 2 valores testamos {-1, 0, 12, 13}. Em BVA de 3 valores testamos {-1, 0, 1, 11, 12, 13}."
      }
    ],
    quiz: [
      {
        question: "De acordo com o CTFL v4.0.1, como devem ser testadas as partições inválidas no Particionamento de Equivalência?",
        options: [
          "Combinando todas as entradas inválidas no mesmo caso de teste.",
          "Individualmente (uma partição inválida por caso de teste) para evitar mascaramento de defeitos.",
          "Apenas no teste de aceitação.",
          "Ignorando-as se todas as partições válidas passarem."
        ],
        correctIndex: 1,
        explanation:
          "Testar partições inválidas isoladamente evita que uma validação falhe antes e mascare outro defeito."
      },
      {
        question: "Para uma regra de nota válida entre 10 e 50 (inteiros), quais valores correspondem exatamente ao BVA de 2 valores nas fronteiras?",
        options: [
          "10 e 50 apenas",
          "9, 10, 50, 51",
          "9, 10, 11, 49, 50, 51",
          "0, 25, 100"
        ],
        correctIndex: 1,
        explanation:
          "No BVA de 2 valores cada limite inclui a si mesmo e o valor adjacente fora da partição: 9, 10 e 50, 51."
      },
      {
        question: "Qual técnica de Caixa-Preta é mais indicada para testar combinações complexas de regras condicionais que acionam diferentes ações?",
        options: [
          "Cobertura de instruções",
          "Tabela de Decisão",
          "Suposição de Erro",
          "Análise estática"
        ],
        correctIndex: 1,
        explanation:
          "Tabelas de Decisão estruturam sistematicamente combinações de condições lógicas e suas ações resultantes."
      }
    ],
    flashcards: [
      {
        front: "Qual a diferença entre BVA de 2 valores e BVA de 3 valores?",
        back: "2 valores testa limite e vizinho externo/adjacente (2 pontos por fronteira); 3 valores testa anterior, limite e posterior (3 pontos)."
      },
      {
        front: "Por que partições inválidas não devem ser misturadas em um mesmo teste?",
        back: "Para evitar o mascaramento de defeitos, onde o primeiro erro aborta a validação das demais entradas."
      }
    ]
  },

  "4.3 Técnicas de Caixa-Branca": {
    title: "4.3 Técnicas de Caixa-Branca",
    chapter: 4,
    sections: [
      {
        subtitle: "Cobertura de Instruções (Statement) vs. Cobertura de Ramos (Branch)",
        content:
          "No **CTFL v4.0.1**, as duas principais técnicas estruturais medem o quanto do código foi exercitado:\n\n- **Cobertura de Instruções (Statement Coverage)**: percentual de instruções executáveis percorridas pelos testes.\n- **Cobertura de Ramos (Branch Coverage)**: percentual de ramos/arestas do grafo de fluxo de controle exercitados (tanto o ramo `true` quanto o ramo `false` de cada decisão `if/else`, além de desvios incondicionais).\n\n**Relação de subsunção**: alcançar **100% de cobertura de ramos garante automaticamente 100% de cobertura de instruções**, mas o inverso **NÃO** é verdadeiro!",
        keyConcepts: ["Cobertura de Instruções", "Cobertura de Ramos", "Subsunção", "Fluxo de Controle"],
        tutorExplanation:
          "Aqui tem uma questão clássica que cai em quase toda prova! Imagine um `if` simples sem `else`: se a condição for verdadeira, você executa as instruções dentro do `if` e atinge cem por cento de cobertura de instruções com apenas um teste. Mas e quando a condição for falsa? Esse caminho vazio também é um ramo! Por isso, cem por cento de cobertura de ramos exige testar verdadeiro e falso, sempre cobrindo também cem por cento das instruções."
      },
      {
        subtitle: "Valor Prático e Limitações da Caixa-Branca",
        content:
          "Benefícios da Caixa-Branca:\n- Permite medir objetivamente a completude dos testes usando ferramentas automatizadas;\n- Ajuda a identificar código morto ou condições não testadas.\n\n**Limitação crítica**: mesmo **100% de cobertura de ramos não garante ausência de defeitos**. A caixa-branca não detecta requisitos **omitidos** (que nem foram programados no código) e nem sempre encontra todas as combinações de dados.",
        keyConcepts: ["Requisitos Omitidos", "Medição Objetiva", "Limitações Estruturais"],
        tutorExplanation:
          "Não caia na armadilha de achar que cem por cento de cobertura de código significa sistema sem bugs. Se o analista esqueceu de implementar o desconto para idosos, não existe nenhum `if` para isso no código — logo, sua cobertura estrutural dá cem por cento mesmo com uma regra inteira faltando! Por isso Caixa-Branca complementa Caixa-Preta, nunca substitui."
      }
    ],
    examples: [
      {
        title: "IF sem ELSE em Cálculo de Frete",
        description:
          "No trecho `if (total > 200) frete = 0; return frete;`, 1 teste com total=250 dá 100% de Instruções, mas apenas 50% de Ramos; para 100% de Ramos é preciso outro teste com total=100."
      }
    ],
    quiz: [
      {
        question: "Qual relação entre Cobertura de Instruções e Cobertura de Ramos está CORRETA no CTFL v4.0.1?",
        options: [
          "100% de cobertura de instruções garante 100% de cobertura de ramos.",
          "100% de cobertura de ramos garante 100% de cobertura de instruções, mas o inverso não é verdadeiro.",
          "São métricas independentes sem relação.",
          "Cobertura de ramos aplica-se apenas a testes manuais de UI."
        ],
        correctIndex: 1,
        explanation:
          "A cobertura de ramos subsume a cobertura de instruções: passar por todos os ramos executa todas as instruções alcançáveis."
      },
      {
        question: "O que uma cobertura de 100% de ramos NÃO consegue detectar por si só?",
        options: [
          "Linhas de código executadas durante o teste.",
          "Requisitos especificados que foram omitidos na implementação do código.",
          "Desvios verdadeiros e falsos de uma condição `if`.",
          "Loops executados no componente."
        ],
        correctIndex: 1,
        explanation:
          "Testes estruturais avaliam o código existente; funcionalidades esquecidas não aparecem no fluxo de controle."
      },
      {
        question: "Quantos casos de teste são necessários no mínimo para atingir 100% de cobertura de instruções vs. ramos no código `if (a > 0) { x = 1; }`?",
        options: [
          "2 para instruções e 2 para ramos.",
          "1 para instruções (com a > 0) e 2 para ramos (a > 0 e a <= 0).",
          "1 para ambos.",
          "3 para instruções e 1 para ramos."
        ],
        correctIndex: 1,
        explanation:
          "Com a > 0 todas as linhas executam (100% instruções), mas o ramo falso (a <= 0) exige um segundo teste para 100% de ramos."
      }
    ],
    flashcards: [
      {
        front: "100% de Branch Coverage garante 100% de Statement Coverage?",
        back: "Sim! Cobertura de Ramos subsume Cobertura de Instruções (mas o contrário não é verdade)."
      },
      {
        front: "Qual a maior limitação das técnicas de Caixa-Branca?",
        back: "Não detectam requisitos omitidos no código, pois testam apenas a estrutura implementada."
      }
    ]
  },

  "4.4 Técnicas Baseadas na Experiência": {
    title: "4.4 Técnicas Baseadas na Experiência",
    chapter: 4,
    sections: [
      {
        subtitle: "Suposição de Erro, Teste Exploratório e Baseado em Checklist",
        content:
          "Quando a documentação é incompleta ou queremos complementar testes formais, usamos técnicas baseadas na experiência:\n\n1. **Suposição de Erro (Error Guessing)**: antecipa erros comuns de desenvolvedores e falhas históricas (divisão por zero, campos vazios, acentos, datas inválidas).\n2. **Teste Exploratório**: o testador **projeta, executa e aprende simultaneamente**, guiado por **cartas de teste (test charters)** em sessões cronometradas (*session-based testing*).\n3. **Teste Baseado em Checklist**: utiliza uma lista curada de condições/perguntas de qualidade acumulada ao longo de projetos passados.",
        keyConcepts: ["Suposição de Erro", "Teste Exploratório", "Test Charter", "Checklist"],
        tutorExplanation:
          "Muita gente confunde Teste Exploratório com sair clicando aleatoriamente sem rumo. No CTFL, Teste Exploratório é estruturado! Você cria uma carta de teste com objetivo claro, define uma sessão de trinta ou sessenta minutos e vai criando e executando cenários em tempo real conforme descobre como o sistema reage. Já a Suposição de Erro usa seu histórico de bugs clássicos, como testar data 29 de fevereiro ou emojis no campo nome."
      },
      {
        subtitle: "Quando Aplicar Técnicas Baseadas na Experiência",
        content:
          "Essas técnicas brilham especialmente quando:\n- Há **pouca ou nenhuma especificação formal**;\n- Existe **pressão de tempo** para feedback rápido;\n- A equipe deseja investigar fluxos complexos e falhas de usabilidade além dos roteiros previstos.\n\nLembrete importante: o **checklist deve ser mantido e atualizado** regularmente para evitar que os testes se desgastem (Princípio 5).",
        keyConcepts: ["Pouca Especificação", "Pressão de Tempo", "Manutenção de Checklist"],
        tutorExplanation:
          "Na prova, se o cenário falar que um sistema legado chegou sem documentação e precisa de avaliação rápida por alguém experiente no domínio, Teste Exploratório e Suposição de Erro são as respostas ideais. E sobre o Checklist: ele funciona muito bem para garantir consistência sem engessar o teste, desde que o time atualize os itens periodicamente."
      }
    ],
    examples: [
      {
        title: "Sessão Exploratória com Test Charter",
        description:
          "Charter: 'Explorar o fluxo de pagamento Pix sob perda de rede e duplo clique no botão confirmar durante 45 minutos para descobrir falhas de idempotência.'"
      }
    ],
    quiz: [
      {
        question: "Qual técnica combina projeto, execução e aprendizado simultâneos, geralmente organizados em sessões com cartas de teste (test charters)?",
        options: [
          "Tabela de Decisão",
          "Teste Exploratório",
          "Cobertura de Instruções",
          "Inspeção Formal"
        ],
        correctIndex: 1,
        explanation:
          "O Teste Exploratório projeta e executa testes simultaneamente durante sessões estruturadas por test charters."
      },
      {
        question: "Em que consiste a técnica de Suposição de Erro (Error Guessing)?",
        options: [
          "Sortear dados aleatórios sem critério.",
          "Antecipar possíveis erros de desenvolvedores e falhas frequentes com base em experiência prévia.",
          "Medir porcentagem de ramos no código.",
          "Escrever user stories no formato INVEST."
        ],
        correctIndex: 1,
        explanation:
          "Error Guessing aproveita conhecimento sobre falhas comuns (nulos, limites, datas especiais) para atacar áreas propensas a defeitos."
      },
      {
        question: "Qual é uma boa prática essencial ao usar Testes Baseados em Checklist?",
        options: [
          "Nunca alterar o checklist após criado.",
          "Revisar e atualizar o checklist periodicamente com base em novos aprendizados e defeitos.",
          "Usar checklists somente em código C++.",
          "Escrever passos detalhados campo a campo em cada item."
        ],
        correctIndex: 1,
        explanation:
          "Atualizar o checklist evita desgaste dos testes e incorpora novas lições aprendidas."
      }
    ],
    flashcards: [
      {
        front: "O que é um Test Charter no Teste Exploratório?",
        back: "Um objetivo focado que guia o escopo de uma sessão cronometrada de teste exploratório."
      },
      {
        front: "Quando as técnicas baseadas na experiência são mais úteis?",
        back: "Quando faltam especificações formais, há pressão de tempo ou deseja-se complementar técnicas sistemáticas."
      }
    ]
  },

  "4.5 Abordagens Baseadas em Colaboração": {
    title: "4.5 Abordagens Baseadas em Colaboração",
    chapter: 4,
    sections: [
      {
        subtitle: "Escrita Colaborativa de User Stories (3Cs e INVEST)",
        content:
          "Novidade de grande destaque no **CTFL v4.0.1**, a Seção 4.5 trata de colaboração desde a concepção dos requisitos para **prevenir defeitos**.\n\nUma **User Story** bem estruturada considera dois pilares:\n- **3Cs**: **Card** (o cartão escrito), **Conversation** (diálogo entre negócio, dev e QA) e **Confirmation** (critérios de aceitação verificáveis).\n- **INVEST**: **I**ndependente, **N**egociável, **V**aliosa, **E**stimável, **P**equena (*Small*) e **T**estável.\n\nSe uma história não é testável, faltam critérios objetivos para validar sua entrega.",
        keyConcepts: ["3Cs (Card, Conversation, Confirmation)", "INVEST", "História Testável"],
        tutorExplanation:
          "A Seção 4.5 entrou como capítulo próprio na versão 4.0.1, então vale memorizar os dois acrósticos: 3Cs e INVEST! Nos 3Cs, o cartão é só o lembrete; o verdadeiro valor nasce na Conversa entre negócio, dev e QA, fechando com a Confirmação, que são os critérios de aceitação. E no INVEST, se uma user story diz apenas 'melhorar o sistema', ela viola o V de Valiosa e o T de Testável."
      },
      {
        subtitle: "Critérios de Aceitação e ATDD",
        content:
          "**Critérios de Aceitação** definem o escopo exato da história e como confirmar que ela funciona. Podem ser escritos por:\n- **Formato orientado a cenários**: `Dado (Given) / Quando (When) / Então (Then)`;\n- **Formato orientado a regras**: lista objetiva ou tabela de regras de negócio.\n\nNo **ATDD (Acceptance Test-Driven Development)**, toda a equipe cria os testes de aceitação **antes da implementação**, transformando esses critérios em referência viva de desenvolvimento.",
        keyConcepts: ["Given / When / Then", "Critérios por Regras", "ATDD"],
        tutorExplanation:
          "O famoso Dado, Quando, Então ajuda todo mundo a falar a mesma língua: Dado que o cliente tem saldo, Quando confirmar a transferência, Então o saldo diminui e aparece o comprovante. No ATDD, essa especificação vira o contrato de teste antes mesmo do desenvolvedor abrir o editor de código, reduzindo retrabalho por mal-entendidos."
      }
    ],
    examples: [
      {
        title: "Critério Given/When/Then para Bloqueio de Senha",
        description:
          "DADO que o usuário errou a senha 2 vezes, QUANDO informar a senha incorreta na 3ª tentativa, ENTÃO a conta é bloqueada por 15 minutos."
      }
    ],
    quiz: [
      {
        question: "Nos '3Cs' de uma User Story segundo o CTFL v4.0.1, o que representa 'Confirmation'?",
        options: [
          "A aprovação financeira do contrato.",
          "Os critérios de aceitação que permitem verificar objetivamente se a história foi atendida.",
          "O envio de e-mail após o deploy.",
          "A estimativa em horas de banco de dados."
        ],
        correctIndex: 1,
        explanation:
          "Confirmation corresponde aos critérios de aceitação usados para validar o comportamento esperado da história."
      },
      {
        question: "Qual letra do acrônimo INVEST garante que a User Story possui critérios verificáveis por testes?",
        options: [
          "I (Independent)",
          "N (Negotiable)",
          "T (Testable)",
          "V (Valuable)"
        ],
        correctIndex: 2,
        explanation:
          "T significa Testable (Testável): deve ser possível definir testes objetivos para confirmar a entrega."
      },
      {
        question: "Qual formato é típico de Critérios de Aceitação orientados a cenários no ATDD/BDD?",
        options: [
          "SELECT / FROM / WHERE",
          "Given / When / Then (Dado / Quando / Então)",
          "Plan / Do / Check",
          "Input / Process / Loop"
        ],
        correctIndex: 1,
        explanation:
          "O formato Given/When/Then descreve contexto inicial, ação disparadora e resultado esperado de forma clara."
      }
    ],
    flashcards: [
      {
        front: "O que significa a sigla INVEST para User Stories?",
        back: "Independent, Negotiable, Valuable, Estimable, Small, Testable."
      },
      {
        front: "O que são os 3Cs de uma User Story?",
        back: "Card (cartão), Conversation (conversa entre equipe) e Confirmation (critérios de aceitação)."
      }
    ]
  },

  "5.1 Planejamento e Estimativa de Teste": {
    title: "5.1 Planejamento e Estimativa de Teste",
    chapter: 5,
    sections: [
      {
        subtitle: "Plano de Teste, Critérios de Entrada/Saída, Pirâmide e Quadrantes",
        content:
          "O **Plano de Teste** documenta objetivos, escopo, abordagem, recursos e cronograma. Dois conceitos fundamentais:\n- **Critérios de Entrada (DoR)**: pré-condições para iniciar o teste (ambiente pronto, build estável).\n- **Critérios de Saída (DoD)**: condições para concluir/liberar (cobertura atingida, sem defeitos críticos).\n\nFerramentas visuais do CTFL v4.0.1:\n- **Pirâmide de Teste**: base ampla de testes unitários rápidos, camada intermediária de integração/API e topo enxuto de UI ponta a ponta.\n- **Quadrantes de Teste (Q1–Q4)**: classificam tipos de teste cruzando *Apoio à Equipe vs. Crítica ao Produto* e *Tecnologia vs. Negócio*.",
        keyConcepts: ["Critérios Entrada/Saída", "Pirâmide de Teste", "Quadrantes de Teste"],
        tutorExplanation:
          "Lembre bem da Pirâmide e dos Quadrantes! Na Pirâmide, testes de unidade ficam na base porque são rápidos, baratos e numerosos; já os testes ponta a ponta pela interface gráfica ficam no topo, em menor quantidade, porque são mais lentos e frágeis. Nos Quadrantes, Q1 e Q2 ajudam a equipe a construir certo com tecnologia e negócio; Q3 e Q4 criticam o produto com usabilidade exploratória e performance."
      },
      {
        subtitle: "As 4 Técnicas de Estimativa de Esforço de Teste",
        content:
          "O CTFL v4.0.1 apresenta quatro técnicas para estimar esforço de teste:\n1. **Estimativa Baseada em Índices (Ratios)**: usa proporções históricas (ex.: 1 hora de teste para cada 3 horas de dev).\n2. **Extrapolação**: mede o esforço real nas primeiras iterações e projeta o restante.\n3. **Wideband Delphi**: consenso anônimo iterativo entre especialistas para evitar viés de autoridade.\n4. **Estimativa de Três Pontos (PERT)**: combina estimativas otimista (*a*), mais provável (*m*) e pessimista (*b*) usando `E = (a + 4m + b) / 6`.",
        keyConcepts: ["Índices", "Extrapolação", "Wideband Delphi", "Três Pontos (a+4m+b)/6"],
        tutorExplanation:
          "Anote a fórmula de Três Pontos porque costuma cair conta simples na prova! Some a estimativa otimista, quatro vezes a mais provável e a pessimista, depois divida por seis. Por exemplo, se os prazos forem dois, cinco e quatorze dias, quatro vezes cinco dá vinte, mais dois e quatorze dá trinta e seis; dividido por seis resulta exatamente em seis dias!"
      }
    ],
    examples: [
      {
        title: "Cálculo PERT de Três Pontos",
        description:
          "Otimista = 4h, Mais Provável = 10h, Pessimista = 22h -> Estimativa = (4 + 4×10 + 22) / 6 = 66 / 6 = 11 horas."
      }
    ],
    quiz: [
      {
        question: "Usando a técnica de Estimativa de Três Pontos (a=2, m=5, b=14), qual é a estimativa esperada?",
        options: ["5 dias", "6 dias", "7 dias", "10 dias"],
        correctIndex: 1,
        explanation: "E = (2 + 4×5 + 14) / 6 = (2 + 20 + 14) / 6 = 36 / 6 = 6 dias."
      },
      {
        question: "Qual modelo visual recomenda muitos testes automatizados rápidos na base (unidade) e poucos testes de UI no topo?",
        options: [
          "Matriz RACI",
          "Pirâmide de Teste",
          "Grafo de Transição",
          "Modelo Cascata"
        ],
        correctIndex: 1,
        explanation:
          "A Pirâmide de Teste ilustra granularidade e velocidade: base larga de testes unitários, camada média de integração e topo enxuto de UI."
      },
      {
        question: "O que são Critérios de Entrada em um Plano de Teste?",
        options: [
          "Condições mínimas necessárias antes de iniciar uma atividade de teste.",
          "Métricas finais de conclusão de projeto.",
          "Lista de defeitos adiados para a próxima versão.",
          "Assinatura do contrato de venda."
        ],
        correctIndex: 0,
        explanation:
          "Critérios de entrada definem pré-condições (ex.: código compilado, ambiente disponível e dados prontos) para começar a testar."
      }
    ],
    flashcards: [
      {
        front: "Qual a fórmula da Estimativa de Três Pontos?",
        back: "E = (a + 4m + b) / 6, onde a = otimista, m = mais provável e b = pessimista."
      },
      {
        front: "O que representam os 4 Quadrantes de Teste?",
        back: "Organizam tipos de teste segundo foco em Tecnologia vs. Negócio e Apoio à Equipe vs. Crítica ao Produto."
      }
    ]
  },

  "5.2 Gerenciamento de Riscos": {
    title: "5.2 Gerenciamento de Riscos",
    chapter: 5,
    sections: [
      {
        subtitle: "Risco de Produto vs. Risco de Projeto",
        content:
          "**Risco** é a possibilidade de um evento futuro negativo ocorrer, avaliado por **probabilidade** e **impacto**.\n\nO CTFL v4.0.1 distingue duas categorias:\n- **Risco de Projeto**: ameaça a capacidade do projeto cumprir objetivos (atraso de entregas, falta de pessoal qualificado, ambiente indisponível, corte de orçamento).\n- **Risco de Produto**: ameaça a qualidade do objeto de teste (cálculo financeiro errado, falha de segurança, lentidão sob carga, interface inacessível).",
        keyConcepts: ["Probabilidade × Impacto", "Risco de Projeto", "Risco de Produto"],
        tutorExplanation:
          "Essa distinção cai direto na prova: se o problema envolve pessoas, prazo, orçamento ou servidor de testes atrasado, é Risco de Projeto. Se o problema envolve o sistema funcionando errado para o usuário — como cálculo de imposto errado ou vazamento de dados — é Risco de Produto. Lembre também que o nível de risco é definido pela combinação de probabilidade de acontecer e impacto se acontecer."
      },
      {
        subtitle: "Teste Baseado em Risco e Mitigação",
        content:
          "No **Teste Baseado em Risco**, os riscos de produto guiam toda a estratégia:\n1. **Identificação e Avaliação** dos riscos de qualidade;\n2. **Mitigação**: executamos primeiro os testes das áreas de maior risco, escolhemos técnicas mais rigorosas (ex.: BVA 3 valores) e testadores mais experientes;\n3. **Contingência / Aceitação / Transferência**: nem todo risco se mitiga só com teste — às vezes alteramos o plano ou aceitamos riscos residuais baixos.",
        keyConcepts: ["Teste Baseado em Risco", "Priorização", "Mitigação"],
        tutorExplanation:
          "Quando faltar tempo antes do lançamento, como você decide o que testar primeiro? Pelo risco do produto! Você não dá a mesma atenção para a página de 'Sobre nós' e para o fluxo de pagamento por cartão. Itens de maior risco são testados primeiro, com mais profundidade e com técnicas mais rigorosas."
      }
    ],
    examples: [
      {
        title: "Priorização em Lançamento de App Bancário",
        description:
          "Com apenas 2 dias antes do release, o time prioriza testes rigorosos de transferência Pix e autenticação (risco de produto alto) antes de ajustes cosméticos no rodapé."
      }
    ],
    quiz: [
      {
        question: "Qual dos itens abaixo é um exemplo de RISCO DE PRODUTO?",
        options: [
          "Saída inesperada de um desenvolvedor sênior da equipe.",
          "Possibilidade de o algoritmo de cálculo de juros arredondar valores incorretamente.",
          "Atraso na contratação do fornecedor de nuvem.",
          "Falta de licenças suficientes de ferramenta de gestão."
        ],
        correctIndex: 1,
        explanation:
          "Risco de produto refere-se diretamente às características de qualidade do sistema entregue (ex.: exatidão funcional)."
      },
      {
        question: "Quais duas dimensões determinam o nível de um risco?",
        options: [
          "Custo de hardware e número de telas.",
          "Probabilidade de ocorrência e impacto (severidade) caso ocorra.",
          "Quantidade de testadores e tempo de reunião.",
          "Apenas a opinião do autor do código."
        ],
        correctIndex: 1,
        explanation:
          "O nível de risco é determinado pela combinação entre probabilidade de o evento ocorrer e impacto negativo resultante."
      },
      {
        question: "Como os riscos de produto influenciam a execução de testes quando o prazo é limitado?",
        options: [
          "Testes de baixo risco rodam primeiro.",
          "Áreas de maior risco são testadas primeiro, com maior rigor e profundidade.",
          "Todos os testes são executados em ordem alfabética.",
          "Riscos altos são ignorados para ganhar velocidade."
        ],
        correctIndex: 1,
        explanation:
          "No teste baseado em risco, priorizamos profundidade e ordem de execução pelos itens de maior risco de produto."
      }
    ],
    flashcards: [
      {
        front: "Qual a diferença entre Risco de Produto e Risco de Projeto?",
        back: "Risco de Produto afeta a qualidade do sistema (ex.: bug de segurança); Risco de Projeto afeta prazo, recursos ou orçamento."
      },
      {
        front: "O que guia a priorização no Teste Baseado em Risco?",
        back: "Probabilidade e impacto dos riscos de produto identificados."
      }
    ]
  },

  "5.3 Monitoramento, Controle e Conclusão": {
    title: "5.3 Monitoramento, Controle e Conclusão",
    chapter: 5,
    sections: [
      {
        subtitle: "Métricas de Teste, Monitoramento e Ações de Controle",
        content:
          "**Monitoramento** coleta métricas continuamente para comparar progresso e qualidade com o plano:\n- Progresso da execução (casos passados, falhos, bloqueados);\n- Cobertura de requisitos, riscos e código;\n- Contagem, densidade e status de defeitos;\n- Custos e esforço real vs. planejado.\n\n**Controle** age sobre esses desvios: reprioriza testes se um módulo atrasar, realoca testadores ou revisa critérios de entrada.",
        keyConcepts: ["Monitoramento", "Controle", "Métricas de Progresso e Defeitos"],
        tutorExplanation:
          "Pense em um painel de carro: olhar o velocímetro e o nível de combustível é Monitoramento; pisar no freio ou parar para abastecer é Controle. Nos projetos, acompanhar quantos casos falharam e quantos defeitos críticos continuam abertos permite decidir rápido se o time precisa replanejar ou reforçar testes em uma área."
      },
      {
        subtitle: "Relatórios de Progresso vs. Relatório de Conclusão",
        content:
          "O CTFL diferencia dois relatórios essenciais:\n- **Relatório de Progresso de Teste**: emitido periodicamente (diário/semanal ou fim de sprint) para partes interessadas acompanharem o andamento e riscos atuais.\n- **Relatório de Conclusão de Teste**: emitido ao final do marco/projeto, resumindo tudo o que foi testado, desvios do plano, riscos residuais, métricas finais e lições aprendidas para projetos futuros.",
        keyConcepts: ["Relatório de Progresso", "Relatório de Conclusão", "Riscos Residuais"],
        tutorExplanation:
          "Na prova, atenção para saber qual relatório usar em cada momento: durante a sprint ou semana de execução, usamos o Relatório de Progresso. Ao encerrar a fase ou liberar a versão, consolidamos tudo — incluindo defeitos adiados e riscos residuais — no Relatório de Conclusão de Teste."
      }
    ],
    examples: [
      {
        title: "Ação de Controle por Bloqueio de Ambiente",
        description:
          "Ao notar que 40% dos testes de integração estão bloqueados por falha na API parceira (monitoramento), o líder antecipa os testes de usabilidade e configura mocks locais (controle)."
      }
    ],
    quiz: [
      {
        question: "Qual é o objetivo principal das atividades de CONTROLE de teste?",
        options: [
          "Escrever o código de produção.",
          "Tomar ações corretivas quando o progresso ou a qualidade desviam do plano.",
          "Apenas arquivar logs ao fim do contrato.",
          "Eliminar todos os testes exploratórios."
        ],
        correctIndex: 1,
        explanation:
          "Monitoramento observa o status atual; Controle implementa ações corretivas para manter o teste alinhado aos objetivos."
      },
      {
        question: "Qual documento consolida resumo geral, desvios, métricas finais e riscos residuais ao término de um ciclo de teste?",
        options: [
          "Relatório de Progresso Diário",
          "Relatório de Conclusão de Teste",
          "Carta de Teste Exploratório",
          "Tabela de Decisão"
        ],
        correctIndex: 1,
        explanation:
          "O Relatório de Conclusão de Teste resume resultados, cobertura alcançada e riscos residuais ao encerramento."
      },
      {
        question: "Para que servem as métricas de teste durante um projeto?",
        options: [
          "Exclusivamente para avaliar individualmente o desempenho pessoal de testadores.",
          "Apoiar decisões baseadas em dados sobre progresso, qualidade do produto e eficácia do processo.",
          "Substituir a execução dos casos de teste.",
          "Aumentar artificialmente o número de reuniões."
        ],
        correctIndex: 1,
        explanation:
          "Métricas fornecem transparência objetiva para tomada de decisão de qualidade e gestão."
      }
    ],
    flashcards: [
      {
        front: "Qual a diferença entre Monitoramento e Controle de Teste?",
        back: "Monitoramento coleta dados e compara com o plano; Controle toma ações corretivas sobre os desvios."
      },
      {
        front: "Quando se usa Relatório de Progresso vs. Relatório de Conclusão?",
        back: "Progresso é contínuo durante o ciclo; Conclusão é emitido ao término do nível ou entrega com riscos residuais e lições."
      }
    ]
  },

  "5.4 Gerenciamento de Configuração": {
    title: "5.4 Gerenciamento de Configuração",
    chapter: 5,
    sections: [
      {
        subtitle: "Controle de Versão de Testware e Rastreabilidade de Builds",
        content:
          "O **gerenciamento de configuração** garante que todos os itens de teste e produtos de trabalho tenham versão controlada, identificação única e consistência entre si.\n\nPara o teste, isso assegura que:\n- Cada **testware** (casos, scripts, dados e planos) está associado à versão exata do software sob teste;\n- Resultados de execução e defeitos referenciam exatamente qual **build/versão** e ambiente foram avaliados;\n- A equipe evita o erro clássico de testar uma versão antiga ou perder alterações em scripts.",
        keyConcepts: ["Versionamento de Testware", "Build Exato", "Baseline", "Reprodutibilidade"],
        tutorExplanation:
          "Já aconteceu de você testar uma correção e ela ainda parecer quebrada porque o servidor de homologação não recebeu a versão nova? Ou de um script automatizado falhar porque estava na branch errada? É exatamente isso que o gerenciamento de configuração evita: manter software, massa de dados, casos de teste e ambiente sempre alinhados e versionados juntos."
      }
    ],
    examples: [
      {
        title: "Integração Git + Testware em CI/CD",
        description:
          "Armazenar os scripts automatizados e dados de teste no mesmo repositório Git do código garante que cada pull request rode exatamente a versão correspondente dos testes."
      }
    ],
    quiz: [
      {
        question: "Como o Gerenciamento de Configuração apoia diretamente a atividade de teste?",
        options: [
          "Criando casos de teste automaticamente sem requisitos.",
          "Garantindo identificação, versionamento e vínculo exato entre testware, ambientes e builds testados.",
          "Substituindo o gerenciamento de defeitos.",
          "Eliminando testes de regressão."
        ],
        correctIndex: 1,
        explanation:
          "Sem controle de configuração não é possível reproduzir falhas nem saber qual versão do software e do testware foi executada."
      },
      {
        question: "O que acontece quando o testware não é mantido sob controle de versão?",
        options: [
          "A cobertura de código sobe automaticamente.",
          "Há risco de executar testes desatualizados, perder histórico e não conseguir reproduzir resultados.",
          "O tempo de build cai pela metade.",
          "Os requisitos tornam-se automaticamente testáveis."
        ],
        correctIndex: 1,
        explanation:
          "Falta de versionamento compromete rastreabilidade, reprodutibilidade e confiabilidade dos testes."
      },
      {
        question: "Além do código da aplicação, o que deve estar sob gerenciamento de configuração?",
        options: [
          "Apenas planilhas financeiras.",
          "Scripts de teste, casos de teste, dados de teste, planos e configurações de ambiente.",
          "Somente os currículos da equipe.",
          "Apenas telas de erro."
        ],
        correctIndex: 1,
        explanation:
          "Todo o testware relevante e configurações de ambiente devem ter versão controlada."
      }
    ],
    flashcards: [
      {
        front: "Por que o Gerenciamento de Configuração é vital para QA?",
        back: "Assegura que testware, dados e ambientes correspondam exatamente à versão do software testada, garantindo reprodutibilidade."
      }
    ]
  },

  "5.5 Gerenciamento de Defeitos": {
    title: "5.5 Gerenciamento de Defeitos",
    chapter: 5,
    sections: [
      {
        subtitle: "Ciclo de Vida e Informações Essenciais de um Relatório de Defeito",
        content:
          "Todo defeito detectado (inclusive em revisões ou análise estática, quando aplicável) deve ser registrado e acompanhado até o encerramento (ex.: *Novo → Aberto/Em Análise → Em Correção → Pronto para Reteste → Fechado* ou *Rejeitado/Adiado*).\n\nUm **relatório de defeito** eficaz contém:\n- Identificador único e **título objetivo**;\n- **Passos para reproduzir** claros e determinísticos;\n- **Resultado esperado vs. resultado real**;\n- **Ambiente, versão/build**, logs ou capturas de tela;\n- **Severidade** (impacto técnico/negócio) e **Prioridade** (urgência de correção).",
        keyConcepts: ["Fluxo de Status", "Passos para Reproduzir", "Severidade vs. Prioridade"],
        tutorExplanation:
          "Nunca confunda Severidade com Prioridade na prova! Severidade mede o estrago técnico ou no negócio — por exemplo, o sistema trava no pagamento é severidade altíssima. Prioridade mede a urgência na fila de trabalho. Um erro de ortografia feio no logotipo da home tem severidade técnica baixa porque o sistema não quebra, mas pode ter prioridade máxima da diretoria antes de uma feira comercial!"
      }
    ],
    examples: [
      {
        title: "Alta Prioridade vs. Baixa Severidade",
        description:
          "Nome da empresa escrito errado no cabeçalho da tela inicial: o sistema funciona sem falhas técnicas (severidade baixa), mas precisa ser corrigido antes de todos os outros itens antes do evento de lançamento (prioridade alta)."
      }
    ],
    quiz: [
      {
        question: "Qual informação é indispensável em um relatório de defeito para que o desenvolvedor consiga investigar rapidamente?",
        options: [
          "Nome do gerente financeiro.",
          "Versão/ambiente, passos claros para reproduzir, resultado esperado e resultado real.",
          "Apenas uma frase genérica como 'não funciona'.",
          "Tempo total gasto no projeto."
        ],
        correctIndex: 1,
        explanation:
          "Passos reproduzíveis, ambiente/versão e comparação entre esperado e real aceleram a depuração."
      },
      {
        question: "Qual exemplo ilustra um defeito de BAIXA severidade técnica, mas ALTA prioridade?",
        options: [
          "Crash total ao salvar qualquer pedido em produção.",
          "Erro de digitação no nome da marca na página principal na véspera de campanha de TV.",
          "Vazamento de senhas sem criptografia.",
          "Botão secundário desalinhado em página administrativa interna pouco usada."
        ],
        correctIndex: 1,
        explanation:
          "Não afeta a estabilidade funcional (severidade baixa), mas exige correção imediata por impacto comercial/imagem (prioridade alta)."
      },
      {
        question: "Após o desenvolvedor marcar um defeito como corrigido, qual etapa impede seu fechamento prematuro?",
        options: [
          "Rejeição automática",
          "Teste de confirmação executado pelo testador (reteste)",
          "Arquivamento imediato sem teste",
          "Exclusão do registro de defeito"
        ],
        correctIndex: 1,
        explanation:
          "O defeito só deve ser fechado após o teste de confirmação comprovar que a falha não ocorre mais."
      }
    ],
    flashcards: [
      {
        front: "Qual a diferença entre Severidade e Prioridade de um defeito?",
        back: "Severidade mede o impacto do defeito no sistema/negócio; Prioridade define a urgência/ordem de correção."
      },
      {
        front: "O que não pode faltar em um Relatório de Defeito?",
        back: "Título claro, passos para reproduzir, resultado esperado vs. real, versão/ambiente e evidências."
      }
    ]
  },

  "6.1 Suporte de Ferramentas para Teste": {
    title: "6.1 Suporte de Ferramentas para Teste",
    chapter: 6,
    sections: [
      {
        subtitle: "Categorias de Ferramentas ao Longo do Processo de Teste",
        content:
          "O Capítulo 6 do **CTFL v4.0.1** classifica ferramentas conforme as atividades que apoiam:\n- **Ferramentas de Gerenciamento**: gestão de testes, requisitos/ALM, rastreabilidade, defeitos e configuração.\n- **Ferramentas de Teste Estático**: análise estática de código (SAST, linters), complexidade e revisões.\n- **Ferramentas de Modelagem e Implementação**: geração de dados de teste, BDD/ATDD.\n- **Ferramentas de Execução e Registro**: runners de execução automatizada (UI, API, unidade) e medição de cobertura.\n- **Ferramentas Não Funcionais**: carga/desempenho, segurança dinâmica (DAST) e acessibilidade.",
        keyConcepts: ["Gerenciamento/ALM", "Análise Estática", "Execução e Cobertura", "Desempenho"],
        tutorExplanation:
          "O Capítulo 6 costuma ter duas questões bem diretas na prova, então vale saber ligar cada ferramenta à sua categoria. Ferramentas como Jira ou Azure Boards apoiam gerenciamento de testes e defeitos; SonarQube e ESLint fazem análise estática; Playwright, Selenium ou JUnit apoiam execução; e JMeter ou k6 medem desempenho e carga."
      }
    ],
    examples: [
      {
        title: "Cadeia Integrada de Ferramentas em CI",
        description:
          "ESLint/Sonar (estática) + Vitest/Playwright (execução e cobertura) + k6 (carga) integrados ao pipeline e conectados ao rastreador de defeitos."
      }
    ],
    quiz: [
      {
        question: "Qual categoria de ferramentas analisa código-fonte em busca de vulnerabilidades e violações de padrão SEM executá-lo?",
        options: [
          "Ferramentas de teste de carga",
          "Ferramentas de teste estático (análise estática)",
          "Ferramentas de captura e reprodução de UI",
          "Ferramentas de monitoramento em produção"
        ],
        correctIndex: 1,
        explanation:
          "Ferramentas de análise estática examinam código ou modelos sem execução para apontar defeitos e métricas estruturais."
      },
      {
        question: "Ferramentas para rastreamento de defeitos, gestão de casos de teste e vínculo com requisitos pertencem a qual grupo?",
        options: [
          "Gerenciamento de teste e ciclo de vida (ALM)",
          "Simuladores de rede",
          "Geradores de carga",
          "Compiladores"
        ],
        correctIndex: 0,
        explanation:
          "Ferramentas de gerenciamento organizam planos, casos, defeitos e rastreabilidade."
      },
      {
        question: "Por que ferramentas de cobertura de código geralmente acompanham ferramentas de execução automatizada?",
        options: [
          "Para eliminar revisões de requisitos.",
          "Para medir objetivamente quais instruções e ramos foram exercitados pelos testes.",
          "Para substituir o testador na escrita de critérios.",
          "Para gerar documentação de marketing."
        ],
        correctIndex: 1,
        explanation:
          "Medidores de cobertura registram que partes estruturais foram percorridas durante a execução."
      }
    ],
    flashcards: [
      {
        front: "Cite 4 categorias principais de ferramentas de teste no CTFL v4.0.1.",
        back: "Gerenciamento (ALM/defeitos), Teste Estático, Execução/Cobertura, e Desempenho/Não Funcionais."
      }
    ]
  },

  "6.2 Benefícios e Riscos da Automação": {
    title: "6.2 Benefícios e Riscos da Automação",
    chapter: 6,
    sections: [
      {
        subtitle: "Benefícios Reais vs. Riscos da Automação de Testes",
        content:
          "A **automação de execução** traz grandes vantagens quando bem aplicada:\n- Reduz trabalho manual repetitivo (regressão frequente em CI/CD);\n- Aumenta consistência, repetibilidade e velocidade de feedback;\n- Avalia métricas objetivas e executa testes impossíveis manualmente (ex.: milhares de requisições simultâneas).\n\n**Riscos frequentes cobrados na prova**:\n- Expectativas irreais sobre retorno imediato;\n- **Subestimar o esforço contínuo de manutenção** dos scripts e massa de dados;\n- Confiar demais na ferramenta (falsa sensação de segurança enquanto cenários importantes não são testados);\n- Falta de compatibilidade técnica ou abandono da ferramenta sem dono.",
        keyConcepts: ["Repetibilidade", "Custo de Manutenção", "Expectativas Irreais", "Falsa Cobertura"],
        tutorExplanation:
          "A pergunta campeã do Capítulo 6 é sobre os riscos da automação! Muitos gestores acham que basta comprar ou instalar uma ferramenta para demitir testadores manuais ou nunca mais gastar tempo testando. Na prática, scripts quebram quando a tela ou a API muda e exigem manutenção contínua de engenharia. Além disso, automação verifica o que já foi programado para checar — ela não substitui a criatividade humana do teste exploratório."
      }
    ],
    examples: [
      {
        title: "Fragilidade em Automação de UI",
        description:
          "Automatizar 300 testes de interface frágil antes de estabilizar o layout gera alto custo de manutenção diária, enquanto automatizar a camada de API reduziria falhas falsas."
      }
    ],
    quiz: [
      {
        question: "Qual dos itens abaixo representa um RISCO conhecido da automação de testes no CTFL v4.0.1?",
        options: [
          "Maior consistência na execução repetida de regressão.",
          "Subestimar o esforço contínuo necessário para manter os scripts e a massa de dados.",
          "Feedback mais rápido em pipelines de CI/CD.",
          "Redução de erros humanos de digitação repetitiva."
        ],
        correctIndex: 1,
        explanation:
          "Um dos maiores riscos é subestimar o tempo e custo contínuos de manutenção dos scripts automatizados."
      },
      {
        question: "Qual é um BENEFÍCIO legítimo da automação de execução de testes?",
        options: [
          "Garantir 100% de ausência de defeitos automaticamente.",
          "Executar testes repetitivos de regressão com alta velocidade e consistência.",
          "Eliminar a necessidade de definir critérios de aceitação.",
          "Substituir totalmente testes exploratórios e revisões humanas."
        ],
        correctIndex: 1,
        explanation:
          "Automação acelera regressões repetitivas e melhora consistência, liberando pessoas para análises mais complexas."
      },
      {
        question: "Por que expectativas irreais prejudicam projetos de automação?",
        options: [
          "Porque ferramentas exigem investimento inicial, treinamento e manutenção contínua antes de gerar retorno.",
          "Porque ferramentas gratuitas nunca funcionam.",
          "Porque testes automatizados não podem rodar em servidores Linux.",
          "Porque automação impede o uso de controle de versão."
        ],
        correctIndex: 0,
        explanation:
          "Automação exige estratégia, arquitetura de testes e manutenção contínua; esperar retorno instantâneo leva ao abandono."
      }
    ],
    flashcards: [
      {
        front: "Quais são os 2 maiores riscos da automação de testes cobrados no exame?",
        back: "Expectativas irreais sobre o ROI e subestimação do esforço contínuo de manutenção de scripts/dados."
      },
      {
        front: "Qual o maior benefício da automação de testes?",
        back: "Execução rápida, consistente e repetível de regressão e testes em escala (como carga)."
      }
    ]
  }
};
