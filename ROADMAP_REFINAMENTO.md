# Roadmap de refinamento — CTFL Study Mentor

Este documento reúne propostas para a evolução do CTFL Study Mentor. **Nenhuma das funcionalidades abaixo é considerada implementada por constar neste roadmap.** O [levantamento anterior](LEVANTAMENTO_REFINAMENTO.md) registra o diagnóstico da aplicação local; quando houver divergência de arquitetura, este roadmap reflete a nova direção de hospedagem multiusuário.

## Objetivo e nova direção

Manter um único projeto com dois modos planejados: **online**, hospedado para vários estudantes com suporte planejado a PostgreSQL e MySQL; e **pessoal**, instalado no computador exclusivamente com SQLite embarcado e portátil, sem exigir serviço de banco de dados. Compartilhar as regras de domínio, com adaptadores, migrations e testes específicos para cada motor. Validar a instalação e execução em Windows e Linux.

A instalação pessoal deve funcionar offline para conteúdo e recursos locais disponíveis; serviços de IA online exigem rede e credenciais. O modo hospedado exige conexão ao servidor. Sincronização entre modos não está incluída automaticamente e será uma decisão separada.

O propósito continua sendo apoiar a preparação para CTFL com estudo, revisão e avaliações transparentes. Indicadores internos não são resultados oficiais nem garantem aprovação.

## Estado e prioridades

**Estado atual:** implementação inicial em andamento. A suíte inicial executa o adaptador SQLite atual em memória; os demais itens não marcados continuam planejados. Os detalhes e critérios por área estão nas seções seguintes.

| Prioridade | Entrega | Dependência principal | Estado |
| --- | --- | --- | --- |
| P0 | Preservar referência do estado atual no Git, definir decisões críticas e criar testes isolados | Escolhas de autenticação, persistência e recuperação | Em andamento: testes iniciais SQLite em memória |
| P1 | Base de dados, migrations, backup, restauração e importação legada | P0 | Em andamento: migrations base + backup/salvamento atômico (SQLite) |
| P2 | Contas, isolamento de usuários, privacidade e proteção de credenciais | P0 e P1 | Pendente |
| P3 | IDs estáveis, conteúdo e progresso versionados | P1 e P2 | Pendente |
| P4 | Importação de syllabus por PDF, prévia e publicação autorizada | P2 e P3 | Pendente |
| P5 | Questões, simulados e métricas fundamentadas em evidências | P2 e P3 | Pendente |
| P6 | Gamificação opcional e ranking com proteção de privacidade | P2, P3 e eventos de estudo de P5 | Pendente |
| P7 | Assistente do modo pessoal, implantação e validação integral dos modos | Fundações P1–P2; recursos pertinentes concluídos | Pendente |
| Futuro | Criar cópia para evolução multi treinamento | Mudanças fundamentais concluídas e validadas | Adiado |

Cada entrega deve ter testes e validação próprios, incluindo proteção dos dados existentes. Ao concluir e validar integralmente uma funcionalidade, sugerir um commit ao usuário; nunca executar commit sem pedido explícito.

### Arquitetura modular

- [ ] Organizar o projeto em módulos com responsabilidades e contratos explícitos: identidade e acesso, catálogo e syllabus, progresso, avaliações e questões, gamificação, tutor e IA, arquivos, notificações e persistência.
- [ ] Separar regras de domínio das rotas, interface e adaptadores de banco, autenticação e provedores externos. Compartilhar regras entre os modos pessoal e online e testar os limites entre módulos.
- [ ] Refatorar o servidor e os componentes gradualmente, preservando as funcionalidades existentes; evitar dependências circulares e acesso direto de um módulo aos dados internos de outro.
- [ ] Manter CTFL como escopo atual, mas evitar regras de CTFL espalhadas em módulos genéricos. Preparar contratos para futura evolução multi treinamento sem presumir que ela já está implementada.
- [ ] Não presumir microsserviços: iniciar com implantação única e fronteiras modulares claras; separar processos ou serviços apenas se houver necessidade operacional comprovada.

## 1. Contas, isolamento e permissões

- [ ] Implementar cadastro online com nome, sobrenome, e-mail e senha, seguido de tela para conferência dos dados. Usar o e-mail para login e um ID interno estável para a conta; a conferência visual não comprova a posse do e-mail.
- [ ] Implementar autenticação e gestão de sessão com biblioteca consolidada; armazenar senhas com hash seguro, salt individual e parâmetros adequados, nunca em texto ou com criptografia reversível. Definir política de senha, limitação de tentativas e proteção das sessões antes da publicação.
- [ ] Planejar confirmação de e-mail e recuperação por link ou código aleatório, de uso único e curta validade, sem enviar senha; envio interno por SMTP é uma possibilidade, inclusive Gmail para baixo volume, sujeito à configuração, restrições e limites do provedor. Validar entrega e configuração antes de exigir confirmação.
- [ ] Enquanto não houver envio configurado, indicar que o e-mail não está verificado e não tratá-lo como prova de identidade. A recuperação administrada exige procedimento confiável de verificação e canal definido; não liberar redefinição apenas com o endereço informado.
- [ ] Permitir recuperação de senha com auditoria e permissão restrita; após redefinição, invalidar sessões e tokens anteriores. Recuperação da conta não equivale automaticamente à recuperação de chaves criptográficas sob controle exclusivo do usuário.
- [ ] Identificar cada usuário por ID estável. Associar ao dono todo progresso, tentativas, respostas, flashcards, anotações, lembretes, interações, documentos e configurações pessoais.
- [ ] Fazer o servidor obter a identidade da sessão autenticada e verificar a propriedade em **toda leitura e alteração**, sem confiar em um ID de usuário enviado pelo navegador. O usuário não pode acessar dados de outra conta mesmo alterando IDs ou URLs.
- [ ] Separar permissões de estudante e administrador. Estudantes gerenciam seus dados pessoais; somente administradores autorizados gerenciam conteúdo compartilhado, provedores globais e publicação de versões do syllabus.
- [ ] Tratar conteúdo público/compartilhado e dados privados como escopos distintos. Uploads e material gerado por um estudante são privados por padrão.
- [ ] Planejar segurança de sessão, recuperação de conta, proteção contra abuso, limites de requisições, auditoria de ações administrativas, exportação e exclusão de dados conforme as obrigações de privacidade aplicáveis.
- [ ] Testar acesso cruzado entre contas, inclusive por IDs manipulados, e verificar autorização também em tarefas assíncronas, cache e arquivos.

## 2. Banco de dados e proteção dos dados

**Direção planejada:** PostgreSQL ou MySQL para a aplicação hospedada; SQLite embarcado exclusivamente no modo pessoal. O usuário online não instala banco e o usuário pessoal não precisa instalar PostgreSQL, MySQL ou Docker. Avaliar `node:sqlite` e a versão de Node suportada antes de substituir `sql.js`. A escolha da hospedagem e seus custos permanecem em aberto.

- [ ] Compartilhar lógica de domínio e fornecer adaptadores e migrations próprios para PostgreSQL, MySQL e SQLite; testar equivalência de comportamento e não presumir compatibilidade automática de SQL.
- [ ] Distribuir o conteúdo inicial com o projeto e criar o banco pessoal SQLite no primeiro uso, sem incluir dados de usuários no Git. Separar dados e bancos de teste dos dados reais em ambos os modos.
- [ ] Criar backup e migração adequados para cada banco; a importação do banco legado local não deve apagar o original antes de verificar os dados. Transferência ou sincronização entre os modos não é automática.
- [ ] Criar assistente de primeiro acesso pessoal para orientar configuração local, criação do SQLite, proteção de dados e backups, sem instalação ou configuração de um servidor de banco.
- [ ] Após configuração, validar acesso e aplicar migrations pendentes; informar falhas sem substituir bancos existentes. Proteger os dados de conexão da hospedagem fora do próprio banco, conforme a seção de configurações sem `.env`.
- [ ] Testar PostgreSQL e MySQL com instâncias ou bancos descartáveis e credenciais sem acesso a dados reais; testar SQLite com arquivo temporário isolado. Impedir que testes apaguem dados pessoais ou de produção.
- [ ] Ampliar o comando de testes que define `APP_ENV=test` para validar isolamento em todos os futuros adaptadores e plataformas; o adaptador SQLite atual usa memória em modo de teste, mas a variável, sozinha, não protege serviços externos nem outros arquivos.
- [ ] Modelar conteúdo compartilhado e dados privados, com chaves, índices, restrições e transações; acrescentar `user_id` e validação de acesso às entidades pessoais.
- [ ] Adotar migrations versionadas para criar um banco novo e aplicar somente alterações pendentes. Executar migrations uma vez por implantação, sob controle de concorrência; em falha, não colocar a nova versão em operação.
- [ ] Separar produção, homologação e testes por bancos e credenciais independentes. Testes usam banco descartável e não recebem acesso ao banco de produção.
- [ ] Configurar backups consistentes, retenção, monitoramento e testes reais de restauração; definir objetivos de perda de dados e tempo de recuperação. Verificar backup antes de alterações estruturais importantes.
- [ ] Guardar arquivos e backups em armazenamento persistente com controle de acesso; não depender do disco temporário de um contêiner nem versionar dados pessoais ou segredos no Git.
- [ ] Migrar dados do SQLite legado para o novo banco com backup do original, importação repetível e conferência. Associar dados legados à conta escolhida pelo responsável, sem presumir a identidade do dono; não apagar o original até validar a importação.
- [ ] Usar conexões seguras, gerenciar credenciais no servidor e limitar permissões do usuário de banco. Avaliar capacidade de conexões e crescimento conforme o uso.

### Configurações sem `.env`

- [ ] Substituir o uso do arquivo `.env` para configurações da aplicação: guardar no banco preferências e configurações dos provedores; salvar chaves de API cifradas, separadas por proprietário e finalidade. Permitir cadastrar, substituir e excluir chaves na interface autorizada, sem exibir novamente o valor completo.
- [ ] Migrar configurações e chaves existentes do `.env` somente por fluxo explícito e autorizado: identificar o destino correto, importar e verificar, sem imprimir segredos nem apagar ou modificar automaticamente o arquivo original. Orientar sua remoção segura após a validação.
- [ ] Separar as configurações da aplicação dos segredos de inicialização. O acesso ao PostgreSQL ou MySQL e a chave mestra necessária para desbloquear segredos do banco não podem depender exclusivamente desse mesmo banco. Definir uma fonte externa segura: cofre/KMS ou identidade da infraestrutura na hospedagem; cofre do sistema operacional ou desbloqueio pelo usuário no modo pessoal. Não embutir segredos no código, no Git ou no próprio banco em texto puro.
- [ ] Planejar inicialização e recuperação sem `.env`: informar falhas de acesso ao banco ou à chave mestra, rotação de credenciais e restauração de backups; nunca recriar chaves de forma que torne dados existentes irrecuperáveis. Validar os dois modos antes de descontinuar a configuração antiga.

## 3. Atualização do syllabus por PDF

### Experiência em Configurações

- [ ] Criar a seção **Syllabus** para selecionar PDF, consultar versão ativa e histórico de publicações. No modo online, somente administradores publicam conteúdo global; no pessoal, o titular da instalação controla sua própria versão.
- [ ] Reaproveitar a configuração de provedores e modelos de IA. Permitir selecionar o PDF, mas habilitar o processamento externo somente quando houver chave válida configurada no servidor. Se houver várias opções, permitir escolher provedor e modelo; com uma opção válida, selecioná-la e exibi-la.
- [ ] Distinguir credenciais globais da plataforma de eventuais credenciais pessoais. A política de quem cadastra, paga e usa cada chave ainda precisa ser definida; não permitir que um estudante substitua credenciais globais ou veja segredos de terceiros.
- [ ] Informar que o conteúdo será enviado ao provedor escolhido e obter confirmação antes do envio. Mostrar progresso, possíveis custos e mensagens claras de falha; erro ou cancelamento não altera a versão ativa.

### Regras de processamento e publicação

- [ ] Validar arquivo e extração de texto; identificar versão e estrutura propostas, com referências às páginas ou trechos. Não presumir que o documento é oficial apenas por ter sido enviado.
- [ ] Usar IA para propor diferenças: aulas e objetivos novos, alterados, movidos, divididos, fundidos e removidos. A IA não confirma sozinha autenticidade, qualidade nem equivalência entre conteúdos.
- [ ] Apresentar prévia revisável com fontes, incertezas e impacto para os estudantes. A publicação global exige aprovação explícita de administrador autorizado.
- [ ] Criar backup verificável e publicar uma versão completa de forma transacional e idempotente. Em caso de erro, manter a versão anterior ativa; não apresentar uma mistura parcial de versões aos usuários.
- [ ] Preservar progresso e histórico de todas as contas. Encaminhar equivalências ambíguas para revisão, sem marcar conteúdos novos como concluídos automaticamente.
- [ ] Registrar versão, data, administrador, origem declarada, hash do PDF, modelo e aprovação, sem registrar chaves. Respeitar licença e direitos antes de armazenar ou redistribuir conteúdo.
- [ ] Avaliar processamento em tarefa assíncrona com retomada segura e limite de tamanho, tempo e custo, para não bloquear as requisições dos estudantes.

## 4. Conteúdo, versionamento e progresso

- [ ] Separar versão do esquema, versão do syllabus e revisão editorial. Atribuir IDs estáveis a módulos, lições, seções, objetivos e questões, independentemente dos títulos.
- [ ] Versionar conteúdo compartilhado e suas relações; manter snapshots ou referências suficientes para interpretar tentativas antigas mesmo após uma atualização.
- [ ] Usar um mapa explícito de equivalências entre versões. Preservar dados e títulos legados; deixar itens desconhecidos, divididos ou fundidos para revisão quando não houver correspondência segura.
- [ ] Separar material curado, documentos pessoais, conteúdo gerado e cache. Registrar origem e revisão; nunca substituir material pessoal como se fosse cache descartável.
- [ ] Manter o histórico de cada estudante por versão, recalculando indicadores do currículo ativo sem apagar resultados anteriores.

## 5. Questões, simulados e métricas

- [ ] Ampliar e revisar questões, associando cada uma a versão, capítulo, objetivo, nível cognitivo, gabarito, explicação e origem. Validar direitos de uso e revisão pedagógica.
- [ ] Separar prática por assunto de simulado completo. Antes de reproduzir o exame, verificar na documentação oficial vigente a distribuição por capítulo, níveis cognitivos, pontuação, duração e adaptações aplicáveis; manter essas regras versionadas. Não supor pesos diferentes por questão sem comprovação.
- [ ] Registrar por usuário cada tentativa e resposta, incluindo versão e revisão das questões. Preservar agregados legados sem inventar respostas históricas inexistentes.
- [ ] Mostrar desempenho por capítulo e objetivo além do resultado geral, indicando quantidade de questões e avisando quando a amostra for insuficiente. Se for usada uma estimativa ponderada pela distribuição oficial, explicar o cálculo e suas limitações, sem apresentá-la como nota oficial.
- [ ] Distinguir conclusão de lições, desempenho em questões e revisões pendentes. Não chamar conclusão de domínio comprovado nem estimativas de tempo de tempo medido; não prometer aprovação.
- [ ] Fundamentar melhorias em evidências sobre prática de recuperação e revisão espaçada; documentar fontes e limites, sem declarar validado um algoritmo específico sem avaliação. Adaptatividade só deve ser anunciada após implementação e testes.
- [ ] Comparar resultados apenas quando versão e formato forem compatíveis, deixando clara a cobertura das avaliações.

## 6. Gamificação opcional

- [ ] Oferecer gamificação na versão online, desativada por padrão, com opção de ativar ou desativar a qualquer momento. Explicar separadamente pontuação, ranking e quais informações serão públicas antes da adesão.
- [ ] Permitir desafios e conquistas pessoais sem obrigação de participar do ranking. No modo pessoal offline, oferecer apenas recursos locais individuais; ranking online exige conta, conexão e adesão explícita.
- [ ] Permitir ao usuário escolher um nome público; não publicar automaticamente nome civil, e-mail, notas, respostas, dados de estudo ou identificadores privados. O usuário poderá retirar-se do ranking a qualquer momento; remover sua exibição pública e definir retenção e exclusão do histórico conforme a política informada.
- [ ] Planejar pontos por atividades legítimas, como conclusão de lições, questões e revisões espaçadas, com regras transparentes e versionadas. Evitar pontuação ilimitada pela repetição da mesma atividade e calcular pontos no servidor no modo online.
- [ ] Avaliar conquistas por capítulos e rotina, desafios pessoais e rankings semanais ou mensais com períodos claros. Comparar participantes da mesma versão do treinamento e apresentar regras e eventuais limites antes da adesão.
- [ ] Separar pontos e posição no ranking das métricas de aprendizagem: gamificação não comprova domínio nem prevê aprovação. Definir tratamento de empates, reentrada, contestação e comportamento abusivo antes do lançamento.
- [ ] Testar adesão, retirada, isolamento e privacidade; validar reprocessamento idempotente dos eventos, prevenção de duplicidade e efeitos de atualizações do syllabus.

## 7. Privacidade, LGPD e criptografia

O objetivo é proteger todos os dados pessoais e as chaves de API, distinguindo proteção em trânsito, em repouso, em uso e autorização. **As decisões criptográficas abaixo ainda precisam de desenho e revisão de segurança; não há garantia de conformidade com a LGPD apenas por usar criptografia.**

- [ ] Mapear dados, finalidades, bases legais, agentes responsáveis, fluxos e terceiros em cada modo; adotar minimização, transparência, retenção definida e processos de acesso, correção, exportação e exclusão, com avaliação jurídica apropriada. Considerar logs, cache, uploads, tarefas, cópias de segurança e serviços de IA externos.
- [ ] Criptografar dados em trânsito na versão hospedada e em repouso conforme o modelo de ameaça, incluindo banco, arquivos, backups e dados temporários; proteger as chaves separadamente e não registrar segredos ou dados pessoais desnecessários. Definir metadados que precisam permanecer consultáveis e suas proteções.
- [ ] Armazenar credenciais de API pessoais e globais cifradas no banco, com criptografia autenticada, isolamento por proprietário, controle de acesso e gestão de chaves externas ao banco. Usar cofre de segredos/KMS no ambiente hospedado quando apropriado. Credenciais devem ser mascaradas e jamais devolvidas integralmente ao navegador após cadastro.
- [ ] No modo pessoal, priorizar uma experiência simples com SQLite, proteção de credenciais e backups e suporte a recuperação em Windows e Linux. A criptografia integral do arquivo SQLite pode exigir mecanismo adicional; o cofre do sistema operacional não substitui automaticamente a frase e a chave de recuperação definidas abaixo.

### Tratamento por provedores de IA

- [ ] No modo pessoal, informar de forma clara que, ao cadastrar sua própria API e solicitar uma função online, o usuário escolhe e autoriza o envio do conteúdo necessário ao provedor selecionado. Esse provedor pode processar e reter dados conforme seus próprios termos e configurações; orientar o usuário a revisá-los e a evitar envio desnecessário de informações sensíveis.
- [ ] Explicar quais dados serão enviados, inclusive trechos de documentos e mensagens, antes das operações pertinentes; permitir cancelar e usar os recursos locais disponíveis. Não afirmar ausência total de acesso da aplicação ou de terceiros sem verificar os fluxos efetivos.
- [ ] Na versão hospedada, explicar também o processamento pela plataforma, seus operadores e provedores envolvidos, finalidades, retenção, compartilhamento e eventuais transferências; a escolha da API pelo usuário não elimina automaticamente obrigações legais da plataforma. Não enviar a chave ao modelo nem registrá-la em logs.

### Frase secreta e recuperação de dados

**Direção escolhida:** proteger dados com frase secreta e chave de recuperação sob controle do usuário, distintas da senha de login. Alertar claramente, antes da ativação: **se perder a frase e a chave de recuperação, os dados protegidos serão irrecuperáveis**. A viabilidade e os limites de proteção de cada tipo de dado e funcionalidade exigem projeto e revisão especializada antes da implementação.

- [ ] Usar criptografia por envelope com bibliotecas auditadas: gerar chave de dados aleatória e armazenar somente cópias protegidas, uma desbloqueável pela frase e outra pela chave de recuperação aleatória. Derivar a chave de proteção da frase com KDF resistente, salt único e parâmetros adequados; não guardar frase ou chave de recuperação em texto.
- [ ] Apresentar a chave de recuperação ao gerá-la e oferecer, opcionalmente, um arquivo de recuperação sem senha e um PDF para guardar ou imprimir. Ambos contêm a mesma chave, não um segredo adicional; permitir a importação do arquivo para desbloquear a chave de dados.
- [ ] Antes de baixar, imprimir ou importar, avisar claramente que o arquivo e o PDF **não são criptografados nem protegidos por senha**: qualquer pessoa com uma cópia poderá usar a chave para desbloquear os dados protegidos se também tiver acesso à cópia protegida da chave de dados. Orientar a guardá-los em local seguro e separado, e considerar proteção adicional pelo usuário, como um arquivo criptografado ou gerenciador de senhas.
- [ ] Não incluir a frase secreta no arquivo nem no PDF por padrão. Guardar a chave de recuperação fora do navegador e do dispositivo principal; solicitar confirmação de que foi salva antes de concluir a configuração. Não registrar segredos em logs e minimizar sua permanência em memória, arquivos temporários, histórico de impressão e armazenamento do navegador.
- [ ] Informar que a frase diferencia maiúsculas de minúsculas e deve ser digitada exatamente como criada; não converter automaticamente sua caixa. Para a chave gerada, avaliar uma representação fácil de digitar e sem distinção de caixa, preservando sua aleatoriedade e validando erros de digitação.
- [ ] Na troca de frase, exigir a frase atual ou a chave de recuperação e proteger novamente a chave de dados, sem apagar dados. Em comprometimento, avaliar rotação da chave de dados e revogação de credenciais; trocar a frase não invalida cópias antigas dos envelopes.
- [ ] No modo online, após login em outro computador ou perda do desbloqueio local, solicitar a frase para desbloquear os dados. Limpar a sessão pode exigir novo desbloqueio. A recuperação da senha de login não recupera automaticamente a frase nem os dados protegidos.
- [ ] No modo pessoal, outro computador também precisa receber uma cópia restaurável do banco e dos arquivos necessários: a frase sozinha não transfere os dados. Testar backup, restauração, troca ou perda do dispositivo e cofre do sistema operacional.
- [ ] Separar recuperação de conta, recuperação de chaves e revogação de APIs; testar perda da frase, recuperação, troca e perda de ambos os segredos. Não prometer recuperação administrativa se não existir uma cópia de recuperação sob custódia do serviço.

### Limites e decisões do modo hospedado

- [ ] Projetar desbloqueio e criptografia no cliente para proteger a frase do administrador do banco; não enviar a frase ao servidor. Explicar que administrador do serviço que controla o código entregue ao navegador, dispositivo comprometido ou vulnerabilidade no cliente podem capturá-la: não prometer proteção absoluta.
- [ ] Definir quais dados e credenciais precisam ficar disponíveis ao servidor para métricas, tutor e provedores de IA. Qualquer dado ou chave enviado ao backend ou provedor para processamento pode ser acessível durante esse uso; documentar exceções e não declarar zero knowledge para esses fluxos.
- [ ] Fazer revisão especializada de segurança e privacidade antes da publicação e testar isolamento entre usuários, rotação de chaves, restauração, exclusão e acesso a backups.

## 8. Confiabilidade, implantação e documentação

- [ ] Propagar erros de persistência à interface; usar transações ou controle de concorrência para impedir sobrescritas silenciosas entre abas e requisições.
- [ ] Versionar e invalidar seletivamente caches; definir escopo público ou por usuário para impedir vazamento entre contas.
- [ ] Configurar ambientes independentes, HTTPS, observabilidade sem exposição de segredos, gerenciamento de segredos, limites de upload e procedimentos de implantação e recuperação.
- [ ] Executar testes automatizados de autenticação, isolamento, migrations, importação legada, concorrência, backup/restauração, atualização de syllabus e simulados.
- [ ] Documentar instalação para desenvolvimento, implantação, custos e dependências de rede, operação de banco, atualização e recuperação. A versão hospedada requer conexão para acesso ao servidor.

## 9. Execução por prioridade

1. **P0 — Preparação:** preservar o estado atual com tag ou branch de referência mediante autorização; resolver decisões essenciais de banco, autenticação e proteção/recuperação de chaves; estabelecer testes com dados descartáveis.
2. **P1 — Persistência:** implementar SQLite pessoal e suporte a PostgreSQL/MySQL no servidor, migrations por motor, backups e restauração testados e importação verificável do banco legado, sem apagar o original.
3. **P2 — Multiusuário e proteção:** implementar identidade, autorização, isolamento, configurações sem `.env`, proteção de segredos e controles de privacidade; validar acesso entre contas e recuperação antes de publicar.
4. **P3 — Syllabus e progresso:** introduzir IDs estáveis, versões e mapeamentos, preservando os vínculos e o histórico dos dados existentes.
5. **P4 — Atualização por PDF:** criar seleção em Configurações, análise com API cadastrada, prévia revisável e publicação autorizada com backup e rollback.
6. **P5 — Avaliação:** evoluir questões, simulados, histórico e métricas por assunto, verificando regras oficiais e fundamentação científica.
7. **P6 — Gamificação:** implementar pontuação e desafios opcionais e ranking online por adesão, após validar eventos, isolamento e privacidade.
8. **P7 — Distribuição:** concluir assistente de primeiro acesso, documentação, validação Windows/Linux e operação dos modos pessoal e online.

### Projeto multi treinamento — futuro

- [ ] Preservar uma referência do estado atual antes da implementação, sem criar a cópia agora.
- [ ] Após concluir e validar as mudanças fundamentais de banco, multiusuário, segurança, migrations e versionamento, criar uma cópia ou projeto derivado para a futura evolução multi treinamento.
- [ ] Até lá, manter o CTFL como escopo do produto e evitar novos acoplamentos desnecessários, sem antecipar a implementação multi treinamento.

## 10. Decisões em aberto

- Hospedagem, orçamento, volume esperado e operação de PostgreSQL ou MySQL; verificar suporte a Node.js e versões dos bancos na hospedagem escolhida.
- Versão de Node e driver SQLite portátil a validar em Windows e Linux.
- Método de autenticação e política de cadastro, recuperação e administração.
- Credenciais e custos de IA: chave global administrada, chave própria por usuário ou combinação; limites e consentimento.
- Mecanismo externo de inicialização, custódia e recuperação das chaves de criptografia e da conexão ao PostgreSQL ou MySQL sem `.env`.
- Política de versões do syllabus, revisão editorial, licenciamento e transferência de progresso.
- Regras de privacidade, retenção, exportação e exclusão dos dados.
- Modelo de criptografia para cada modo, proteção de metadados e se o servidor poderá acessar dados em processamento.
- Definir os detalhes técnicos e limites da criptografia controlada pelo usuário, possível PIN complementar e recuperação de conta, chaves e backups.
- Regras de pontuação, períodos e retenção do ranking; procedimento para retirada, exclusão e contestação.
- Configuração do envio SMTP, limites e recuperação de conta enquanto o e-mail não estiver verificado.
- Necessidade e regras de transferência ou sincronização entre os modos pessoal e online.
