export type HelpScreenId =
  | 'dashboard'
  | 'modules'
  | 'active-lesson'
  | 'flashcards'
  | 'simulados'
  | 'planner'
  | 'notes'
  | 'settings';

export interface HelpOptionItem {
  name: string;
  description: string;
  tip?: string;
}

export interface HelpSection {
  title: string;
  summary: string;
  items: HelpOptionItem[];
}

export interface ScreenHelpGuide {
  id: HelpScreenId;
  screenLabel: string;
  title: string;
  overview: string;
  sections: HelpSection[];
}

export const SCREEN_HELP_GUIDES: Record<HelpScreenId, ScreenHelpGuide> = {
  dashboard: {
    id: 'dashboard',
    screenLabel: 'Dashboard',
    title: 'Visão Geral e Métricas de Prontidão',
    overview:
      'Reúne seus indicadores reais de preparo para o exame ISTQB CTFL 4.0.1, calculados a partir das lições concluídas, flashcards dominados e notas em simulados.',
    sections: [
      {
        title: 'Indicadores Principais (KPIs)',
        summary: 'Os quatro cartões no topo medem sua evolução quantitativa:',
        items: [
          {
            name: 'Lições Concluídas',
            description:
              'Mostra quantas das 22 lições oficiais do Syllabus 4.0.1 já foram finalizadas. Cada lição concluída soma até 60 pontos no índice de prontidão.',
          },
          {
            name: 'Cards Dominados',
            description:
              'Conta os flashcards que já atingiram 2 ou mais acertos consecutivos na repetição espaçada (SM-2). Contribui com até 15 pontos na prontidão.',
          },
          {
            name: 'Média de Acerto',
            description:
              'Média percentual acumulada de todos os simulados finalizados. Contribui com até 25 pontos na prontidão estimada.',
          },
          {
            name: 'Prontidão Estimada (Meta >= 65%)',
            description:
              'Combina lições (60%), desempenho em simulados (25%) e domínio de flashcards (15%) para estimar sua preparação frente à nota mínima de aprovação (65%).',
          },
        ],
      },
      {
        title: 'Gráficos, Mapa e Atalhos do Topo',
        summary: 'Diagnóstico visual por capítulo e avisos rápidos:',
        items: [
          {
            name: 'Domínio por Área e Mapa do Syllabus',
            description:
              'O gráfico radar compara o equilíbrio entre os 6 capítulos e destaca o capítulo mais forte e o que precisa de reforço.',
          },
          {
            name: 'Consistência Semanal',
            description:
              'Exibe a atividade de estudo (lições e simulados) versus revisões de flashcards ao longo dos dias da semana atual.',
          },
          {
            name: 'Indicadores de Lembretes e Cards Pendentes',
            description:
              'Os atalhos no canto superior direito mostram quantos flashcards aguardam revisão e quantos lembretes estão pendentes ou atrasados; clique no aviso de lembretes para abrir diretamente Caderno > Lembretes.',
          },
        ],
      },
    ],
  },
  modules: {
    id: 'modules',
    screenLabel: 'Módulos',
    title: 'Trilha Oficial CTFL 4.0.1 e Conteúdo Personalizado',
    overview:
      'Organiza as 22 lições dos 6 capítulos oficiais do Syllabus 4.0.1 e permite gerar aulas inéditas a partir de textos ou PDFs enviados por você.',
    sections: [
      {
        title: 'Navegação e Filtros do Currículo',
        summary: 'Como explorar capítulos e acompanhar conclusões:',
        items: [
          {
            name: 'Filtro por Capítulo (Todos / Cap. 1 a Cap. 6)',
            description:
              'Filtra instantaneamente a grade para focar em apenas um capítulo do Syllabus ou visualizar todos os 6 capítulos juntos.',
          },
          {
            name: 'Cartões de Lição',
            description:
              'Clique em qualquer lição para abrir a aula completa. Lições já finalizadas ficam marcadas em verde para facilitar a revisão.',
          },
          {
            name: 'Prova do Módulo',
            description:
              'Quando todas as lições de um capítulo são concluídas, o botão "Prova do Módulo" é liberado no cabeçalho do capítulo para testar o conteúdo específico.',
          },
        ],
      },
      {
        title: 'Gerar Aula / PDF (Conteúdo Personalizado)',
        summary: 'Painel lateral recolhível para criar materiais extras:',
        items: [
          {
            name: 'Botão "Gerar Aula / PDF"',
            description:
              'Abre ou recolhe o painel lateral de criação de aulas personalizadas sobre temas livres, trechos colados ou PDFs.',
            tip: 'No modo offline sem provedor configurado, todas as 22 lições oficiais e o FAQ funcionam normalmente sem custo de API.',
          },
        ],
      },
    ],
  },
  'active-lesson': {
    id: 'active-lesson',
    screenLabel: 'Lição Ativa',
    title: 'Estudo Guiado, Tutor em Voz e Notas na Aula',
    overview:
      'Ambiente dividido entre a leitura estruturada por seções à esquerda e o painel interativo (Mentor IA/Offline e Notas da Lição) à direita.',
    sections: [
      {
        title: 'Controles do Explicador em Voz (Barra da Aula)',
        summary: 'Configure como o sistema lê e explica cada seção em voz alta:',
        items: [
          {
            name: 'Auto explicar (Ligado / Desligado)',
            description:
              'Preferência persistida no SQLite. Quando ligada, ao abrir a lição ou avançar de seção, a narração inicia automaticamente conforme o modo selecionado.',
          },
          {
            name: 'Modo de Narração (Só ler / Só explicar / Ler e explicar)',
            description:
              '"Só ler" lê o texto exibido na seção; "Só explicar" narra uma explicação didática e exemplos práticos; "Ler e explicar" faz a leitura seguida da explicação detalhada.',
          },
          {
            name: 'Ouvir seção / Explicar em voz / Parar',
            description:
              'Permite acionar sob demanda apenas a leitura do texto, apenas a explicação didática ou interromper imediatamente o áudio em andamento.',
          },
        ],
      },
      {
        title: 'Painel Direito: Mentor e Notas',
        summary: 'Alterne entre tirar dúvidas e registrar resumos sem sair da lição:',
        items: [
          {
            name: 'Aba Mentor (IA / Offline)',
            description:
              'Responde perguntas contextuais usando a seção atual, a base oficial offline (FAQ + currículo) ou o provedor de IA ativo. O botão "Auto-voz" faz o Mentor narrar automaticamente todas as novas respostas.',
          },
          {
            name: 'Salvar nota / Virar card (nas respostas do Mentor)',
            description:
              'Cada resposta do Mentor possui botões rápidos para salvar o conteúdo como anotação vinculada à lição ou converter diretamente em um flashcard SM-2.',
          },
          {
            name: 'Aba Notas',
            description:
              'Permite escrever anotações rápidas vinculadas à lição e seção atuais, visualizar notas já salvas deste tópico e transformar qualquer nota em flashcard.',
          },
          {
            name: 'Anterior / Próxima seção / Concluir Lição',
            description:
              'Avança pelas seções da aula. Na última seção, "Concluir Lição" marca o tópico como concluído no Dashboard e gera os flashcards automáticos da aula.',
          },
        ],
      },
    ],
  },
  flashcards: {
    id: 'flashcards',
    screenLabel: 'Flashcards',
    title: 'Revisão Espaçada (SM-2) e Cards Manuais',
    overview:
      'Utiliza o algoritmo SuperMemo-2 para apresentar cada cartão exatamente no momento ideal antes do esquecimento, aceitando cards automáticos e manuais.',
    sections: [
      {
        title: 'Fluxo de Revisão e Botões de Avaliação',
        summary: 'Clique no card para revelar o verso e escolha seu nível de lembrança:',
        items: [
          {
            name: 'Errei (Reseta o intervalo)',
            description:
              'Zera as repetições consecutivas e agenda o card para revisão no próximo ciclo curto (1 dia), reforçando o conceito que falhou.',
          },
          {
            name: 'Difícil / Bom / Fácil',
            description:
              'Ajustam o fator de facilidade (Ease Factor) e multiplicam o intervalo em dias conforme sua confiança na resposta.',
          },
        ],
      },
      {
        title: 'Criação Manual de Flashcards',
        summary: 'Adicione seus próprios cartões a qualquer momento:',
        items: [
          {
            name: 'Botão "+ Novo Card" / "+ Novo Flashcard Manual"',
            description:
              'Abre o formulário para cadastrar Frente (pergunta ou termo), Verso (resposta ou definição) e capítulo/lição opcional, inserindo o card direto na fila SM-2.',
            tip: 'Você também pode converter anotações do Caderno ou respostas do Mentor em flashcards com 1 clique.',
          },
        ],
      },
    ],
  },
  simulados: {
    id: 'simulados',
    screenLabel: 'Simulados',
    title: 'Simulados Cronometrados no Padrão ISTQB',
    overview:
      'Treina resolução de questões K1, K2 e K3 com cronômetro de 60 minutos, gabarito comentado questão a questão e registro automático nas métricas.',
    sections: [
      {
        title: 'Controles Durante e Após a Prova',
        summary: 'Como realizar o exame e revisar seus erros:',
        items: [
          {
            name: 'Cronômetro (60:00)',
            description:
              'Contagem regressiva oficial para simular pressão de prova. Ao zerar o tempo, o simulado é encerrado e corrigido automaticamente.',
          },
          {
            name: 'Navegação e Alternativas',
            description:
              'Selecione uma alternativa por questão e avance livremente. Você pode finalizar a qualquer momento para conferir o aproveitamento.',
          },
          {
            name: 'Revisão Comentada e Histórico',
            description:
              'Ao concluir, veja sua porcentagem (meta oficial de 65%) e a justificativa detalhada de cada alternativa. O resultado atualiza a Média de Acerto no Dashboard.',
          },
        ],
      },
    ],
  },
  planner: {
    id: 'planner',
    screenLabel: 'Cronograma',
    title: 'Prioridades Diárias, Lembretes e Ritmo',
    overview:
      'Organiza automaticamente o que você deve fazer hoje com base em flashcards vencidos, lembretes pessoais e próxima lição pendente.',
    sections: [
      {
        title: 'Blocos de Ação e Acompanhamento',
        summary: 'Cada item no Cronograma leva diretamente à ação correspondente:',
        items: [
          {
            name: 'Revisão Espaçada Pendente',
            description:
              'Aparece em destaque quando há flashcards vencidos hoje. Clique para ir direto à fila de revisão.',
          },
          {
            name: 'Lembretes de Estudo',
            description:
              'Lista suas metas cadastradas no Caderno com prazo (Atrasado, Para hoje, Agendado). Você pode marcar como concluído ali mesmo ou clicar em "Estudar" para abrir a lição vinculada.',
          },
          {
            name: 'Próxima Lição Sugerida e Simulado Rápido',
            description:
              'Sugere a próxima lição sequencial do Syllabus 4.0.1 e oferece acesso rápido a um simulado misto K1–K3.',
          },
          {
            name: 'Diagnóstico de Ritmo e Mapa de Consistência',
            description:
              'Mostra a cobertura percentual do currículo e a matriz visual de constância nos últimos 35 dias.',
          },
        ],
      },
    ],
  },
  notes: {
    id: 'notes',
    screenLabel: 'Caderno',
    title: 'Anotações, Rascunho Livre e Lembretes',
    overview:
      'Central de escrita pessoal salva no SQLite local para consolidar fórmulas, resumos por lição e metas de estudo com prazos.',
    sections: [
      {
        title: '1. Aba Anotações',
        summary: 'Caderno organizado por capítulo ou tema livre:',
        items: [
          {
            name: 'Busca e Filtro por Capítulo',
            description:
              'Pesquise por título, conteúdo ou tema da lição e filtre por "Todas", "Gerais" ou qualquer um dos 6 capítulos.',
          },
          {
            name: 'Editor e Vínculo com Lição',
            description:
              'Crie ou edite notas com título, lição opcional e texto livre. Notas vinculadas exibem um atalho para abrir a lição correspondente.',
          },
          {
            name: 'Virar Flashcard',
            description:
              'Converte a anotação selecionada em um flashcard SM-2 pré-preenchido (Frente = título, Verso = conteúdo), editável antes de salvar.',
          },
        ],
      },
      {
        title: '2. Aba Rascunho Livre',
        summary: 'Bloco rápido sem fricção para fórmulas e anotações de estudo:',
        items: [
          {
            name: 'Salvamento Automático (Autosave)',
            description:
              'Tudo o que você digita é salvo automaticamente no SQLite após breve pausa ou imediatamente pelo botão "Salvar agora".',
          },
          {
            name: 'Copiar para Anotação',
            description:
              'Transforma o rascunho atual em uma anotação estruturada na aba Anotações quando quiser organizar e arquivar o texto.',
          },
        ],
      },
      {
        title: '3. Aba Lembretes',
        summary: 'Checklist pessoal integrado ao Dashboard e Cronograma:',
        items: [
          {
            name: 'Novo Lembrete (Título, Lição e Data Alvo)',
            description:
              'Crie metas com data opcional e lição opcional. O sistema sinaliza automaticamente o estado com ícone e texto: Atrasado, Para hoje, Agendado ou Concluído.',
          },
          {
            name: 'Filtros Pendentes / Todos e Ações Rápidas',
            description:
              'Alterne entre ver apenas tarefas pendentes ou o histórico completo, marque como concluído, pule direto para a lição ou exclua o registro.',
          },
        ],
      },
    ],
  },
  settings: {
    id: 'settings',
    screenLabel: 'Configurações',
    title: 'Guia Detalhado das Configurações',
    overview:
      'Aqui você controla o motor de IA (online ou local), o cofre seguro de chaves no .env, os PDFs da Base de Conhecimento (RAG) e todas as opções de voz em português.',
    sections: [
      {
        title: 'Aba 1 · Provedor & IA',
        summary: 'Configure qual inteligência artificial gera aulas inéditas, respostas online e simulados personalizados:',
        items: [
          {
            name: 'Provedor Ativo (Cérebro): gemini / openai / openrouter / custom / ollama / local',
            description:
              'Alterna entre APIs em nuvem (Gemini, OpenAI, OpenRouter, provedor compatível OpenAI) e execução 100% local (Ollama ou modelo GGUF via llama.cpp). Cada provedor guarda seu próprio perfil de URL e modelo no SQLite.',
          },
          {
            name: 'Base URL (API)',
            description:
              'Endereço da API do provedor. Para Gemini oficial, deixe vazio para usar o SDK padrão; para Ollama local, use http://localhost:11434; para provedores customizados/LM Studio, informe o endpoint /v1.',
          },
          {
            name: 'Modelo Selecionado e Carregar Modelos Disponíveis',
            description:
              'Escolha um dos presets recomendados (no Gemini) ou clique em "Carregar Modelos Disponíveis" para consultar os modelos da Base URL configurada (ideal para Ollama e servidores locais).',
          },
          {
            name: 'Modo "local" (llama.cpp / GGUF)',
            description:
              'Permite selecionar um arquivo .gguf salvo localmente ou baixar o modelo recomendado Qwen 2.5 1.5B, ajustando quantidade de threads de CPU e camadas de GPU.',
          },
          {
            name: 'Salvar Provedor Ativo / Resetar Padrão',
            description:
              'Grava a escolha de provedor, URL e modelo no banco SQLite local. "Resetar Padrão" restaura os valores iniciais recomendados.',
          },
          {
            name: 'Cofre Multi-Provedores (.env)',
            description:
              'Permite gravar simultaneamente GEMINI_API_KEY, OPENAI_API_KEY, OPENROUTER_API_KEY e CUSTOM_AI_API_KEY direto no arquivo .env do servidor — nada fica salvo no navegador. Use "Reler .env" após editar o arquivo manualmente ou a lixeira para remover uma chave.',
            tip: 'Mesmo sem nenhuma chave no .env, o sistema funciona em Modo Offline com todas as 22 lições, simulados e tutor local.',
          },
        ],
      },
      {
        title: 'Aba 2 · Knowledge Base (RAG Local)',
        summary: 'Gerencie os documentos indexados que fundamentam respostas e aulas:',
        items: [
          {
            name: 'Subir PDF',
            description:
              'Extrai o texto de apostilas, resumos ou simulados em PDF e indexa localmente no SQLite para que o RAG encontre trechos exatos ao responder dúvidas ou gerar aulas.',
          },
          {
            name: 'Documentos Oficiais vs. Upload',
            description:
              'Materiais marcados como "Syllabus/Oficial" vêm protegidos contra exclusão para preservar a base do exame. PDFs enviados por você podem ser visualizados (ícone de olho) ou excluídos a qualquer momento.',
          },
          {
            name: 'Pesquisar na Base de Conhecimento',
            description:
              'Filtra instantaneamente por título ou conteúdo dentro dos documentos cadastrados.',
          },
        ],
      },
      {
        title: 'Aba 3 · Voz & Áudio (TTS pt-BR)',
        summary: 'Defina a voz principal, backup offline, velocidade e volume da leitura em aula:',
        items: [
          {
            name: 'Testar Voz / Parar Teste',
            description:
              'Reproduz imediatamente uma frase de exemplo usando a voz principal, velocidade e volume selecionados.',
          },
          {
            name: '1. Voz Principal (Online / Kokoro 82M / Piper TTS)',
            description:
              '"Online (Navegador)" usa vozes naturais de alta qualidade disponíveis no navegador (ex.: Thalita Online pt-BR). "Kokoro 82M (Local)" (~92 MB) e "Piper TTS (Local)" (~63 MB) rodam localmente sem internet após o cache.',
          },
          {
            name: '2. Fallback Automático (Somente Modelo Local)',
            description:
              'Entra em ação automaticamente se a voz online falhar ou estiver sem conexão. Escolha entre Kokoro 82M, Piper TTS ou Desativado.',
          },
          {
            name: 'Pré-carregar / Pré-baixar Voz e Limpar Cache',
            description:
              'Permite baixar antecipadamente os arquivos neurais da voz local para o navegador ou liberar espaço removendo o cache armazenado.',
          },
          {
            name: 'Velocidade da Leitura (0.5x a 2.0x) e Volume Mestre (0% a 100%)',
            description:
              'Controles deslizantes salvos no SQLite que ajustam o ritmo da fala e o volume geral tanto nas lições quanto na narração automática do Mentor.',
          },
        ],
      },
    ],
  },
};
