# Levantamento e plano de refinamento — CTFL Study Mentor

## 1. Propósito e limites

O CTFL Study Mentor deve ajudar uma pessoa a estudar para a certificação ISTQB CTFL: apresentar conteúdo coerente com a versão escolhida do syllabus, identificar lacunas, apoiar revisões e oferecer exercícios com feedback. O histórico, as anotações e as configurações pertencem ao usuário e devem continuar disponíveis após atualizações do aplicativo e do conteúdo.

O aplicativo deve ser utilizável localmente, inclusive sem internet para o conteúdo e os exercícios disponíveis offline. IA e vozes neurais locais são recursos opcionais que dependem de modelos previamente instalados; provedores online dependem de rede e configuração. Resultados de exercícios e indicadores internos são estimativas de estudo, não garantias de aprovação nem resultados oficiais da ISTQB.

**Escopo deste documento:** diagnóstico do estado atual e proposta de evolução; não representa funcionalidades implementadas. A análise foi feita sobre o código local e a estrutura do banco existente. Não foram alterados dados ou código nesta etapa.

## 2. Situação atual

### 2.1 Conteúdo e funcionalidades

- O currículo declarado em `src/constants.ts` é CTFL 4.0.1, com seis módulos e 22 lições. As lições e questões offline estão em `src/data/offlineSyllabus.ts` e nos arquivos de currículo offline. O syllabus, textos da interface e prompts contêm referências à versão em mais de um lugar.
- O app oferece aulas, quizzes, tutor, flashcards com repetição espaçada, simulados, notas, lembretes e configurações de voz e IA.
- O banco de questões offline contém dez questões; a tela de simulados usa o banco offline por padrão (`src/components/study/ExamView.tsx:43`, `src/lib/gemini.ts:150`, `src/data/offlineSyllabus.ts:21`). Não há evidência de seleção adaptativa pelo desempenho no fluxo atual. O resultado não deve ser apresentado como equivalente a um exame oficial completo.
- A revisão de um simulado mostra respostas e explicações, mas a persistência atual guarda agregados, não o histórico individual de questões e respostas. Dados que nunca foram registrados não podem ser reconstruídos depois.

### 2.2 Banco existente

O servidor utiliza SQLite via `sql.js`, com `mentor_ctfl.db` relativo ao diretório de execução (`src/db/database.ts:68-75`). O arquivo `.db` é ignorado pelo Git. O banco é criado automaticamente e contém:

| Tabela | Uso atual | Classificação desejada |
| --- | --- | --- |
| `progress` | Um JSON com conclusões, agregados e atividade | Dados do usuário |
| `flashcards` | Cartões e estado de repetição em JSON | Dados do usuário |
| `interactions` | Perguntas e respostas do tutor | Dados do usuário |
| `knowledge_base` | Conteúdo inicial e documentos importados | Misto: oficial e usuário |
| `app_settings` | Perfil local e preferências | Dados do usuário |
| `lesson_cache` | Lições iniciais e conteúdos/scripts gerados | Misto: oficial, cache e usuário |
| `study_notes` | Anotações e rascunho | Dados do usuário |
| `study_reminders` | Lembretes | Dados do usuário |

Na inspeção desta máquina havia seis registros de conhecimento oficial, 22 lições em cache e zero registros nas demais tabelas. Isso é apenas um retrato local: outras instalações podem conter dados importantes em qualquer uma dessas tabelas. Não se deve assumir que um banco existente está vazio.

### 2.3 Persistência e inicialização

- `sql.js` mantém uma cópia em memória; o wrapper exporta o banco inteiro a cada `run` e `exec`, inclusive nos `INSERT OR IGNORE` do seed (`src/db/database.ts:38-65`, `server.ts:779-805`). A existência de um arquivo atualizado não evita essas exportações no código atual.
- Falhas ao salvar são apenas registradas; uma operação pode parecer bem-sucedida mesmo sem persistência. Escrita direta do arquivo e dois processos com cópias independentes aumentam o risco de corrupção ou perda de alterações.
- `CREATE TABLE IF NOT EXISTS` cria tabelas, mas não evolui colunas de uma instalação antiga. Não existe histórico de migrations. Uma falha no seed é registrada e o servidor continua iniciando (`server.ts:1083-1089`).
- O seed não atualiza registros oficiais já existentes; o cache tem prioridade sobre a aula curada (`src/lib/gemini.ts:47-67`). Alterar uma lição no código, por si só, pode não atualizá-la no aplicativo já instalado.
- O progresso é lido, mesclado e salvo como JSON no cliente (`src/services/storeService.ts:24-43`). Uma falha de leitura ou gravações concorrentes podem resultar em dados incompletos ou sobrescritos.

### 2.4 Identidade e métricas

- Conclusões e outras associações usam títulos de lições ou seções; o cache usa título normalizado. Mudanças de título podem desvincular progresso, notas e conteúdo. Alguns flashcards recebem o identificador genérico `generated`, sem permitir recuperar com segurança sua lição original (`src/App.tsx:176`).
- A prontidão combina conclusões, média de simulados e cartões (`src/services/storeService.ts:14-21`). O painel calcula o chamado domínio de área pela proporção de lições concluídas, não pelo desempenho em questões (`src/components/dashboard/Overview.tsx:70-82`). Atividades usam valores estimados, não tempo efetivamente medido.
- Os resultados antigos contêm agregados; não é possível inferir tentativas, respostas individuais ou timestamps históricos ausentes. Esses agregados devem ser preservados e identificados como dados legados.

## 3. Arquitetura recomendada

### 3.1 Conteúdo distribuído separado dos dados pessoais

Recomendação: manter o conteúdo oficial/curado em arquivos versionados do projeto, carregados em memória, e usar **um SQLite gravável para dados do usuário**. Assim um clone não precisa conter banco pronto e o conteúdo pode ser atualizado junto com uma versão do app. Uma base de conteúdo separada e somente leitura pode ser considerada se o volume, a busca ou a distribuição independente justificarem; não é necessária para os volumes atuais.

O banco do usuário mantém documentos importados, lições e explicações geradas, configurações, progresso, resultados, notas, lembretes e SRS. A consulta para o tutor reúne o conteúdo distribuído e as fontes pessoais com origem explícita; não rotular upload como conteúdo oficial. O cache deve ter origem, versão e revisão/hash de conteúdo, evitando que uma cópia antiga esconda uma nova versão distribuída. Scripts do tutor precisam ser associados a uma seção identificada e à revisão correta.

O armazenamento de dados do usuário e o armazenamento de conteúdo não devem se sobrepor: conteúdo gerado ou editado pelo usuário nunca pode ser apagado ou substituído automaticamente como se fosse material oficial. Atualizações de cache só descartam conteúdo comprovadamente derivado e regenerável.

### 3.2 SQLite portátil com escrita direta

**Recomendação inicial:** avaliar SQLite direto em arquivo, mantendo o formato SQLite e substituindo a exportação integral do `sql.js` por transações e gravações incrementais. Um candidato é `node:sqlite`, que dispensa addon externo de banco, desde que seja adotada uma versão de Node que o suporte e sejam testadas todas as dependências. `better-sqlite3` é alternativa madura, mas depende de binários nativos compatíveis ou compilação. Não escolher apenas por já estar no `package.json`.

Antes da decisão, comparar em Windows, Linux e macOS: versão e suporte do Node, instalação offline, operação com banco legado, build empacotado, concorrência, backup consistente, encerramento, falhas e tamanho. O README recomenda Node 18 e cita `sqlite3`, mas o projeto atual usa `sql.js`; corrigir a documentação e definir uma matriz de suporte após validação. Mudança de runtime é um requisito de implantação e deve ser comunicada.

O mesmo formato SQLite permite estudar a abertura do banco existente pelo novo driver, mas **compatibilidade deve ser testada**, não presumida. Abstrair conexão e transações em uma camada de persistência; inicialização deve falhar claramente em erro de banco ou migration. Configurar o caminho por variável de ambiente, com padrão documentado e detecção explícita do banco legado. Não escolher silenciosamente entre dois arquivos existentes nem trocar o diretório por acidente.

### 3.3 Migrations de estrutura

- Versionar migrations numeradas no repositório; não versionar bancos reais de usuários, dados de teste nem backups.
- Para banco novo, aplicar toda a sequência em ordem. Para banco legado, detectar e validar o esquema real antes de registrar uma baseline; uma tabela existente não prova que seu formato está correto.
- Registrar versão e checksum das migrations. Executar cada alteração e seu registro na mesma transação; em falha, reverter e não iniciar o serviço. Recusar versões futuras ou formatos desconhecidos sem alterar os dados.
- Criar backup consistente e verificável antes da primeira migração de uma instalação existente; testar abertura e integridade, mantendo original e backup até a validação. No banco com WAL, usar uma estratégia de backup consistente, não copiar apenas o arquivo principal em execução.
- Não atualizar migrations já aplicadas: criar outra migration para evoluções posteriores. Testar nova instalação, instalações legadas, repetição, interrupção, falhas, rollback e restauração.

### 3.4 Isolamento e backups

Separar caminho de produção local e caminho descartável de teste, por exemplo `CTFL_DB_PATH` apontando para `data/user.db` ou `test-data/test.db`. Ignorar arquivos de banco, WAL, backups e dados de teste no Git. Garantir que o comando de teste jamais escolha ou apague o banco normal por padrão.

Documentar exportação e restauração com o servidor parado ou usando a API de backup consistente do driver, validação de integridade, retenção e proteção de dados pessoais. `.env` e chaves não entram automaticamente em backup compartilhável. A mudança de localização deve reconhecer instalações antigas e preservar todos os registros existentes.

## 4. Atualização de syllabus e preservação de histórico

A versão do esquema do banco, a versão do syllabus e a revisão editorial do conteúdo são conceitos diferentes e precisam ser rastreados separadamente. Uma migration SQL altera estrutura; uma atualização de conteúdo usa um manifesto versionado e um plano explícito de correspondência de conceitos.

### Identificação

- Atribuir IDs duráveis a módulos, lições, seções, objetivos de aprendizagem e questões; títulos, números e ordem são atributos, não identidade. IDs só permanecem iguais quando a equivalência semântica for validada; não confiar apenas em um número como `1.1`.
- Referenciar os IDs e a versão/revisão nas conclusões, notas, lembretes, flashcards, conteúdos gerados e tentativas. Guardar títulos e snapshots relevantes para interpretação histórica.
- Importar títulos legados usando um catálogo de correspondências explícitas. Preservar valores originais; itens desconhecidos ou ambíguos ficam disponíveis para revisão, sem associação automática por semelhança.

### Processo proposto para uma nova versão

1. Obter a fonte autorizada, verificar versão, licença e direitos de distribuição; revisar manualmente o novo conteúdo antes da publicação.
2. Produzir um manifesto com versão, revisão, procedência, módulos, lições, objetivos, questões e hashes. Diferenciar texto curado próprio de conteúdo oficial distribuível.
3. Criar um mapa auditável de equivalências: inalterado, alterado, movido, removido, dividido, fundido ou novo. Um mapeamento não é necessariamente um-para-um.
4. Antes de atualizar, mostrar resumo do impacto e criar backup. Aplicar alterações de dados e marcar a versão de modo transacional e idempotente, preservando registros legados. Em equivalências incertas, divisões ou fusões, não marcar automaticamente a nova lição como dominada: sinalizar revisão.
5. Manter histórico por versão; o conteúdo removido deve continuar acessível no histórico quando permitido, sem entrar indevidamente no progresso do currículo ativo. Invalidar apenas caches oficiais cuja versão/revisão mudou e preservar documentos e material gerado pelo usuário.
6. Recalcular indicadores da versão ativa e mostrar separadamente os históricos das versões anteriores. Explicar mudanças de denominador e evitar comparar diretamente exames de versões ou coberturas distintas.

## 5. Modelo de estudo e avaliação

Proposta incremental, sem apagar ou interpretar além do que existe no JSON legado:

| Entidade | Dados principais | Finalidade |
| --- | --- | --- |
| Manifestos de conteúdo | Versões, origem, IDs e revisão | Conteúdo e atualizações rastreáveis |
| Progresso de lição | ID, versão, status e datas conhecidas | Continuidade e histórico por currículo |
| Tentativa de simulado | ID, modo, versão, início/fim e pontuação | Histórico auditável |
| Resposta de questão | Tentativa, ID/revisão, resposta e resultado; snapshot quando necessário | Diagnóstico por objetivo e revisão histórica |
| Flashcard | ID, origem, vínculo opcional, versão e estado SRS | Revisão sem perda de agendamento |
| Notas, lembretes e documentos | Texto, origem e vínculos opcionais | Dados pessoais preservados mesmo com remoção de conteúdo |

Para resultados antigos, guardar os agregados e sua origem legada; não inventar datas nem respostas. A coleta de novas tentativas deve ser idempotente, inclusive em fechamento simultâneo pelo usuário e pelo cronômetro.

O banco de questões precisa de cobertura revisada por versão, capítulo, objetivo e nível cognitivo, com ID, resposta e explicação. Separar prática curta por módulo de simulado completo; definir quantidade, tempo e critério de acordo com fontes oficiais verificadas para cada versão e acessibilidade aplicável. Se não houver questões suficientes, informar a limitação, em vez de sugerir que uma amostra pequena equivale ao exame. Embaralhamento deve preservar a associação entre alternativas e gabarito; adaptação só deve ser anunciada após existir e ser testada.

Métricas devem indicar claramente o que medem: conclusão de conteúdo, acertos por objetivo, tendência de simulados comparáveis e revisões pendentes. Não chamar conclusão de lições de domínio ou tempo estimado de tempo efetivo. Definir pesos e critérios de prontidão transparentes, com aviso de que não são previsão de aprovação.

## 6. Prioridades e entregas

1. **Segurança dos dados e testes:** proteger banco existente, criar fixtures isoladas, propagar erros de leitura/escrita, evitar sobrescritas e validar backups/restauração.
2. **Persistência e migrations:** comparar drivers e versões suportadas; criar camada transacional, caminho configurável, migrations com baseline e migração testada em cópia de banco legado. Preservar contrato das rotas durante a transição.
3. **Identidade e separação:** criar catálogo de IDs estáveis, separar material distribuído de dados pessoais e distinguir cache regenerável; migrar associações por mapa explícito sem apagar registros ambíguos.
4. **Syllabus versionado:** manifesto, revisão de conteúdo, mapa de mudanças, prévia de impacto e atualização transacional; testar renomeações, movimentos, exclusões, divisões e fusões.
5. **Avaliação e métricas:** histórico de tentativas e respostas, preservação dos agregados legados, cobertura por objetivo, indicadores compreensíveis e correção da apresentação do simulado atual.
6. **Experiência e operação:** documentação de instalação, Node suportado, caminhos, backup, atualização, modo offline e testes; revisar mensagens e dependências não utilizadas após validação.

## 7. Critérios de aceite

- Instalação nova cria banco e esquema apenas com conteúdo pessoal vazio; conteúdo distribuído continua disponível offline sem banco pré-preenchido no Git.
- Atualização de uma cópia representativa do banco legado preserva registros, IDs, JSON, configurações, notas, documentos, interações e estado SRS; verificar contagens e valores, reiniciar e testar restauração real.
- Reexecutar migrations e atualizações não duplica dados; interrupções e erros de disco não retornam sucesso falso nem iniciam o app em estado parcialmente migrado.
- Dois processos ou abas não perdem alterações silenciosamente. Operações de progresso são atômicas ou detectam conflitos; backup é consistente com o modo de escrita escolhido.
- Renomear, mover, dividir, fundir ou remover itens em uma versão de teste preserva histórico e apresenta associações incertas para revisão. Resultados e agregados antigos continuam distinguíveis da versão ativa.
- Testes automatizados utilizam banco temporário isolado, cobrem migrations, concorrência, falhas, atualização de syllabus, cache e exercícios, e rodam junto de lint, typecheck e build na matriz de plataformas suportada.

## 8. Decisões em aberto

- Driver e versão mínima de Node após testes reais em todas as plataformas-alvo.
- Política de distribuição e licença para cada fonte de conteúdo e questão, incluindo versões antigas.
- Regras pedagógicas para transferência de progresso em mudanças semânticas e apresentação de itens ambíguos.
- Política de backup, retenção e experiência de restauração, considerando privacidade e espaço em disco.
- Escopo de um simulador completo e critérios de qualidade e revisão das questões antes de chamá-lo adaptativo ou comparável ao exame.
