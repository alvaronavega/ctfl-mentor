import React from 'react';
import {
  Lightbulb,
  X,
  Volume2,
  NotebookPen,
  CreditCard,
  MessageCircle,
  Check,
} from 'lucide-react';
import { speakText, stopSpeech } from '../../lib/tts';
import { saveFlashcard, saveStudyNote } from '../../services/storeService';
import { initialSRSData } from '../../lib/srs';

interface ConceptDetailModalProps {
  concept: string | null;
  lessonTitle: string;
  onClose: () => void;
  onAskTutor?: (question: string) => void;
}

const GLOSSARY_CTFL_401: Record<string, string> = {
  "work products": "Produtos de trabalho (Work products): Qualquer artefato produzido durante o ciclo de vida do desenvolvimento de software (SDLC), incluindo requisitos, user stories, código, planos de teste e relatórios. A versão 4.0.1 padroniza este termo para abranger toda documentação e código avaliados em testes estáticos e dinâmicos.",
  "verificação vs. validação": "Verificação vs. Validação: Verificação ('estamos construindo o produto certo?') avalia se o sistema atende aos requisitos especificados (geralmente teste estático/componente). Validação ('estamos construindo o produto correto para o usuário?') garante que o sistema atende às necessidades e expectativas reais dos usuários no ambiente de uso.",
  "redução de risco": "Redução de risco: Objetivo fundamental do teste. O teste fornece informações objetivas sobre a qualidade e os riscos remanescentes, permitindo que a equipe priorize correções e gerencie a exposição a falhas em produção.",
  "prevenção de defeitos": "Prevenção de defeitos: Atividade proativa realizada principalmente através de testes estáticos (revisões de requisitos, arquitetura e código) e análises nas fases iniciais do SDLC (Shift-Left), impedindo que erros humanos se transformem em defeitos no software.",
  "teste dinâmico": "Teste dinâmico: Atividade de teste que envolve a execução física do software em um ambiente para acionar comportamentos e detectar falhas.",
  "teste estático": "Teste estático: Avaliação de produtos de trabalho (requisitos, código, design) sem a execução do software, por meio de revisões formais/informais ou análise estática automatizada.",
  "depuração": "Depuração (Debugging): Atividade de desenvolvimento (não de teste) realizada para localizar a causa raiz de uma falha, analisar o defeito e implementar a correção no código.",
  "teste de confirmação": "Teste de confirmação (Re-testing): Execução de casos de teste que falharam anteriormente para comprovar que o defeito específico foi corrigido com sucesso.",
  "shift-left": "Shift-Left (Deslocamento para a Esquerda): Prática de antecipar as atividades de teste e qualidade para o início do ciclo de vida do desenvolvimento, revisando requisitos e desenvolvendo testes antes do código.",
  "tiv": "TDD / ATDD / BDD: Abordagens Test-First onde testes unitários (TDD), de aceitação (ATDD) ou comportamentais em linguagem natural (BDD) são definidos antes da implementação da funcionalidade.",
  "particionamento de equivalência": "Particionamento de Equivalência (EP): Técnica de caixa-preta que divide o domínio de entrada em partições cujos valores devem se comportar de forma semelhante. Na v4.0.1, partições inválidas devem ser testadas individualmente.",
  "análise de valor limite": "Análise de Valor Limite (BVA): Técnica de caixa-preta focada nas fronteiras das partições. Pode ser aplicada com 2 valores (limite e vizinho) ou 3 valores (limite e ambos os vizinhos).",
  "tabela de decisão": "Tabela de Decisão: Técnica de caixa-preta ideal para documentar e testar combinações complexas de condições lógicas de negócio e suas respectivas ações.",
  "transição de estados": "Teste de Transição de Estados: Técnica de caixa-preta para sistemas cuja saída depende não apenas da entrada atual, mas também do histórico (estado anterior).",
  "cobertura de ramos": "Cobertura de Ramos (Branch Coverage): Métrica de caixa-branca que mede a porcentagem de desvios lógicos (arestas do grafo de fluxo de controle) executados pelos testes.",
  "gerenciamento de riscos": "Gerenciamento de Riscos: Processo de identificar, analisar, mitigar e monitorar riscos de projeto (prazos, equipe) e riscos de produto (falhas de qualidade e segurança)."
};

export function ConceptDetailModal({
  concept,
  lessonTitle,
  onClose,
  onAskTutor,
}: ConceptDetailModalProps) {
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = React.useState(false);
  const [savingCard, setSavingCard] = React.useState(false);
  const [savingNote, setSavingNote] = React.useState(false);

  if (!concept) return null;

  const lookupKey = concept.toLowerCase().trim();
  const definition =
    GLOSSARY_CTFL_401[lookupKey] ||
    Object.entries(GLOSSARY_CTFL_401).find(([k]) => lookupKey.includes(k) || k.includes(lookupKey))?.[1] ||
    `Conceito oficial do Syllabus ISTQB CTFL v4.0.1 abordado na lição "${lessonTitle}". O entendimento deste termo é essencial para o domínio dos objetivos de aprendizagem (K1 a K3) da certificação.`;

  const handleListen = () => {
    if (isSpeaking) {
      stopSpeech();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    speakText(`Conceito chave: ${concept}. Definição oficial CTFL v4.0.1: ${definition}`, {
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const handleSaveNote = async () => {
    if (savingNote) return;
    setSavingNote(true);
    try {
      await saveStudyNote({
        title: `Conceito: ${concept}`,
        content: `Definição CTFL v4.0.1:\n${definition}\n\n(Vínculo: ${lessonTitle})`,
        lessonTopic: lessonTitle,
        kind: 'note',
      });
      setFeedback('Conceito salvo como Nota no Caderno.');
      setTimeout(() => setFeedback(null), 2500);
    } finally {
      setSavingNote(false);
    }
  };

  const handleSaveCard = async () => {
    if (savingCard) return;
    setSavingCard(true);
    try {
      await saveFlashcard({
        front: `O que significa o conceito "${concept}" no CTFL v4.0.1?`,
        back: definition,
        lessonId: lessonTitle,
        srsData: initialSRSData(),
      });
      setFeedback('Flashcard adicionado à fila de revisão SM-2.');
      setTimeout(() => setFeedback(null), 2500);
    } finally {
      setSavingCard(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#131b2e] border border-sky-500/35 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl relative"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-sky-500/15 text-sky-400 rounded-xl border border-sky-500/30">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-sky-400">
                Glossário CTFL v4.0.1
              </span>
              <h3 className="text-lg font-black text-white">{concept}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal do conceito"
            className="p-2 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {feedback && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium rounded-xl flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        <div className="space-y-3 text-sm text-slate-300 leading-relaxed bg-black/30 p-4 rounded-xl border border-white/5">
          <p>{definition}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleListen}
            className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              isSpeaking
                ? 'bg-rose-500 border-rose-400 text-white animate-pulse'
                : 'bg-[#121b2b] border-slate-800 hover:border-slate-700 text-slate-200'
            }`}
          >
            <Volume2 className="w-4 h-4 text-sky-400" />
            <span>{isSpeaking ? 'Parar Áudio' : 'Ouvir Definição'}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveCard}
            disabled={savingCard}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#121b2b] border border-slate-800 hover:border-sky-500/40 text-xs font-semibold text-sky-300 transition-colors cursor-pointer disabled:opacity-50"
          >
            <CreditCard className="w-4 h-4 text-sky-400" />
            <span>{savingCard ? 'Salvando...' : 'Criar Flashcard SM-2'}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveNote}
            disabled={savingNote}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#121b2b] border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            <NotebookPen className="w-4 h-4 text-emerald-400" />
            <span>{savingNote ? 'Salvando...' : 'Salvar no Caderno'}</span>
          </button>

          {onAskTutor && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onAskTutor(`Pode me explicar melhor o conceito "${concept}" e como ele cai no exame CTFL?`);
              }}
              className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Perguntar ao Mentor</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
