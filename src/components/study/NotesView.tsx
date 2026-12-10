import React from 'react';
import {
  NotebookPen,
  FileText,
  Bell,
  Plus,
  Search,
  Trash2,
  Save,
  CreditCard,
  CheckCircle2,
  Circle,
  Clock,
  AlertTriangle,
  ArrowRight,
  Loader2,
  Check,
} from 'lucide-react';
import { MODULES } from '../../constants';
import { initialSRSData } from '../../lib/srs';
import {
  deleteStudyNote,
  deleteStudyReminder,
  getScratchpad,
  getStudyNotes,
  getStudyReminders,
  saveFlashcard,
  saveScratchpad,
  saveStudyNote,
  saveStudyReminder,
  StudyNote,
  StudyReminder,
} from '../../services/storeService';

type NotesTab = 'notes' | 'scratchpad' | 'reminders';

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDatePtBr(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatTimestampPtBr(ts: number): string {
  if (!ts) return '';
  return new Date(ts).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  });
}

export const NotesView = ({
  initialTab = 'notes',
  onOpenLesson,
}: {
  initialTab?: NotesTab;
  onOpenLesson?: (topic: string) => void;
}) => {
  const [activeSubTab, setActiveSubTab] = React.useState<NotesTab>(initialTab);
  const [loading, setLoading] = React.useState(true);

  // Notes state
  const [notes, setNotes] = React.useState<StudyNote[]>([]);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [chapterFilter, setChapterFilter] = React.useState<string>('all');
  const [selectedNoteId, setSelectedNoteId] = React.useState<string | null>(null);
  const [editorTitle, setEditorTitle] = React.useState('');
  const [editorTopic, setEditorTopic] = React.useState('');
  const [editorSection, setEditorSection] = React.useState('');
  const [editorContent, setEditorContent] = React.useState('');
  const [savingNote, setSavingNote] = React.useState(false);
  const [noteStatusMsg, setNoteStatusMsg] = React.useState<string | null>(null);

  // Flashcard conversion inline modal/drawer
  const [showCardConverter, setShowCardConverter] = React.useState(false);
  const [cardFront, setCardFront] = React.useState('');
  const [cardBack, setCardBack] = React.useState('');
  const [savingCard, setSavingCard] = React.useState(false);

  // Scratchpad state
  const [scratchpadText, setScratchpadText] = React.useState('');
  const [scratchpadLoaded, setScratchpadLoaded] = React.useState(false);
  const [scratchpadSaving, setScratchpadSaving] = React.useState(false);
  const [scratchpadSavedAt, setScratchpadSavedAt] = React.useState<number | null>(null);

  // Reminders state
  const [reminders, setReminders] = React.useState<StudyReminder[]>([]);
  const [remTitle, setRemTitle] = React.useState('');
  const [remTopic, setRemTopic] = React.useState('');
  const [remDate, setRemDate] = React.useState('');
  const [savingRem, setSavingRem] = React.useState(false);
  const [remFilter, setRemFilter] = React.useState<'pending' | 'all'>('pending');

  const allLessons = React.useMemo(() => MODULES.flatMap((m) => m.lessons), []);

  const loadAll = React.useCallback(async () => {
    const [loadedNotes, loadedPad, loadedReminders] = await Promise.all([
      getStudyNotes(),
      getScratchpad(),
      getStudyReminders(),
    ]);
    setNotes(loadedNotes);
    setScratchpadText(loadedPad);
    setScratchpadLoaded(true);
    setReminders(loadedReminders);
    setLoading(false);
  }, []);

  React.useEffect(() => {
    void Promise.resolve().then(() => loadAll());
    const syncNotes = () => {
      void getStudyNotes().then(setNotes);
    };
    const syncReminders = () => {
      void getStudyReminders().then(setReminders);
    };
    window.addEventListener('ctfl-notes-updated', syncNotes);
    window.addEventListener('ctfl-reminders-updated', syncReminders);
    return () => {
      window.removeEventListener('ctfl-notes-updated', syncNotes);
      window.removeEventListener('ctfl-reminders-updated', syncReminders);
    };
  }, [loadAll]);

  // Select a note into the editor
  const selectNote = (note: StudyNote | null) => {
    setShowCardConverter(false);
    setNoteStatusMsg(null);
    if (!note) {
      setSelectedNoteId(null);
      setEditorTitle('');
      setEditorTopic('');
      setEditorSection('');
      setEditorContent('');
      return;
    }
    setSelectedNoteId(note.id);
    setEditorTitle(note.title);
    setEditorTopic(note.lessonTopic || '');
    setEditorSection(note.sectionSubtitle || '');
    setEditorContent(note.content);
  };

  // Debounced autosave for Scratchpad
  React.useEffect(() => {
    if (!scratchpadLoaded) return;
    const timer = setTimeout(() => {
      setScratchpadSaving(true);
      void saveScratchpad(scratchpadText)
        .then(() => setScratchpadSavedAt(Date.now()))
        .finally(() => setScratchpadSaving(false));
    }, 650);
    return () => clearTimeout(timer);
  }, [scratchpadText, scratchpadLoaded]);

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editorTitle.trim() && !editorContent.trim()) return;
    setSavingNote(true);
    setNoteStatusMsg(null);
    try {
      const saved = await saveStudyNote({
        id: selectedNoteId || undefined,
        title: editorTitle.trim() || 'Anotação de Estudo',
        lessonTopic: editorTopic.trim(),
        sectionSubtitle: editorSection.trim(),
        content: editorContent.trim(),
        kind: 'note',
      });
      setSelectedNoteId(saved.id);
      setNoteStatusMsg('Anotação salva no SQLite.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (id: string) => {
    await deleteStudyNote(id);
    if (selectedNoteId === id) {
      selectNote(null);
    }
  };

  const handleOpenCardConverter = () => {
    setCardFront(editorTitle.trim() || (editorTopic ? `Conceito em ${editorTopic}` : ''));
    setCardBack(editorContent.trim());
    setShowCardConverter(true);
  };

  const handleCreateFlashcardFromNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardFront.trim() || !cardBack.trim()) return;
    setSavingCard(true);
    try {
      await saveFlashcard({
        front: cardFront.trim(),
        back: cardBack.trim(),
        lessonId: editorTopic || 'manual-note',
        srsData: initialSRSData(),
      });
      setShowCardConverter(false);
      setNoteStatusMsg('Flashcard adicionado à fila de revisão SM-2.');
    } finally {
      setSavingCard(false);
    }
  };

  const handleConvertScratchpadToNote = async () => {
    if (!scratchpadText.trim()) return;
    const firstLine = scratchpadText.trim().split('\n')[0].slice(0, 60) || 'Nota do Rascunho';
    const created = await saveStudyNote({
      title: firstLine,
      content: scratchpadText.trim(),
      lessonTopic: '',
      sectionSubtitle: '',
      kind: 'note',
    });
    selectNote(created);
    setActiveSubTab('notes');
    setNoteStatusMsg('Rascunho convertido em anotação.');
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim() || savingRem) return;
    setSavingRem(true);
    try {
      await saveStudyReminder({
        title: remTitle.trim(),
        lessonTopic: remTopic.trim(),
        dueDate: remDate.trim(),
        done: false,
      });
      setRemTitle('');
      setRemTopic('');
      setRemDate('');
    } finally {
      setSavingRem(false);
    }
  };

  const handleToggleReminder = async (rem: StudyReminder) => {
    await saveStudyReminder({
      ...rem,
      done: !rem.done,
    });
  };

  const filteredNotes = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((n) => {
      if (chapterFilter === 'general' && n.lessonTopic) return false;
      if (chapterFilter !== 'all' && chapterFilter !== 'general') {
        if (!n.lessonTopic.startsWith(`${chapterFilter}.`)) return false;
      }
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.lessonTopic.toLowerCase().includes(q) ||
        n.sectionSubtitle.toLowerCase().includes(q)
      );
    });
  }, [notes, searchQuery, chapterFilter]);

  const pendingRemindersCount = reminders.filter((r) => !r.done).length;
  const visibleReminders = remFilter === 'pending' ? reminders.filter((r) => !r.done) : reminders;
  const todayStr = getTodayDateString();
  const wordCount = scratchpadText.trim() ? scratchpadText.trim().split(/\s+/).length : 0;

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center text-sky-400">
        <Loader2 className="w-7 h-7 animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-4 min-h-0 overflow-y-auto lg:overflow-hidden">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800/80 shrink-0">
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight">
            Caderno &amp; Lembretes
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-0.5">
            Anote macetes do Syllabus, transforme resumos em flashcards SM-2 e organize lembretes de revisão.
          </p>
        </div>

        <div
          className="flex items-center gap-1 p-1 bg-[#0b101b] border border-slate-800 rounded-xl shrink-0 self-start md:self-auto"
          role="tablist"
        >
          <button
            type="button"
            onClick={() => setActiveSubTab('notes')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSubTab === 'notes'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <NotebookPen className="w-3.5 h-3.5" />
            <span>Anotações ({notes.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('scratchpad')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSubTab === 'scratchpad'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Rascunho Livre</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('reminders')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSubTab === 'reminders'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Lembretes ({pendingRemindersCount})</span>
          </button>
        </div>
      </header>

      {/* TAB 1: ANOTAÇÕES */}
      {activeSubTab === 'notes' && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Notes List */}
          <div className="lg:col-span-5 astryx-panel p-4 flex flex-col gap-3 min-h-[280px] lg:min-h-0">
            <div className="flex flex-col sm:flex-row gap-2 shrink-0">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar anotações..."
                  className="w-full bg-[#090d16] border border-slate-800 rounded-xl py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-400"
                />
              </div>
              <select
                value={chapterFilter}
                onChange={(e) => setChapterFilter(e.target.value)}
                className="bg-[#090d16] border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-400"
              >
                <option value="all">Todos os capítulos</option>
                <option value="general">Notas gerais</option>
                {MODULES.map((m) => (
                  <option key={m.id} value={String(m.id)}>
                    Capítulo {m.id}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => selectNote(null)}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-sky-500/12 border border-sky-500/30 hover:bg-sky-500/20 text-sky-300 text-xs font-semibold transition-colors shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Anotação</span>
            </button>

            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-2 pr-1">
              {filteredNotes.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2 text-slate-500">
                  <NotebookPen className="w-8 h-8 text-slate-700" />
                  <p className="text-xs font-medium text-slate-400">Nenhuma anotação encontrada.</p>
                  <p className="text-[11px] text-slate-500">
                    Crie uma nota ao lado ou salve respostas direto dentro de uma lição.
                  </p>
                </div>
              ) : (
                filteredNotes.map((n) => {
                  const isSelected = selectedNoteId === n.id;
                  return (
                    <div
                      key={n.id}
                      onClick={() => selectNote(n)}
                      className={`p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                        isSelected
                          ? 'bg-sky-500/10 border-sky-400/50'
                          : 'bg-[#121b2b] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-white line-clamp-1">
                          {n.title || 'Sem título'}
                        </h3>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteNote(n.id);
                          }}
                          className="text-slate-500 hover:text-rose-400 transition-colors shrink-0 cursor-pointer"
                          title="Excluir anotação"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
                        <span className="text-sky-400 truncate">
                          {n.lessonTopic || 'Nota geral'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums shrink-0">
                          {formatTimestampPtBr(n.updatedAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {n.content}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Note Editor + Convert to Flashcard */}
          <div className="lg:col-span-7 astryx-panel p-5 flex flex-col gap-4 min-h-[360px] lg:min-h-0 overflow-y-auto custom-scrollbar">
            <form onSubmit={handleSaveNote} className="flex-1 flex flex-col gap-4 min-h-0">
              <div className="flex items-center justify-between gap-3 shrink-0">
                <span className="text-xs font-semibold text-sky-400">
                  {selectedNoteId ? 'Editando anotação' : 'Nova anotação'}
                </span>
                {noteStatusMsg && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                    <Check className="w-3.5 h-3.5" />
                    {noteStatusMsg}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-400">Título</label>
                  <input
                    type="text"
                    value={editorTitle}
                    onChange={(e) => setEditorTitle(e.target.value)}
                    placeholder="Ex: Diferença entre Confirmação e Regressão"
                    className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-400">Lição vinculada</label>
                  <select
                    value={editorTopic}
                    onChange={(e) => setEditorTopic(e.target.value)}
                    className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-sky-400"
                  >
                    <option value="">Geral (sem lição específica)</option>
                    {allLessons.map((title) => (
                      <option key={title} value={title}>
                        {title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex-1 flex flex-col gap-1 min-h-[160px]">
                <label className="text-xs font-medium text-slate-400">Conteúdo / Macete</label>
                <textarea
                  value={editorContent}
                  onChange={(e) => setEditorContent(e.target.value)}
                  placeholder="Escreva com suas palavras, cole exemplos ou resuma uma armadilha da prova..."
                  className="flex-1 w-full bg-[#090d16] border border-slate-800 rounded-xl p-3.5 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-sky-400 resize-none leading-relaxed"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80 shrink-0">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenCardConverter}
                    disabled={!editorContent.trim()}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#121b2b] border border-slate-800 hover:border-sky-500/40 text-xs font-semibold text-sky-300 transition-colors disabled:opacity-40 whitespace-nowrap cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Virar Flashcard (SM-2)</span>
                  </button>
                  {editorTopic && onOpenLesson && (
                    <button
                      type="button"
                      onClick={() => onOpenLesson(editorTopic)}
                      className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#121b2b] border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>Abrir lição</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={savingNote || (!editorTitle.trim() && !editorContent.trim())}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors disabled:opacity-40 whitespace-nowrap cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingNote ? 'Salvando...' : 'Salvar Nota'}</span>
                </button>
              </div>
            </form>

            {showCardConverter && (
              <form
                onSubmit={handleCreateFlashcardFromNote}
                className="p-4 rounded-xl bg-[#121b2b] border border-sky-500/35 space-y-3 shrink-0"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-sky-400" />
                    Criar Flashcard para Revisão Espaçada
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowCardConverter(false)}
                    className="text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
                <div className="space-y-2">
                  <input
                    type="text"
                    value={cardFront}
                    onChange={(e) => setCardFront(e.target.value)}
                    placeholder="Pergunta (frente do card)"
                    className="w-full bg-[#090d16] border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-400"
                  />
                  <textarea
                    rows={3}
                    value={cardBack}
                    onChange={(e) => setCardBack(e.target.value)}
                    placeholder="Resposta (verso do card)"
                    className="w-full bg-[#090d16] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-400 resize-none"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingCard || !cardFront.trim() || !cardBack.trim()}
                    className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    {savingCard ? 'Adicionando...' : 'Adicionar aos Flashcards'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: RASCUNHO LIVRE */}
      {activeSubTab === 'scratchpad' && (
        <div className="flex-1 min-h-0 astryx-panel p-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="space-y-0.5">
              <h2 className="text-base font-display font-bold text-white">
                Rascunho Livre &amp; Folha de Fórmulas
              </h2>
              <p className="text-xs text-slate-400">
                Use este espaço para fórmulas (ex.: PERT), siglas e comparações rápidas antes de um simulado.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-400 font-mono tabular-nums">
              <span>{wordCount} palavras</span>
              <span aria-hidden="true">·</span>
              <span className={scratchpadSaving ? 'text-sky-400' : 'text-emerald-400'}>
                {scratchpadSaving
                  ? 'Salvando...'
                  : scratchpadSavedAt
                    ? 'Salvo no SQLite'
                    : 'Pronto'}
              </span>
            </div>
          </div>

          <textarea
            value={scratchpadText}
            onChange={(e) => setScratchpadText(e.target.value)}
            placeholder="Ex.: PERT = (O + 4M + P) / 6&#10;BVA 2 valores vs 3 valores&#10;Partições inválidas no CTFL 4.0.1 devem ser testadas individualmente..."
            className="flex-1 min-h-[260px] w-full bg-[#090d16] border border-slate-800 rounded-xl p-4 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-sky-400 resize-none leading-relaxed font-sans"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setScratchpadText('')}
              disabled={!scratchpadText}
              className="px-4 py-2 rounded-xl bg-[#121b2b] border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-400 hover:text-rose-300 transition-colors disabled:opacity-40 cursor-pointer"
            >
              Limpar rascunho
            </button>
            <button
              type="button"
              onClick={handleConvertScratchpadToNote}
              disabled={!scratchpadText.trim()}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors disabled:opacity-40 cursor-pointer"
            >
              <NotebookPen className="w-4 h-4" />
              <span>Salvar cópia como Anotação</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: LEMBRETES */}
      {activeSubTab === 'reminders' && (
        <div className="flex-1 min-h-0 flex flex-col gap-4">
          <form
            onSubmit={handleAddReminder}
            className="astryx-panel p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end shrink-0"
          >
            <div className="md:col-span-5 space-y-1">
              <label className="text-xs font-medium text-slate-400">O que lembrar de revisar</label>
              <input
                type="text"
                value={remTitle}
                onChange={(e) => setRemTitle(e.target.value)}
                placeholder="Ex: Revisar Tabela de Decisão e BVA antes do simulado"
                className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-400"
              />
            </div>
            <div className="md:col-span-4 space-y-1">
              <label className="text-xs font-medium text-slate-400">Lição vinculada (opcional)</label>
              <select
                value={remTopic}
                onChange={(e) => setRemTopic(e.target.value)}
                className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-sky-400"
              >
                <option value="">Sem vínculo específico</option>
                {allLessons.map((title) => (
                  <option key={title} value={title}>
                    {title}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="text-xs font-medium text-slate-400">Data alvo</label>
              <input
                type="date"
                value={remDate}
                onChange={(e) => setRemDate(e.target.value)}
                className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-sky-400"
              />
            </div>
            <div className="md:col-span-1">
              <button
                type="submit"
                disabled={!remTitle.trim() || savingRem}
                className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span className="md:hidden">Adicionar</span>
              </button>
            </div>
          </form>

          <div className="astryx-panel p-4 flex-1 min-h-0 flex flex-col gap-3">
            <div className="flex items-center justify-between shrink-0">
              <span className="text-xs font-semibold text-slate-400">
                Seus lembretes no aplicativo
              </span>
              <div className="flex items-center gap-1 p-1 bg-[#090d16] border border-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setRemFilter('pending')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    remFilter === 'pending'
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Pendentes ({pendingRemindersCount})
                </button>
                <button
                  type="button"
                  onClick={() => setRemFilter('all')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    remFilter === 'all'
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Todos ({reminders.length})
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-2.5 pr-1">
              {visibleReminders.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-2 text-slate-500">
                  <Bell className="w-8 h-8 text-slate-700" />
                  <p className="text-xs font-medium text-slate-400">
                    Nenhum lembrete nesta visualização.
                  </p>
                </div>
              ) : (
                visibleReminders.map((rem) => {
                  const isOverdue = Boolean(!rem.done && rem.dueDate && rem.dueDate < todayStr);
                  const isToday = Boolean(!rem.done && rem.dueDate && rem.dueDate === todayStr);

                  return (
                    <div
                      key={rem.id}
                      className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        rem.done
                          ? 'bg-[#0b101b] border-slate-800/60 opacity-65'
                          : 'bg-[#121b2b] border-slate-800'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => void handleToggleReminder(rem)}
                          className="mt-0.5 text-sky-400 hover:text-sky-300 shrink-0 cursor-pointer"
                          title={rem.done ? 'Marcar como pendente' : 'Concluir lembrete'}
                        >
                          {rem.done ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                          ) : (
                            <Circle className="w-5 h-5 text-slate-500 hover:text-sky-400" />
                          )}
                        </button>
                        <div className="min-w-0 space-y-1">
                          <p
                            className={`text-sm font-semibold ${
                              rem.done ? 'line-through text-slate-400' : 'text-white'
                            }`}
                          >
                            {rem.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                            {rem.done ? (
                              <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Concluído
                              </span>
                            ) : isOverdue ? (
                              <span className="inline-flex items-center gap-1 text-rose-400 font-medium tabular-nums">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Atrasado · {formatDatePtBr(rem.dueDate)}
                              </span>
                            ) : isToday ? (
                              <span className="inline-flex items-center gap-1 text-amber-300 font-medium tabular-nums">
                                <Clock className="w-3.5 h-3.5" />
                                Para hoje · {formatDatePtBr(rem.dueDate)}
                              </span>
                            ) : rem.dueDate ? (
                              <span className="inline-flex items-center gap-1 text-slate-400 tabular-nums">
                                <Clock className="w-3.5 h-3.5" />
                                Agendado · {formatDatePtBr(rem.dueDate)}
                              </span>
                            ) : (
                              <span>Sem data definida</span>
                            )}

                            {rem.lessonTopic && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-sky-400 truncate max-w-xs">
                                  {rem.lessonTopic}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        {rem.lessonTopic && onOpenLesson && !rem.done && (
                          <button
                            type="button"
                            onClick={() => onOpenLesson(rem.lessonTopic)}
                            className="px-3 py-1.5 rounded-lg bg-[#090d16] border border-slate-800 hover:border-sky-500/40 text-xs font-semibold text-sky-300 transition-colors cursor-pointer"
                          >
                            Estudar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void deleteStudyReminder(rem.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                          title="Excluir lembrete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
