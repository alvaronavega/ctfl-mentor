export interface CuratedSection {
  subtitle: string;
  content: string;
  keyConcepts: string[];
  tutorExplanation: string;
}

export interface CuratedLesson {
  title: string;
  chapter: number;
  sections: CuratedSection[];
  examples: Array<{ title: string; description: string }>;
  quiz: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
  flashcards: Array<{ front: string; back: string }>;
}

export const OFFLINE_CURRICULUM_PART_1: Record<string, CuratedLesson> = {
  "1.1 O que é Teste?": {
    title: "1.1 O que é Teste?",
    chapter: 1,
    sections: [
      {
        subtitle: "Objetivos do Teste de Software no CTFL v4.0.1",
        content:
          "No **ISTQB CTFL v4.0.1**, testar vai muito além de apenas executar código. É um conjunto de atividades para avaliar a qualidade de **produtos de trabalho (work products)** e reduzir o risco de falhas em operação.\n\nOs principais objetivos incluem:\n- Avaliar produtos de trabalho (requisitos, histórias, arquitetura e código);\n- **Verificar** se requisitos especificados foram atendidos e **validar** se o objeto de teste atende às expectativas das partes interessadas;\n- Acionar falhas e encontrar defeitos antes da produção;\n- Construir confiança no nível de qualidade e fornecer informações para tomada de decisão.",
        keyConcepts: ["Work Products", "Verificação vs. Validação", "Redução de Risco", "Prevenção de Defeitos"],
        tutorExplanation:
          "Pense no teste como uma inspeção completa de qualidade, não apenas apertar botões no sistema pronto. Por exemplo, se você revisa uma história de usuário antes mesmo de existir código, já está testando e economizando retrabalho. Na prova, lembre sempre da diferença clássica: verificar é conferir se construímos o sistema certo conforme a especificação; validar é garantir que ele resolve o problema real do usuário."
      },
      {
        subtitle: "Teste Dinâmico, Teste Estático e Depuração (Debugging)",
        content:
          "O Syllabus v4.0.1 diferencia claramente **teste** de **depuração**:\n\n- **Teste Dinâmico**: executa o software para acionar falhas causadas por defeitos.\n- **Teste Estático**: analisa produtos de trabalho sem executá-los (revisões e análise estática), encontrando defeitos diretamente.\n- **Depuração (Debugging)**: atividade de desenvolvimento que localiza a causa raiz de uma falha, analisa e corrige o defeito no código.\n\nApós a depuração, realiza-se o **teste de confirmação** para comprovar que o defeito foi eliminado.",
        keyConcepts: ["Teste Dinâmico", "Teste Estático", "Depuração", "Teste de Confirmação"],
        tutorExplanation:
          "Imagine um carro que falha ao ligar. O testador identifica que o motor não dá partida e registra o problema. O mecânico abre o capô, descobre o cabo solto e conserta: isso é depuração. Depois, o testador gira a chave novamente para confirmar que funcionou: esse é o teste de confirmação. Cuidado na prova para não confundir papel de QA com depuração!"
      }
    ],
    examples: [
      {
        title: "Cupom de Desconto no Checkout",
        description:
          "O QA aplica um cupom expirado e o sistema concede desconto indevido (falha detectada em teste dinâmico). O dev investiga e corrige a validação de data (depuração). O QA reexecuta o cenário para confirmar a correção."
      }
    ],
    quiz: [
      {
        question: "Qual é a principal diferença entre testar e depurar segundo o CTFL v4.0.1?",
        options: [
          "Testar corrige o código; depurar escreve casos de teste.",
          "Testar identifica falhas ou defeitos; depurar localiza, analisa e corrige a causa do defeito.",
          "Depurar é uma atividade exclusiva de teste estático.",
          "Não há diferença prática entre os dois termos."
        ],
        correctIndex: 1,
        explanation:
          "O teste revela falhas ou defeitos em produtos de trabalho, enquanto a depuração (atividade de desenvolvimento) investiga e corrige o defeito."
      },
      {
        question: "Qual termo o Syllabus v4.0.1 padronizou para artefatos como requisitos, código e casos de teste?",
        options: [
          "Documentos legados",
          "Produtos de trabalho (work products)",
          "Entregáveis finais",
          "Registros de homologação"
        ],
        correctIndex: 1,
        explanation:
          "A versão 4.0.1 usa consistentemente 'work products' (produtos de trabalho) para qualquer artefato criado no ciclo de vida."
      },
      {
        question: "Após um desenvolvedor corrigir um defeito encontrado em teste dinâmico, qual atividade confirma a correção?",
        options: [
          "Teste exploratório",
          "Teste de confirmação",
          "Revisão informal",
          "Teste de portabilidade"
        ],
        correctIndex: 1,
        explanation:
          "O teste de confirmação reexecuta os casos que falharam para garantir que o defeito específico foi resolvido."
      }
    ],
    flashcards: [
      {
        front: "Qual a diferença entre Teste e Depuração (Debugging)?",
        back: "Teste encontra falhas ou defeitos; Depuração encontra a causa raiz e corrige o defeito no código."
      },
      {
        front: "O que significa 'Work Product' no CTFL v4.0.1?",
        back: "Qualquer produto de trabalho do projeto, como requisitos, código, planos ou casos de teste."
      }
    ]
  },

  "1.2 Por que o Teste é Necessário?": {
    title: "1.2 Por que o Teste é Necessário?",
    chapter: 1,
    sections: [
      {
        subtitle: "Contribuição para o Sucesso e Cadeia Erro → Defeito → Falha",
        content:
          "O teste contribui para o sucesso dos projetos reduzindo o risco de falhas caras em produção e fornecendo visibilidade objetiva da qualidade.\n\nO Syllabus destaca a relação causal:\n1. **Erro (Mistake)**: ação humana que produz um resultado incorreto (por pressa, desconhecimento ou ambiguidade).\n2. **Defeito (Bug/Fault)**: imperfeição em um produto de trabalho (requisito, código ou dado).\n3. **Falha (Failure)**: manifestação externa de um defeito quando o sistema é executado (ou incapacidade de cumprir a função esperada).\n\nNem todo defeito gera falha imediatamente: ele pode permanecer latente até uma combinação específica de dados ou ambiente.",
        keyConcepts: ["Erro", "Defeito", "Falha", "Causa Raiz"],
        tutorExplanation:
          "Vamos usar um exemplo simples do dia a dia: um programador cansado digita sinal de menor em vez de maior na regra de frete grátis. Esse engano humano é o erro. O código errado gravado no arquivo é o defeito. Quando o cliente coloca cem reais no carrinho e paga frete indevido, acontece a falha. Na prova, grave essa ordem exata: erro gera defeito, que pode gerar falha."
      },
      {
        subtitle: "Garantia de Qualidade (QA) vs. Controle de Qualidade (QC)",
        content:
          "Embora usados como sinônimos no mercado, o **ISTQB CTFL v4.0.1** distingue:\n\n- **Garantia de Qualidade (QA)**: abordagem preventiva orientada a **processos**, garantindo que as formas de trabalhar sejam eficazes.\n- **Controle de Qualidade (QC)**: atividades orientadas a **produtos** (incluindo o teste) para verificar que os níveis de qualidade exigidos foram atingidos.\n\nO teste é uma forma essencial de Controle de Qualidade, enquanto auditorias e melhoria de processos pertencem à Garantia de Qualidade.",
        keyConcepts: ["QA (Processos)", "QC (Produtos)", "Prevenção", "Conformidade"],
        tutorExplanation:
          "Uma boa analogia é uma padaria: a Garantia de Qualidade define o padrão da receita, a temperatura do forno e a higiene da cozinha para evitar pães ruins. Já o Controle de Qualidade prova o pão pronto e confere o peso antes de vender. O teste de software fica dentro do Controle de Qualidade, focado no produto, mas gera dados valiosos para melhorar todo o processo de QA."
      }
    ],
    examples: [
      {
        title: "Defeito Latente em Ano Bissexto",
        description:
          "Um erro de cálculo de calendário introduziu um defeito no código de faturamento que só gerou falhas visíveis no dia 29 de fevereiro, anos após a entrega."
      }
    ],
    quiz: [
      {
        question: "Qual alternativa apresenta corretamente a cadeia Erro → Defeito → Falha?",
        options: [
          "Uma falha no hardware gera um erro humano que vira defeito.",
          "Um erro humano pode introduzir um defeito em um produto de trabalho, que ao ser executado pode causar uma falha.",
          "Todo defeito no código gera imediatamente uma falha em produção.",
          "Erro e falha são termos idênticos no glossário ISTQB."
        ],
        correctIndex: 1,
        explanation:
          "Pessoas cometem erros, erros introduzem defeitos nos produtos de trabalho e defeitos executados podem resultar em falhas."
      },
      {
        question: "Qual afirmação descreve melhor Garantia de Qualidade (QA) vs. Teste?",
        options: [
          "QA é idêntico a execução de casos de teste manuais.",
          "QA é focado em processos preventivos; o teste é uma atividade de Controle de Qualidade (QC) focada no produto.",
          "QC melhora processos; QA apenas executa regressão.",
          "Teste substitui completamente qualquer prática de QA."
        ],
        correctIndex: 1,
        explanation:
          "QA orienta-se a processos para prevenir defeitos; QC (que inclui o teste) avalia o produto."
      },
      {
        question: "Por que nem todo defeito presente no código se transforma em falha para o usuário?",
        options: [
          "Porque compiladores removem automaticamente defeitos de regra de negócio.",
          "Porque o trecho defeituoso pode nunca ser executado ou exigir condições específicas para disparar a falha.",
          "Porque testes unitários eliminam falhas em produção por definição.",
          "Porque falhas só ocorrem em bancos relacionais."
        ],
        correctIndex: 1,
        explanation:
          "Um defeito pode ficar dormente se o caminho do código ou os dados de entrada necessários nunca forem acionados."
      }
    ],
    flashcards: [
      {
        front: "Qual a diferença entre QA e QC no CTFL v4.0.1?",
        back: "QA é preventivo e focado em processos; QC é orientado ao produto e inclui as atividades de teste."
      },
      {
        front: "O que é um Erro (Mistake) no glossário ISTQB?",
        back: "Uma ação humana que produz um resultado incorreto e pode introduzir um defeito em um produto de trabalho."
      }
    ]
  },

  "1.3 Princípios de Teste": {
    title: "1.3 Princípios de Teste",
    chapter: 1,
    sections: [
      {
        subtitle: "Os 7 Princípios Fundamentais (Parte 1: Limites e Estratégia)",
        content:
          "Os sete princípios do teste orientam qualquer estratégia de QA:\n\n1. **O teste demonstra a presença de defeitos, não sua ausência**: podemos provar que há bugs, nunca que existem zero bugs.\n2. **Teste exaustivo é impossível**: testar todas as combinações de entradas e pré-condições é inviável; usamos riscos e técnicas.\n3. **Teste antecipado (Early Testing) economiza tempo e dinheiro**: encontrar defeitos em requisitos custa muito menos do que em produção.\n4. **Agrupamento de defeitos (Defects Cluster Together)**: um número pequeno de módulos costuma concentrar a maioria dos defeitos.",
        keyConcepts: ["Presença vs. Ausência", "Teste Exaustivo Impossível", "Early Testing", "Agrupamento de Defeitos"],
        tutorExplanation:
          "Esses quatro primeiros princípios caem muito em questões situacionais. Pense em uma tela de cadastro com dez campos: testar todas as combinações levaria anos, então o princípio dois manda priorizar por risco. E o princípio quatro lembra a regra de Pareto: geralmente vinte por cento dos módulos concentram oitenta por cento dos bugs, então vale reforçar testes onde já falhou antes."
      },
      {
        subtitle: "Os 7 Princípios Fundamentais (Parte 2: Evolução e Contexto)",
        content:
          "Os princípios 5 a 7 completam a base mental do testador:\n\n5. **Testes se desgastam (Tests Wear Out)**: repetir exatamente os mesmos testes perde eficácia para achar novos defeitos (antigo *Paradoxo do Pesticida*). Precisamos revisar e variar dados e cenários.\n6. **O teste depende do contexto**: testar um aplicativo de entretenimento difere radicalmente de testar um software médico ou bancário.\n7. **Falácia da ausência de defeitos**: um sistema com quase nenhum defeito ainda fracassa se não atender às necessidades reais do negócio e dos usuários.",
        keyConcepts: ["Desgaste dos Testes", "Dependência de Contexto", "Falácia da Ausência de Defeitos"],
        tutorExplanation:
          "Atenção a uma novidade da versão 4.0.1: o antigo Paradoxo do Pesticida agora é chamado de 'Os testes se desgastam'. Se você roda sempre a mesma suíte de regressão sem atualizar cenários, novos bugs passam direto. E na falácia da ausência de defeitos, lembre: não adianta um sistema não travar se o fluxo for tão confuso que nenhum cliente consegue finalizar a compra."
      }
    ],
    examples: [
      {
        title: "Suíte de Regressão Sem Manutenção",
        description:
          "Uma equipe executava os mesmos 200 scripts há 2 anos sem falhas, mas clientes reportavam erros nas novas formas de pagamento via Pix porque a suíte não foi atualizada (Princípio 5)."
      }
    ],
    quiz: [
      {
        question: "Qual princípio explica que repetir indefinidamente os mesmos casos de teste deixa de encontrar novos defeitos?",
        options: [
          "O teste depende do contexto.",
          "Os testes se desgastam (Tests Wear Out).",
          "Agrupamento de defeitos.",
          "Teste exaustivo é impossível."
        ],
        correctIndex: 1,
        explanation:
          "No CTFL v4.0.1, o princípio 'Tests wear out' indica que testes repetidos sem atualização perdem capacidade de revelar novos bugs."
      },
      {
        question: "Um sistema foi entregue sem nenhum erro técnico reportado, mas os usuários não conseguem concluir suas tarefas por requisitos mal entendidos. Qual princípio ilustra isso?",
        options: [
          "Teste antecipado.",
          "Falácia da ausência de defeitos.",
          "Agrupamento de defeitos.",
          "Presença de defeitos."
        ],
        correctIndex: 1,
        explanation:
          "Corrigir ou evitar defeitos técnicos não garante sucesso se o sistema for inutilizável ou não atender às necessidades do negócio."
      },
      {
        question: "Como os projetos lidam com a impossibilidade do teste exaustivo?",
        options: [
          "Ignorando testes não funcionais.",
          "Aplicando técnicas de teste, priorização e análise de riscos.",
          "Testando apenas em produção.",
          "Delegando toda a execução ao cliente final."
        ],
        correctIndex: 1,
        explanation:
          "Usamos técnicas de modelagem, priorização baseada em risco e critérios de cobertura em vez de tentar testar tudo."
      }
    ],
    flashcards: [
      {
        front: "O que significa a 'Falácia da Ausência de Defeitos'?",
        back: "Mesmo com pouquíssimos bugs, um sistema falha se não for útil nem atender aos objetivos de negócio dos usuários."
      },
      {
        front: "Por que os testes se desgastam?",
        back: "Executar sempre os mesmos testes encontra os mesmos defeitos já corrigidos; é preciso atualizar cenários e dados."
      }
    ]
  },

  "1.4 Atividades, Testware e Papéis de Teste": {
    title: "1.4 Atividades, Testware e Papéis de Teste",
    chapter: 1,
    sections: [
      {
        subtitle: "Processo de Teste: As 7 Atividades Principais",
        content:
          "O processo de teste no CTFL v4.0.1 não é estritamente linear; suas atividades ocorrem de forma iterativa e paralela:\n\n1. **Planejamento**: define objetivos e abordagem considerando restrições.\n2. **Monitoramento e Controle**: compara progresso real com o plano e toma ações corretivas.\n3. **Análise**: analisa a base de teste para identificar *o que testar* (**condições de teste**).\n4. **Modelagem (Design)**: elabora *como testar* (**casos de teste**, dados e cobertura).\n5. **Implementação**: cria e organiza o **testware** necessário (scripts, suítes, dados).\n6. **Execução**: roda os testes, compara resultados reais vs. esperados e registra defeitos.\n7. **Conclusão**: consolida métricas, lições aprendidas e arquiva o testware.",
        keyConcepts: ["Análise (O quê)", "Modelagem (Como)", "Implementação", "Rastreabilidade Bidirecional"],
        tutorExplanation:
          "Uma dica de ouro para a prova é diferenciar Análise de Modelagem e Implementação. Na Análise você pergunta O QUÊ testar e gera condições de teste. Na Modelagem você pergunta COMO testar e desenha os casos de teste. Na Implementação você prepara os dados, scripts e monta a suíte pronta para rodar. Guarde também que rastreabilidade bidirecional liga requisitos aos testes e vice-versa."
      },
      {
        subtitle: "Testware e Papéis de Teste (Gerenciamento vs. Teste)",
        content:
          "**Testware** são todos os produtos de trabalho gerados durante o processo de teste (planos, condições, casos, scripts, dados, logs e relatórios de conclusão).\n\nO Syllabus v4.0.1 agrupa as responsabilidades em dois papéis principais (que podem ser exercidos por pessoas diferentes ou acumulados conforme o contexto):\n- **Papel de Gerenciamento de Teste**: foca em planejamento, monitoramento, controle e conclusão.\n- **Papel de Teste**: foca em análise, modelagem, implementação e execução dos testes.",
        keyConcepts: ["Testware", "Papel de Gerenciamento", "Papel de Teste", "Base de Teste"],
        tutorExplanation:
          "Na versão 4.0.1, o termo testware ficou bem destacado: plano de teste, massa de dados, scripts automatizados e relatórios de defeitos são exemplos de testware. Sobre os papéis, lembre que não são cargos fixos no crachá: em um time ágil pequeno, a mesma pessoa pode atuar no papel de teste escrevendo cenários e no papel de gerenciamento acompanhando métricas da sprint."
      }
    ],
    examples: [
      {
        title: "Rastreabilidade em Análise de Impacto",
        description:
          "Quando uma regra de imposto muda na especificação (base de teste), a matriz de rastreabilidade aponta exatamente quais 14 casos de teste e scripts precisam ser atualizados."
      }
    ],
    quiz: [
      {
        question: "Em qual atividade do processo de teste as 'condições de teste' são identificadas a partir da base de teste?",
        options: [
          "Execução de Teste",
          "Análise de Teste",
          "Conclusão de Teste",
          "Implementação de Teste"
        ],
        correctIndex: 1,
        explanation:
          "A Análise de Teste responde 'o que testar', identificando condições de teste a partir da base de teste."
      },
      {
        question: "Qual benefício direto é obtido ao manter rastreabilidade bidirecional entre base de teste e testware?",
        options: [
          "Elimina a necessidade de ambiente de homologação.",
          "Facilita análise de impacto de mudanças, auditoria e avaliação de cobertura.",
          "Dispensa a escrita de critérios de aceitação.",
          "Garante zero defeitos em produção."
        ],
        correctIndex: 1,
        explanation:
          "Rastreabilidade permite saber o que foi coberto e quais testes reexecutar quando um requisito muda."
      },
      {
        question: "Qual item abaixo é um exemplo de testware produzido na etapa de Conclusão?",
        options: [
          "Código-fonte da aplicação",
          "Relatório de conclusão de teste (Test Completion Report)",
          "Contrato comercial com fornecedor",
          "Backlog inicial de produto"
        ],
        correctIndex: 1,
        explanation:
          "Relatórios de resumo e conclusão fazem parte do testware gerado no encerramento do ciclo de teste."
      }
    ],
    flashcards: [
      {
        front: "Qual a diferença entre Análise e Modelagem (Design) de Teste?",
        back: "Análise identifica O QUÊ testar (condições de teste); Modelagem define COMO testar (casos de teste e cobertura)."
      },
      {
        front: "Quais são os dois papéis principais de teste no CTFL v4.0.1?",
        back: "Papel de Gerenciamento de Teste (planejar, monitorar, controlar, concluir) e Papel de Teste (analisar, modelar, implementar, executar)."
      }
    ]
  },

  "1.5 Habilidades Essenciais e Boas Práticas": {
    title: "1.5 Habilidades Essenciais e Boas Práticas",
    chapter: 1,
    sections: [
      {
        subtitle: "Habilidades Genéricas e Abordagem de Equipe Completa (Whole-Team)",
        content:
          "Um profissional de teste eficaz combina domínio técnico com habilidades de comunicação, pensamento crítico, atenção aos detalhes e diplomacia ao reportar defeitos sem apontar culpados.\n\nA **Abordagem de Equipe Completa (Whole-Team Approach)**, destacada na v4.0.1, estabelece que **qualquer membro da equipe** com conhecimento e habilidades adequadas pode realizar atividades de teste, tornando a qualidade uma responsabilidade compartilhada por toda a equipe.",
        keyConcepts: ["Whole-Team Approach", "Comunicação Diplomática", "Pensamento Crítico"],
        tutorExplanation:
          "A abordagem de equipe completa costuma gerar pegadinha na prova: ela não significa que o QA desaparece, e sim que qualidade é responsabilidade de todos. Desenvolvedores, analistas de negócio e QAs colaboram desde cedo, trocando conhecimento. Ao mesmo tempo, o QA precisa ter tato ao reportar um bug, focando no risco do produto de forma objetiva e colaborativa, nunca pessoal."
      },
      {
        subtitle: "Independência de Teste: Benefícios e Armadilhas",
        content:
          "A **independência de teste** varia em níveis crescentes:\n1. Testado pelo próprio autor do código;\n2. Testado por colegas da mesma equipe;\n3. Testado por equipe de teste independente da organização;\n4. Testado por terceiros externos à empresa.\n\n**Benefício**: testadores independentes enxergam suposições diferentes do autor e acham outros tipos de defeito.\n**Risco**: isolamento excessivo pode gerar atrito, falta de colaboração ou atraso na comunicação com desenvolvedores.",
        keyConcepts: ["Níveis de Independência", "Viés Cognitivo", "Risco de Isolamento"],
        tutorExplanation:
          "Por que quem escreveu o código às vezes não vê um bug óbvio? Por viés cognitivo: o autor lê o que pretendia escrever, não o que realmente escreveu. Um colega ou equipe independente traz outro olhar. Mas cuidado: se o time independente ficar isolado em outro setor sem conversar com os devs, cria clima de 'nós contra eles' e atrasa correções. Equilíbrio é a chave."
      }
    ],
    examples: [
      {
        title: "Revisão Cruzada no Time Ágil",
        description:
          "Antes da entrega, um desenvolvedor escreve testes de unidade enquanto outro colega e o QA pareiam nos testes exploratórios de integração, combinando Whole-Team e independência moderada."
      }
    ],
    quiz: [
      {
        question: "O que caracteriza a 'Abordagem de Equipe Completa' (Whole-Team Approach) no CTFL v4.0.1?",
        options: [
          "Somente gerentes aprovam testes de sistema.",
          "Todos na equipe compartilham responsabilidade pela qualidade e podem executar tarefas de teste.",
          "Testadores ficam proibidos de conversar com desenvolvedores.",
          "Apenas automação é permitida na equipe."
        ],
        correctIndex: 1,
        explanation:
          "Na abordagem de equipe completa, qualidade é responsabilidade coletiva e envolve colaboração contínua."
      },
      {
        question: "Qual é uma possível DESVANTAGEM de um nível muito alto de independência de teste?",
        options: [
          "Testadores encontram mais suposições erradas.",
          "Pode gerar isolamento, comunicação lenta e sensação de confronto entre equipes.",
          "Reduz a objetividade da avaliação.",
          "Impede o uso de ferramentas de automação."
        ],
        correctIndex: 1,
        explanation:
          "Alta independência traz objetividade, mas se mal gerida causa isolamento e barreiras de comunicação."
      },
      {
        question: "Ao reportar um defeito grave encontrado antes da entrega, qual postura está alinhada às boas práticas do CTFL?",
        options: [
          "Enviar mensagem agressiva culpando o desenvolvedor.",
          "Apresentar fatos objetivos, passos para reproduzir e impacto no negócio de forma construtiva.",
          "Corrigir o código diretamente sem avisar ninguém.",
          "Ignorar o defeito se o prazo estiver apertado."
        ],
        correctIndex: 1,
        explanation:
          "Comunicação objetiva, respeitosa e baseada em evidências facilita a correção rápida e mantém o clima de equipe."
      }
    ],
    flashcards: [
      {
        front: "Qual o principal benefício da Independência de Teste?",
        back: "Testadores independentes não possuem o viés cognitivo do autor e enxergam suposições e defeitos diferentes."
      },
      {
        front: "O que significa Whole-Team Approach?",
        back: "Abordagem em que toda a equipe compartilha a responsabilidade pela qualidade e colabora nas atividades de teste."
      }
    ]
  },

  "2.1 Teste no Contexto do SDLC": {
    title: "2.1 Teste no Contexto do SDLC",
    chapter: 2,
    sections: [
      {
        subtitle: "Impacto do SDLC, Test-First e Shift-Left",
        content:
          "O modelo de ciclo de vida (**SDLC** — sequencial como Cascata/Modelo V, ou iterativo/incremental como Scrum e Kanban) molda quando e como testamos.\n\nPráticas modernas destacadas no **CTFL v4.0.1**:\n- **Test-First**: definir testes antes do código, como **TDD** (Test-Driven Development), **ATDD** (Acceptance TDD) e **BDD** (Behavior-Driven Development).\n- **Shift-Left**: antecipar testes e revisões para o início do ciclo (revisar requisitos, protótipos e criar testes unitários cedo) para prevenir defeitos quando ainda são baratos.",
        keyConcepts: ["SDLC", "Shift-Left", "TDD / ATDD / BDD", "Test-First"],
        tutorExplanation:
          "Imagine uma linha do tempo da esquerda para a direita: à esquerda ficam requisitos e projeto; à direita fica produção. Fazer Shift-Left significa puxar testes e revisões para a esquerda, bem no começo. Já abordagens Test-First como TDD e BDD invertem a ordem clássica: você escreve o teste ou critério de comportamento antes mesmo de implementar a funcionalidade."
      },
      {
        subtitle: "DevOps, CI/CD e Retrospectivas",
        content:
          "Em ambientes **DevOps**, desenvolvimento, teste e operações colaboram via pipelines de **CI/CD**:\n- Testes automatizados de unidade, integração e regressão rodam a cada commit, gerando feedback rápido.\n- Infraestrutura como código e ambientes efêmeros aumentam a confiabilidade.\n\n**Retrospectivas** fecham iterações avaliando o que funcionou e o que melhorar no processo de desenvolvimento e de teste — unindo aprendizado contínuo com redução de defeitos futuros.",
        keyConcepts: ["DevOps", "CI/CD", "Feedback Rápido", "Retrospectivas"],
        tutorExplanation:
          "No DevOps, o teste não é um portão lento no final do mês, e sim um sensor contínuo dentro do pipeline de integração. Toda vez que alguém sobe código, testes automatizados validam em minutos. Mas atenção para uma armadilha da prova: automação contínua ajuda muito na regressão, porém não substitui teste exploratório nem planejamento estratégico."
      }
    ],
    examples: [
      {
        title: "Shift-Left no Refinamento de Sprint",
        description:
          "Durante o refinamento, o QA identifica uma regra contraditória de cancelamento na história de usuário antes do desenvolvimento começar, evitando dias de código retrabalhado."
      }
    ],
    quiz: [
      {
        question: "O que representa a prática 'Shift-Left' no contexto do SDLC?",
        options: [
          "Executar testes apenas após o deploy em produção.",
          "Realizar atividades de teste e revisão o mais cedo possível no ciclo de vida.",
          "Transferir toda a responsabilidade de QA para a equipe de suporte.",
          "Substituir testes automatizados por testes manuais."
        ],
        correctIndex: 1,
        explanation:
          "Shift-Left antecipa revisões e testes para fases iniciais do ciclo de vida para prevenir defeitos e reduzir custos."
      },
      {
        question: "Qual prática define critérios de aceitação executáveis antes da implementação em colaboração com negócio, dev e QA?",
        options: [
          "Teste de manutenção",
          "ATDD / BDD (abordagem Test-First)",
          "Inspeção pós-implantação",
          "Teste de recuperação"
        ],
        correctIndex: 1,
        explanation:
          "ATDD e BDD são abordagens Test-First que alinham comportamento esperado antes da codificação."
      },
      {
        question: "Qual é o papel das retrospectivas para as atividades de teste no CTFL v4.0.1?",
        options: [
          "Substituir a execução de testes de regressão.",
          "Identificar melhorias contínuas no processo, colaboração e eficácia dos testes.",
          "Punir membros por defeitos encontrados.",
          "Eliminar a documentação de testware."
        ],
        correctIndex: 1,
        explanation:
          "Retrospectivas analisam lições aprendidas da iteração para melhorar qualidade e eficiência do time."
      }
    ],
    flashcards: [
      {
        front: "O que significa Shift-Left no CTFL v4.0.1?",
        back: "Antecipar testes e revisões para fases iniciais do SDLC, reduzindo custos de correção e prevenindo defeitos."
      },
      {
        front: "Quais são as três abordagens Test-First citadas no Syllabus?",
        back: "TDD (Test-Driven Development), ATDD (Acceptance TDD) e BDD (Behavior-Driven Development)."
      }
    ]
  },

  "2.2 Níveis e Tipos de Teste": {
    title: "2.2 Níveis e Tipos de Teste",
    chapter: 2,
    sections: [
      {
        subtitle: "Os 5 Níveis de Teste do Syllabus v4.0.1",
        content:
          "Os **níveis de teste** organizam as atividades por escopo e objetivo:\n\n1. **Teste de Componente (Unidade)**: verifica módulos isolados (classes, funções).\n2. **Teste de Integração de Componentes**: testa interfaces e interações entre componentes internos.\n3. **Teste de Sistema**: avalia o comportamento ponta a ponta do sistema completo (funcional e não funcional).\n4. **Teste de Integração de Sistemas**: valida troca de dados e contratos entre o sistema e sistemas externos/APIs de terceiros.\n5. **Teste de Aceitação**: valida prontidão para uso pelo usuário ou negócio (UAT, operacional, contratual/regulatório, alfa/beta).",
        keyConcepts: ["Componente", "Integração de Componentes", "Sistema", "Integração de Sistemas", "Aceitação"],
        tutorExplanation:
          "Fique atento à diferença entre os dois níveis de integração, porque o CTFL 4.0.1 cobra bastante: Integração de Componentes verifica módulos conversando dentro do mesmo sistema, como o serviço de pedidos chamando o módulo de estoque. Já Integração de Sistemas testa o seu sistema conversando com sistemas externos, como um gateway de pagamento ou API dos Correios."
      },
      {
        subtitle: "Tipos de Teste (ISO/IEC 25010:2023) e Testes Relacionados a Mudanças",
        content:
          "Os **tipos de teste** agrupam testes por características avaliadas:\n- **Teste Funcional**: verifica *o que* o sistema faz.\n- **Teste Não Funcional**: verifica *quão bem* o sistema se comporta (desempenho, segurança, usabilidade, confiabilidade, compatibilidade, flexibilidade — alinhado à ISO/IEC 25010:2023).\n- **Teste de Caixa-Preta** vs. **Teste de Caixa-Branca**: baseado em especificações vs. estrutura interna.\n\n**Testes Relacionados a Mudanças**:\n- **Teste de Confirmação**: verifica que um defeito específico foi corrigido.\n- **Teste de Regressão**: garante que mudanças não quebraram partes que já funcionavam.",
        keyConcepts: ["Funcional vs. Não Funcional", "ISO/IEC 25010", "Confirmação", "Regressão"],
        tutorExplanation:
          "Um erro clássico de candidatos é pensar que teste não funcional só acontece no nível de sistema. Na verdade, qualquer tipo de teste pode ocorrer em qualquer nível: você pode testar desempenho já no nível de componente ou segurança na integração! E lembre sempre do par de testes após uma mudança: confirmação valida o bug corrigido; regressão garante que o resto não quebrou."
      }
    ],
    examples: [
      {
        title: "Integração de Sistemas com Gateway Pix",
        description:
          "Validar timeout, assinatura webhook e tratamento de erro HTTP 503 entre o e-commerce e o provedor externo de pagamentos caracteriza Teste de Integração de Sistemas."
      }
    ],
    quiz: [
      {
        question: "Qual nível de teste valida interfaces e contratos com APIs de terceiros ou outros sistemas independentes?",
        options: [
          "Teste de Componente",
          "Teste de Integração de Componentes",
          "Teste de Integração de Sistemas",
          "Teste de Aceitação Alfa"
        ],
        correctIndex: 2,
        explanation:
          "Teste de Integração de Sistemas avalia interações entre o sistema em teste e outros sistemas externos."
      },
      {
        question: "Quais são os dois tipos de teste relacionados a mudanças após uma correção no software?",
        options: [
          "Teste estático e teste exploratório",
          "Teste de confirmação e teste de regressão",
          "Teste alfa e teste beta",
          "Teste funcional e teste de usabilidade"
        ],
        correctIndex: 1,
        explanation:
          "Confirmação testa se o defeito foi corrigido; regressão verifica ausência de efeitos colaterais no restante do sistema."
      },
      {
        question: "Em quais níveis de teste podemos aplicar testes não funcionais como desempenho ou segurança?",
        options: [
          "Exclusivamente no Teste de Sistema.",
          "Em qualquer nível de teste (componente, integração, sistema ou aceitação), conforme o risco.",
          "Somente no Teste de Aceitação Beta.",
          "Apenas em testes estáticos."
        ],
        correctIndex: 1,
        explanation:
          "Tipos de teste são ortogonais aos níveis: testes funcionais, não funcionais e estruturais podem ocorrer em vários níveis."
      }
    ],
    flashcards: [
      {
        front: "Qual a diferença entre Teste Funcional e Teste Não Funcional?",
        back: "Funcional verifica O QUE o sistema faz; Não Funcional avalia QUÃO BEM ele opera (desempenho, segurança, usabilidade etc.)."
      },
      {
        front: "Qual a diferença entre Teste de Confirmação e Regressão?",
        back: "Confirmação valida a correção de um defeito específico; Regressão verifica se áreas inalteradas continuam funcionando."
      }
    ]
  },

  "2.3 Teste de Manutenção": {
    title: "2.3 Teste de Manutenção",
    chapter: 2,
    sections: [
      {
        subtitle: "Quando Ocorre e Quais São os Gatilhos de Manutenção",
        content:
          "O **teste de manutenção** ocorre depois que o sistema já foi implantado em produção e envolve tanto testar as alterações feitas quanto executar testes de regressão nas partes existentes.\n\nPrincipais gatilhos para manutenção:\n1. **Modificações**: melhorias planejadas, correções emergenciais (*hotfixes*) ou mudanças regulatórias.\n2. **Migração**: mudança de plataforma operacional, banco de dados ou infraestrutura em nuvem.\n3. **Aposentadoria (Retirement)**: desativação de um sistema ou funcionalidade, exigindo testar migração e arquivamento de dados históricos.",
        keyConcepts: ["Modificação", "Migração", "Aposentadoria (Retirement)", "Escopo de Regressão"],
        tutorExplanation:
          "Muitos acham que teste de manutenção é só corrigir bug em produção, mas o Syllabus traz três gatilhos claros: modificar funcionalidades, migrar de ambiente como trocar de banco de dados, e até aposentar um sistema legado! Quando um sistema vai sair do ar, você precisa testar se os dados arquivados continuam legíveis para auditoria."
      },
      {
        subtitle: "Análise de Impacto na Manutenção",
        content:
          "Como retestar o sistema inteiro a cada pequena mudança costuma ser inviável, a **análise de impacto** avalia quais partes foram afetadas para definir o escopo ideal de regressão.\n\nFatores que dificultam a análise de impacto:\n- Especificações desatualizadas ou inexistentes;\n- Ausência de matriz de rastreabilidade entre requisitos e testes;\n- Baixa cobertura de testes automatizados de regressão.\n\nQuanto melhor a documentação e a rastreabilidade, menor o custo e o risco do teste de manutenção.",
        keyConcepts: ["Análise de Impacto", "Rastreabilidade", "Regressão Direcionada"],
        tutorExplanation:
          "Pense na análise de impacto como um mapa de calor após mexer em uma parede da casa: você precisa saber quais canos e fios passam por ali para testar só o que pode ser afetado sem demolir o prédio inteiro. Se o sistema não tem rastreabilidade nem documentação atualizada, a análise de impacto fica lenta e arriscada."
      }
    ],
    examples: [
      {
        title: "Migração de Banco de Dados em Produção",
        description:
          "Ao migrar o sistema financeiro de PostgreSQL 12 para 16, o teste de manutenção inclui scripts de conversão de dados, integridade referencial e regressão dos relatórios críticos."
      }
    ],
    quiz: [
      {
        question: "Quais são os três principais gatilhos para o teste de manutenção segundo o CTFL v4.0.1?",
        options: [
          "Planejamento, análise e execução.",
          "Modificações, migração e aposentadoria (retirement) do sistema.",
          "Inspeção, walkthrough e revisão técnica.",
          "TDD, BDD e ATDD."
        ],
        correctIndex: 1,
        explanation:
          "Manutenção é disparada por modificações (correções/melhorias), migração de plataforma/dados ou aposentadoria do sistema."
      },
      {
        question: "Para que serve a análise de impacto no teste de manutenção?",
        options: [
          "Calcular o salário da equipe de suporte.",
          "Determinar quais áreas do sistema e casos de regressão foram afetados por uma mudança.",
          "Substituir todos os testes funcionais por teste estático.",
          "Eliminar a necessidade de aprovar mudanças em produção."
        ],
        correctIndex: 1,
        explanation:
          "A análise de impacto define o escopo adequado de testes de confirmação e regressão após uma mudança."
      },
      {
        question: "Na aposentadoria (retirement) de um sistema antigo, o que deve ser testado?",
        options: [
          "Apenas o layout da nova tela de login.",
          "Procedimentos de migração de dados, arquivamento e recuperação de registros históricos.",
          "Apenas testes unitários de componentes descartados.",
          "Nada, pois o sistema não será mais usado."
        ],
        correctIndex: 1,
        explanation:
          "Quando um sistema é aposentado, dados precisam ser migrados ou arquivados de forma segura e auditável."
      }
    ],
    flashcards: [
      {
        front: "Quais os 3 gatilhos do Teste de Manutenção?",
        back: "1) Modificações (correções/melhorias); 2) Migração (plataforma/dados); 3) Aposentadoria (arquivamento/desativação)."
      },
      {
        front: "O que dificulta a Análise de Impacto na manutenção?",
        back: "Especificações desatualizadas, falta de rastreabilidade e baixa automação de regressão."
      }
    ]
  },

  "3.1 Fundamentos do Teste Estático": {
    title: "3.1 Fundamentos do Teste Estático",
    chapter: 3,
    sections: [
      {
        subtitle: "O que Pode Ser Avaliado sem Execução",
        content:
          "No **teste estático**, os produtos de trabalho são examinados manualmente (**revisões**) ou com apoio de ferramentas (**análise estática**) **sem executar o software**.\n\nQuase qualquer produto de trabalho pode ser testado estaticamente: épicos, user stories, especificações de requisitos, arquitetura, código-fonte, planos/casos de teste, contratos e manuais de usuário.\n\nDiferente do teste dinâmico (que observa *falhas*), o teste estático encontra **defeitos diretamente** (como requisitos ambíguos, variáveis não inicializadas ou lacunas de segurança).",
        keyConcepts: ["Sem Execução", "Revisões", "Análise Estática", "Detecção Direta de Defeitos"],
        tutorExplanation:
          "Guarde uma diferença fundamental que sempre cai no exame: teste dinâmico roda o software e observa falhas para depois achar o defeito; já o teste estático aponta o defeito diretamente no documento ou no código antes mesmo de compilar ou rodar! E quase tudo que pode ser lido ou analisado por ferramenta serve para teste estático, não apenas código."
      },
      {
        subtitle: "Valor e Diferenças Frente ao Teste Dinâmico",
        content:
          "Benefícios principais do teste estático:\n- Detecta defeitos cedo (antes da codificação/execução), reduzindo drasticamente o custo de correção;\n- Identifica problemas difíceis de achar rodando o sistema (código morto, desvios de padrão, inconsistências em requisitos);\n- Melhora a compreensão compartilhada e a qualidade da comunicação da equipe.\n\n**Complementaridade**: teste estático e dinâmico se complementam e não se substituem.",
        keyConcepts: ["Redução de Custo", "Complementaridade", "Código Morto", "Requisitos Ambíguos"],
        tutorExplanation:
          "Pense em revisar a planta de uma casa antes de erguer as paredes: corrigir uma porta no papel custa uma borrachada; derrubar a parede pronta custa caro. Além disso, análise estática com ferramentas de linter ou SAST pega variáveis não usadas e falhas de segurança em segundos, coisas que talvez nunca aparecessem em um teste manual."
      }
    ],
    examples: [
      {
        title: "Análise Estática em Pipeline (SAST / Linter)",
        description:
          "Antes do build, uma ferramenta de análise estática detecta consulta SQL concatenada vulnerável a SQL Injection e código inacessível sem executar a aplicação."
      }
    ],
    quiz: [
      {
        question: "Qual das afirmações sobre Teste Estático no CTFL v4.0.1 está CORRETA?",
        options: [
          "Requer a execução do software em ambiente de homologação.",
          "Detecta defeitos diretamente em produtos de trabalho sem executá-los.",
          "Só pode ser aplicado em código-fonte compilável.",
          "Substitui completamente o teste de regressão dinâmico."
        ],
        correctIndex: 1,
        explanation:
          "Teste estático avalia produtos de trabalho (documentos, histórias, código, testes) sem execução, encontrando defeitos diretamente."
      },
      {
        question: "Qual defeito é especialmente bem detectado por teste estático, mas difícil de achar apenas em teste dinâmico?",
        options: [
          "Lentidão sob pico de 5.000 usuários simultâneos.",
          "Requisito ambíguo na user story e código inalcançável (código morto).",
          "Incompatibilidade visual em navegador específico.",
          "Queda de conexão com servidor externo."
        ],
        correctIndex: 1,
        explanation:
          "Revisões de requisitos e análise estática identificam ambiguidades e código morto antes mesmo da execução."
      },
      {
        question: "Qual afirmação compara corretamente Teste Estático e Teste Dinâmico?",
        options: [
          "São mutuamente exclusivos.",
          "São complementares: o estático encontra defeitos diretamente; o dinâmico aciona falhas ao executar.",
          "O estático só encontra falhas visuais.",
          "O dinâmico é sempre mais barato em fases iniciais."
        ],
        correctIndex: 1,
        explanation:
          "Ambos se complementam e encontram tipos diferentes de problemas ao longo do ciclo de vida."
      }
    ],
    flashcards: [
      {
        front: "Qual a diferença entre o que o Teste Estático e o Dinâmico encontram?",
        back: "O Teste Estático encontra defeitos diretamente nos produtos de trabalho; o Dinâmico aciona falhas causadas por defeitos."
      },
      {
        front: "Que tipos de artefatos podem passar por Teste Estático?",
        back: "Requisitos, user stories, arquitetura, código-fonte, planos/casos de teste e documentação de usuário."
      }
    ]
  },

  "3.2 Processo de Feedback e Revisão": {
    title: "3.2 Processo de Feedback e Revisão",
    chapter: 3,
    sections: [
      {
        subtitle: "Processo de Revisão e Papéis Envolvidos",
        content:
          "Um processo formal de revisão segue cinco atividades: **Planejamento**, **Início da Revisão**, **Revisão Individual**, **Comunicação e Análise (Reunião)** e **Correção e Relato**.\n\nPapéis principais no CTFL v4.0.1:\n- **Gerente**: decide o que revisar e aloca tempo/recursos.\n- **Autor**: cria e corrige o produto de trabalho.\n- **Moderador (Facilitador)**: conduz a reunião garantindo ambiente produtivo.\n- **Escriba (Relator)**: registra defeitos e decisões encontradas.\n- **Revisor**: analisa o artefato buscando defeitos.\n- **Líder de Revisão**: assume responsabilidade geral pela revisão.",
        keyConcepts: ["5 Atividades de Revisão", "Moderador", "Escriba", "Autor", "Líder de Revisão"],
        tutorExplanation:
          "Para não misturar os papéis na hora da prova, associe cada um a uma função prática: o Autor escreveu o documento e vai corrigi-lo; o Moderador organiza a conversa para não virar discussão improdutiva; o Escriba anota cada defeito encontrado; e os Revisores fazem o pente-fino antes da reunião. O Gerente garante que o time tenha tempo na agenda."
      },
      {
        subtitle: "Tipos de Revisão e Fatores de Sucesso",
        content:
          "Os quatro principais tipos de revisão variam da menor à maior formalidade:\n1. **Revisão Informal**: sem processo definido (ex.: revisão por pares rápida para detectar erros óbvios).\n2. **Walkthrough**: liderada pelo **autor** para explicar o artefato, obter feedback e alinhar entendimento.\n3. **Revisão Técnica**: liderada por **moderador**, foco em consenso técnico com especialistas.\n4. **Inspeção**: o tipo **mais formal**, usa regras, checklists, métricas, critérios de entrada/saída e moderador distinto do autor.\n\n**Fator humano essencial**: revisar o *produto*, nunca atacar o *autor*.",
        keyConcepts: ["Revisão Informal", "Walkthrough", "Revisão Técnica", "Inspeção Formal"],
        tutorExplanation:
          "Duas dicas certeiras de prova sobre os tipos de revisão: se a questão disser que o autor conduz a sessão apresentando o documento passo a passo para a equipe entender e opinar, a resposta é Walkthrough! Já se mencionar checklists, métricas formais, critérios rígidos de entrada e saída e o moderador não podendo ser o autor, é Inspeção."
      }
    ],
    examples: [
      {
        title: "Inspeção de Requisitos Regulatórios",
        description:
          "Um banco realiza Inspeção formal com checklist de conformidade LGPD sobre a especificação de pagamentos antes de liberar o épico para desenvolvimento."
      }
    ],
    quiz: [
      {
        question: "Qual tipo de revisão é normalmente conduzido pelo próprio AUTOR para alinhar entendimento e colher feedback?",
        options: [
          "Inspeção",
          "Walkthrough",
          "Análise estática automatizada",
          "Auditoria externa"
        ],
        correctIndex: 1,
        explanation:
          "No Walkthrough, o autor conduz a revisão apresentando o produto de trabalho aos participantes."
      },
      {
        question: "Qual é o tipo de revisão mais formal, caracterizado por checklists, métricas, critérios de entrada/saída e papéis bem definidos?",
        options: [
          "Revisão Informal",
          "Walkthrough",
          "Inspeção",
          "Pair Programming"
        ],
        correctIndex: 2,
        explanation:
          "A Inspeção é o processo mais formal de revisão, apoiado por métricas, checklists e regras rigorosas."
      },
      {
        question: "Qual é a função do Moderador (Facilitador) em uma revisão?",
        options: [
          "Escrever o código corrigido no lugar do autor.",
          "Garantir o andamento eficaz da reunião de revisão e mediar discussões.",
          "Apenas aprovar orçamento anual do projeto.",
          "Executar testes de carga em produção."
        ],
        correctIndex: 1,
        explanation:
          "O moderador conduz a reunião de forma construtiva e garante que os objetivos da revisão sejam cumpridos."
      }
    ],
    flashcards: [
      {
        front: "Quem conduz um Walkthrough vs. uma Inspeção?",
        back: "Walkthrough é conduzido pelo Autor; Inspeção é conduzida por um Moderador treinado (distinto do autor)."
      },
      {
        front: "Quais são as 5 atividades do processo de revisão?",
        back: "Planejamento, Início da Revisão, Revisão Individual, Comunicação e Análise, e Correção e Relato."
      }
    ]
  }
};
