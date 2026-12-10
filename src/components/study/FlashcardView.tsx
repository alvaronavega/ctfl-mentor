import React from 'react';
import { Brain, ArrowLeft, CheckCircle, Plus, X as CloseIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { initialSRSData, SRSData, updateSRS } from '../../lib/srs';
import { saveFlashcard } from '../../services/storeService';

interface Flashcard {
  id: string;
  front: string;
  back: string;
  srsData: SRSData;
}

export const FlashcardView = ({
  flashcards,
  onUpdate,
  onBackToDashboard,
  onCardCreated,
}: {
  flashcards: Flashcard[];
  onUpdate: (id: string, srs: SRSData) => void;
  onBackToDashboard?: () => void;
  onCardCreated?: () => void;
}) => {
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [isFlipped, setIsFlipped] = React.useState(false);
  const [sessionFinished, setSessionFinished] = React.useState(false);
  const [reviewedCount, setReviewedCount] = React.useState(0);

  // Manual card creation
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [newFront, setNewFront] = React.useState('');
  const [newBack, setNewBack] = React.useState('');
  const [savingNew, setSavingNew] = React.useState(false);

  const card = flashcards[currentIndex];

  const handleRating = (quality: number) => {
    if (!card) return;
    const newData = updateSRS(quality, card.srsData);
    onUpdate(card.id, newData);
    setReviewedCount((prev) => prev + 1);

    if (currentIndex < flashcards.length - 1) {
      setIsFlipped(false);
      setTimeout(() => setCurrentIndex((curr) => curr + 1), 180);
    } else {
      setSessionFinished(true);
    }
  };

  const handleCreateManualCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim() || savingNew) return;
    setSavingNew(true);
    try {
      await saveFlashcard({
        front: newFront.trim(),
        back: newBack.trim(),
        lessonId: 'manual',
        srsData: initialSRSData(),
      });
      setNewFront('');
      setNewBack('');
      setIsCreateOpen(false);
      setSessionFinished(false);
      onCardCreated?.();
    } finally {
      setSavingNew(false);
    }
  };

  const renderCreateModal = () =>
    isCreateOpen && (
      <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <form
          onSubmit={handleCreateManualCard}
          className="astryx-panel max-w-md w-full p-6 space-y-4 shadow-2xl"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-display font-bold text-white">Novo Flashcard Manual</h3>
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-400">Pergunta (Frente)</label>
              <input
                type="text"
                value={newFront}
                onChange={(e) => setNewFront(e.target.value)}
                placeholder="Ex: Qual a diferença entre teste de confirmação e regressão?"
                autoFocus
                className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-400"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-400">Resposta (Verso)</label>
              <textarea
                rows={4}
                value={newBack}
                onChange={(e) => setNewBack(e.target.value)}
                placeholder="Ex: Confirmação valida a correção do defeito; regressão garante que áreas inalteradas não quebraram."
                className="w-full bg-[#090d16] border border-slate-800 rounded-xl p-3.5 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-sky-400 resize-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="px-4 py-2 rounded-xl bg-[#121b2b] border border-slate-800 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!newFront.trim() || !newBack.trim() || savingNew}
              className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors disabled:opacity-40 cursor-pointer"
            >
              {savingNew ? 'Salvando...' : 'Salvar no SM-2'}
            </button>
          </div>
        </form>
      </div>
    );

  if (sessionFinished) {
    return (
      <div className="h-full flex items-center justify-center p-4">
        {renderCreateModal()}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="astryx-panel max-w-xl w-full text-center py-12 px-8 space-y-6"
        >
          <div className="w-16 h-16 bg-emerald-500/15 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle className="w-8 h-8 text-emerald-400" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-3xl font-display font-bold text-white">Sessão Concluída!</h2>
            <p className="text-slate-400 text-sm tabular-nums">
              Você revisou {reviewedCount} cards nesta rodada.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="bg-[#121b2b] border border-slate-800 hover:border-slate-700 text-white px-5 py-3 rounded-xl font-semibold text-xs transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-sky-400" />
              Criar Card Manual
            </button>
            <button
              type="button"
              onClick={() => onBackToDashboard?.()}
              className="bg-sky-500 hover:bg-sky-400 text-slate-950 px-7 py-3 rounded-xl font-bold text-sm transition-colors cursor-pointer"
            >
              Voltar ao Dashboard
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (flashcards.length === 0 || !card) {
    return (
      <div className="h-full flex items-center justify-center p-4">
        {renderCreateModal()}
        <div className="astryx-panel text-center py-14 px-8 border-dashed max-w-md w-full space-y-4">
          <Brain className="w-10 h-10 text-slate-600 mx-auto" />
          <div className="space-y-1.5">
            <h3 className="text-lg font-display font-bold text-white">Nenhum card para revisar</h3>
            <p className="text-slate-400 text-sm">
              Conclua lições para gerar cards automaticamente ou crie flashcards manuais com suas próprias dúvidas.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-2 bg-sky-500 hover:bg-sky-400 text-slate-950 px-5 py-2.5 rounded-xl font-bold text-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Novo Flashcard Manual
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 flex flex-col justify-center max-w-xl w-full mx-auto gap-6 py-2">
      {renderCreateModal()}
      <div className="flex items-center justify-between gap-3 shrink-0">
        <h2 className="text-xl font-display font-bold text-white flex items-center gap-2.5">
          <Brain className="w-5 h-5 text-sky-400" />
          Revisão Espaçada (SM-2)
        </h2>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#121b2b] border border-slate-800 hover:border-sky-500/40 text-xs font-semibold text-sky-300 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Novo Card</span>
          </button>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {currentIndex + 1} / {flashcards.length}
          </span>
        </div>
      </div>

      <div className="perspective-1000 h-[340px] shrink-0">
        <motion.div
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }}
          className="w-full h-full relative cursor-pointer preserve-3d"
          onClick={() => setIsFlipped(!isFlipped)}
        >
          {/* Front */}
          <div
            className={`absolute inset-0 backface-hidden astryx-panel p-8 flex flex-col items-center justify-center text-center ${
              isFlipped ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            <span className="text-xs font-mono text-sky-400 mb-4">Pergunta</span>
            <p className="text-xl font-display font-semibold text-white leading-relaxed">
              &ldquo;{card.front}&rdquo;
            </p>
            <div className="mt-8 text-slate-500 text-xs flex items-center gap-1.5">
              Clique para revelar <ArrowLeft className="w-3.5 h-3.5 rotate-[-90deg]" />
            </div>
          </div>

          {/* Back */}
          <div
            className={`absolute inset-0 backface-hidden astryx-panel bg-[#121b2b] border-sky-500/30 p-8 flex flex-col items-center justify-center text-center transform rotate-y-180 overflow-y-auto custom-scrollbar ${
              isFlipped ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <span className="text-xs font-mono text-emerald-400 mb-4">Resposta</span>
            <div className="text-lg font-medium text-slate-100 leading-relaxed">{card.back}</div>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {isFlipped && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-2.5 shrink-0"
          >
            <p className="text-center text-xs text-slate-400">Quão fácil foi lembrar?</p>
            <div className="grid grid-cols-5 gap-2">
              {[
                {
                  q: 1,
                  label: 'Errei',
                  color:
                    'bg-rose-500/12 text-rose-300 border-rose-500/30 hover:bg-rose-500 hover:text-white',
                },
                {
                  q: 2,
                  label: 'Difícil',
                  color:
                    'bg-orange-500/12 text-orange-300 border-orange-500/30 hover:bg-orange-500 hover:text-white',
                },
                {
                  q: 3,
                  label: 'Bom',
                  color:
                    'bg-amber-500/12 text-amber-300 border-amber-500/30 hover:bg-amber-400 hover:text-slate-950',
                },
                {
                  q: 4,
                  label: 'Fácil',
                  color:
                    'bg-sky-500/12 text-sky-300 border-sky-500/30 hover:bg-sky-500 hover:text-slate-950',
                },
                {
                  q: 5,
                  label: 'Super',
                  color:
                    'bg-emerald-500/12 text-emerald-300 border-emerald-500/30 hover:bg-emerald-400 hover:text-slate-950',
                },
              ].map((item) => (
                <button
                  key={item.q}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRating(item.q);
                  }}
                  className={`py-2.5 px-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${item.color}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
