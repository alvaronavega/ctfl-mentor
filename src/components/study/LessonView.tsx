import React from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  BookOpen,
  Lightbulb,
  Volume2,
  VolumeX,
  Trophy,
  LayoutDashboard,
  ArrowRightCircle,
  MessageCircle,
  Send,
  X as CloseIcon,
  Loader2,
  RefreshCw,
  Sparkles,
  FlaskConical,
  NotebookPen,
  CreditCard,
  Trash2,
  Save,
  Check,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import {
  askTutor,
  getSectionTutorExplanation,
  SectionTutorExplanationResult,
  TutorMessage,
} from '../../services/tutorService';
import {
  deleteStudyNote,
  getStudyNotes,
  logTutorInteraction,
  saveFlashcard,
  saveStudyNote,
  StudyNote,
} from '../../services/storeService';
import { initialSRSData } from '../../lib/srs';
import {
  getAISettings,
  getEnvKeyStatus,
  getTutorVoicePrefs,
  isAIConfigured,
  saveTutorVoicePrefs,
} from '../../lib/geminiClient';
import { TutorNarrationMode, TutorVoicePrefs } from '../../types/ai';
import { speakText, speakTextSequence, stopSpeech as stopTTSSpeech } from '../../lib/tts';
import { AppErrorEntry, recordAppError } from '../../lib/errorLog';
import { ExpandableErrorBanner } from '../common/ErrorLogModal';
import { ConceptDetailModal } from '../common/ConceptDetailModal';

interface Lesson {
  title: string;
  canonicalTopic?: string;
  sections: Array<{
    subtitle: string;
    content: string;
    keyConcepts: string[];
    tutorExplanation?: string;
  }>;
  examples: Array<{ title: string; description: string }>;
  quiz: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

const MODE_OPTIONS: Array<{ id: TutorNarrationMode; label: string; title: string }> = [
  { id: 'read', label: 'Só Ler', title: 'Lê apenas o texto apresentado na seção' },
  { id: 'explain', label: 'Explicar', title: 'O Tutor explica com exemplo prático e dica de prova' },
  {
    id: 'read_and_explain',
    label: 'Ler + Explicar',
    title: 'Lê o conteúdo da seção e em seguida apresenta a explicação do Tutor',
  },
];

const SOURCE_LABELS: Record<SectionTutorExplanationResult['source'], string> = {
  cache: 'Em cache SQLite',
  ai: 'Gerada por IA',
  offline: 'Base Curada Offline',
};

export const LessonView = ({
  lesson,
  onComplete,
  onNext,
  onBackToDashboard,
}: {
  lesson: Lesson;
  onComplete: () => void;
  onNext?: () => void;
  onBackToDashboard?: () => void;
}) => {
  const [currentSection, setCurrentSection] = React.useState(0);
  const [showQuiz, setShowQuiz] = React.useState(false);
  const [quizAnswers, setQuizAnswers] = React.useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = React.useState<{ correct: number; total: number } | null>(
    null
  );
  const [isSpeaking, setIsSpeaking] = React.useState(false);
  const [speakingOrigin, setSpeakingOrigin] = React.useState<'lesson' | number | null>(null);
  const [ttsStatus, setTtsStatus] = React.useState<string | null>(null);
  const [ttsError, setTtsError] = React.useState<{
    message: string;
    entry: AppErrorEntry;
  } | null>(null);
  const [showCompletionOptions, setShowCompletionOptions] = React.useState(false);
  const [hasCompleted, setHasCompleted] = React.useState(false);

  // Persistent Voice Tutor Preferences (SQLite)
  const [tutorPrefs, setTutorPrefs] = React.useState<TutorVoicePrefs>(() => getTutorVoicePrefs());
  const tutorPrefsRef = React.useRef(tutorPrefs);

  // Section Tutor Explanations cache in component state
  const [sectionExplanations, setSectionExplanations] = React.useState<
    Record<number, SectionTutorExplanationResult>
  >({});
  const [loadingExplanationFor, setLoadingExplanationFor] = React.useState<number | null>(null);
  const [showExplanationCard, setShowExplanationCard] = React.useState(false);
  const [showFullSyllabusText, setShowFullSyllabusText] = React.useState(false);
  const [activeConcept, setActiveConcept] = React.useState<string | null>(null);

  // Side Panel: Tutor Chat & Lesson Notes
  const [isChatOpen, setIsChatOpen] = React.useState(false);
  const [sidePanelTab, setSidePanelTab] = React.useState<'chat' | 'notes'>('chat');
  const isChatOpenRef = React.useRef(isChatOpen);
  const [messages, setMessages] = React.useState<TutorMessage[]>([]);
  const [question, setQuestion] = React.useState('');
  const [isTyping, setIsTyping] = React.useState(false);

  // Lesson Notes & Quick Flashcard Creator
  const [lessonNotes, setLessonNotes] = React.useState<StudyNote[]>([]);
  const [noteTitleDraft, setNoteTitleDraft] = React.useState('');
  const [noteContentDraft, setNoteContentDraft] = React.useState('');
  const [savingLessonNote, setSavingLessonNote] = React.useState(false);
  const [savedMsgIndices, setSavedMsgIndices] = React.useState<Record<number, boolean>>({});
  const [quickCardDraft, setQuickCardDraft] = React.useState<{ front: string; back: string } | null>(
    null
  );
  const [savingQuickCard, setSavingQuickCard] = React.useState(false);
  const [notesFeedback, setNotesFeedback] = React.useState<string | null>(null);

  React.useEffect(() => {
    tutorPrefsRef.current = tutorPrefs;
  }, [tutorPrefs]);

  React.useEffect(() => {
    isChatOpenRef.current = isChatOpen;
  }, [isChatOpen]);
  const [aiSettings, setAiSettings] = React.useState(() => getAISettings());
  const [, setEnvKeyStatus] = React.useState(() => getEnvKeyStatus());
  const chatScrollRef = React.useRef<HTMLDivElement>(null);

  const narrationSeqRef = React.useRef(0);
  const isMountedRef = React.useRef(true);
  const lessonKey = lesson.canonicalTopic || lesson.title;
  const aiOnline = isAIConfigured(aiSettings);

  React.useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      narrationSeqRef.current += 1;
      stopTTSSpeech();
    };
  }, []);

  React.useEffect(() => {
    const loadNotes = () => {
      void getStudyNotes(lessonKey).then((rows) => {
        if (isMountedRef.current) setLessonNotes(rows);
      });
    };
    loadNotes();
    window.addEventListener('ctfl-notes-updated', loadNotes);
    return () => window.removeEventListener('ctfl-notes-updated', loadNotes);
  }, [lessonKey]);

  React.useEffect(() => {
    const syncAISettings = () => {
      setAiSettings(getAISettings());
      setEnvKeyStatus(getEnvKeyStatus());
    };
    const syncTutorPrefs = () => {
      setTutorPrefs(getTutorVoicePrefs());
    };
    window.addEventListener('ctfl-ai-settings-updated', syncAISettings);
    window.addEventListener('ctfl-tutor-prefs-updated', syncTutorPrefs);
    return () => {
      window.removeEventListener('ctfl-ai-settings-updated', syncAISettings);
      window.removeEventListener('ctfl-tutor-prefs-updated', syncTutorPrefs);
    };
  }, []);

  React.useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const stopSpeech = React.useCallback(() => {
    narrationSeqRef.current += 1;
    stopTTSSpeech();
    setIsSpeaking(false);
    setSpeakingOrigin(null);
    setTtsStatus(null);
  }, []);

  const loadExplanationForSection = React.useCallback(
    async (
      sectionIndex: number,
      options?: { forceRefresh?: boolean }
    ): Promise<SectionTutorExplanationResult | null> => {
      const sec = lesson.sections[sectionIndex];
      if (!sec) return null;

      if (!options?.forceRefresh && sectionExplanations[sectionIndex]) {
        return sectionExplanations[sectionIndex];
      }

      setLoadingExplanationFor(sectionIndex);
      try {
        const result = await getSectionTutorExplanation(lessonKey, sectionIndex, sec, options);
        if (!isMountedRef.current) return null;
        setSectionExplanations((prev) => ({ ...prev, [sectionIndex]: result }));
        return result;
      } finally {
        if (isMountedRef.current) {
          setLoadingExplanationFor((curr) => (curr === sectionIndex ? null : curr));
        }
      }
    },
    [lesson.sections, lessonKey, sectionExplanations]
  );

  const playSectionByMode = React.useCallback(
    async (
      sectionIndex: number,
      mode: TutorNarrationMode,
      options?: { forceRefreshExplanation?: boolean }
    ) => {
      const sec = lesson.sections[sectionIndex];
      if (!sec) return;

      narrationSeqRef.current += 1;
      const mySeq = narrationSeqRef.current;
      stopTTSSpeech();
      setTtsError(null);
      setIsSpeaking(false);
      setSpeakingOrigin(null);

      const parts: string[] = [];

      if (mode === 'read' || mode === 'read_and_explain') {
        parts.push(`${sec.subtitle}. ${sec.content}`);
      }

      if (mode === 'explain' || mode === 'read_and_explain') {
        setShowExplanationCard(true);
        setTtsStatus('Preparando explicação do Tutor...');
        const exp = await loadExplanationForSection(sectionIndex, {
          forceRefresh: options?.forceRefreshExplanation,
        });
        if (!isMountedRef.current || mySeq !== narrationSeqRef.current) {
          setTtsStatus(null);
          return;
        }
        if (exp?.text) {
          parts.push(exp.text);
        }
        setTtsStatus(null);
      }

      if (parts.length === 0) return;

      speakTextSequence(parts, {
        onStart: () => {
          if (!isMountedRef.current || mySeq !== narrationSeqRef.current) return;
          setIsSpeaking(true);
          setSpeakingOrigin('lesson');
        },
        onStatus: (msg) => {
          if (!isMountedRef.current || mySeq !== narrationSeqRef.current) return;
          setTtsStatus(msg);
        },
        onEnd: () => {
          if (!isMountedRef.current || mySeq !== narrationSeqRef.current) return;
          setIsSpeaking(false);
          setSpeakingOrigin(null);
          setTtsStatus(null);
        },
        onError: (msg) => {
          if (!isMountedRef.current || mySeq !== narrationSeqRef.current) return;
          setIsSpeaking(false);
          setSpeakingOrigin(null);
          setTtsStatus(null);
          setTtsError({
            message: msg,
            entry: recordAppError('Síntese de Voz (Lição)', msg, { lesson: lesson.title }),
          });
        },
      });
    },
    [lesson.sections, lesson.title, loadExplanationForSection]
  );

  const speakSingleMessage = React.useCallback((text: string, messageIndex: number) => {
    narrationSeqRef.current += 1;
    const mySeq = narrationSeqRef.current;
    stopTTSSpeech();
    setTtsError(null);

    speakText(text, {
      onStart: () => {
        if (!isMountedRef.current || mySeq !== narrationSeqRef.current) return;
        setIsSpeaking(true);
        setSpeakingOrigin(messageIndex);
      },
      onStatus: (msg) => {
        if (!isMountedRef.current || mySeq !== narrationSeqRef.current) return;
        setTtsStatus(msg);
      },
      onEnd: () => {
        if (!isMountedRef.current || mySeq !== narrationSeqRef.current) return;
        setIsSpeaking(false);
        setSpeakingOrigin(null);
        setTtsStatus(null);
      },
      onError: (msg) => {
        if (!isMountedRef.current || mySeq !== narrationSeqRef.current) return;
        setIsSpeaking(false);
        setSpeakingOrigin(null);
        setTtsStatus(null);
        setTtsError({
          message: msg,
          entry: recordAppError('Síntese de Voz (Chat Tutor)', msg, { lesson: lesson.title }),
        });
      },
    });
  }, [lesson.title]);

  // Auto-narrate when entering a section (on lesson open or advancing sections) if enabled
  React.useEffect(() => {
    if (showQuiz || showCompletionOptions) return;

    const prefs = tutorPrefsRef.current;
    if (prefs.lessonMode !== 'read') {
      setShowExplanationCard(true);
      void loadExplanationForSection(currentSection);
    }

    if (prefs.autoLessonNarration) {
      void playSectionByMode(currentSection, prefs.lessonMode);
    }
    // Intentionally triggers only on section/lesson/quiz view transitions
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonKey, currentSection, showQuiz, showCompletionOptions]);

  const handleToggleAutoLesson = () => {
    const nextAuto = !tutorPrefs.autoLessonNarration;
    const updated = saveTutorVoicePrefs({ autoLessonNarration: nextAuto });
    setTutorPrefs(updated);

    if (nextAuto) {
      if (!isSpeaking && !showQuiz && !showCompletionOptions) {
        void playSectionByMode(currentSection, updated.lessonMode);
      }
    } else if (speakingOrigin === 'lesson') {
      stopSpeech();
    }
  };

  const handleSelectLessonMode = (mode: TutorNarrationMode) => {
    const updated = saveTutorVoicePrefs({ lessonMode: mode });
    setTutorPrefs(updated);

    if (mode !== 'read') {
      setShowExplanationCard(true);
      void loadExplanationForSection(currentSection);
    }

    if (isSpeaking && speakingOrigin === 'lesson') {
      void playSectionByMode(currentSection, mode);
    }
  };

  const handleToggleListenButton = () => {
    if (isSpeaking && speakingOrigin === 'lesson') {
      stopSpeech();
    } else {
      void playSectionByMode(currentSection, tutorPrefs.lessonMode);
    }
  };

  const handleRegenerateExplanation = async () => {
    setShowExplanationCard(true);
    if (isSpeaking && speakingOrigin === 'lesson') {
      await playSectionByMode(currentSection, tutorPrefs.lessonMode, {
        forceRefreshExplanation: true,
      });
    } else {
      await loadExplanationForSection(currentSection, { forceRefresh: true });
    }
  };

  const handleToggleAutoChatVoice = () => {
    const nextChatAuto = !tutorPrefs.autoChatNarration;
    const updated = saveTutorVoicePrefs({ autoChatNarration: nextChatAuto });
    setTutorPrefs(updated);

    if (!nextChatAuto && typeof speakingOrigin === 'number') {
      stopSpeech();
    }
  };

  const openPanelTab = (tab: 'chat' | 'notes') => {
    if (isChatOpen && sidePanelTab === tab) {
      setIsChatOpen(false);
    } else {
      setSidePanelTab(tab);
      setIsChatOpen(true);
    }
  };

  const handleSaveLessonNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContentDraft.trim() || savingLessonNote) return;
    setSavingLessonNote(true);
    setNotesFeedback(null);
    try {
      const secTitle = lesson.sections[currentSection]?.subtitle || '';
      await saveStudyNote({
        title: noteTitleDraft.trim() || secTitle || lessonKey,
        content: noteContentDraft.trim(),
        lessonTopic: lessonKey,
        sectionSubtitle: secTitle,
        kind: 'note',
      });
      setNoteTitleDraft('');
      setNoteContentDraft('');
      setNotesFeedback('Anotação salva.');
    } finally {
      setSavingLessonNote(false);
    }
  };

  const handleSaveTutorReplyAsNote = async (msgIndex: number, replyText: string) => {
    const prevUser = msgIndex > 0 ? messages[msgIndex - 1] : null;
    const secTitle = lesson.sections[currentSection]?.subtitle || '';
    const title =
      prevUser?.role === 'user' ? prevUser.text.slice(0, 80) : `Dica do Tutor · ${secTitle}`;
    await saveStudyNote({
      title,
      content: replyText,
      lessonTopic: lessonKey,
      sectionSubtitle: secTitle,
      kind: 'note',
    });
    setSavedMsgIndices((prev) => ({ ...prev, [msgIndex]: true }));
  };

  const handleOpenQuickCardFromChat = (msgIndex: number, replyText: string) => {
    const prevUser = msgIndex > 0 ? messages[msgIndex - 1] : null;
    const secTitle = lesson.sections[currentSection]?.subtitle || lessonKey;
    setQuickCardDraft({
      front: prevUser?.role === 'user' ? prevUser.text : secTitle,
      back: replyText.replace(/[*_`#>]/g, '').trim(),
    });
    setNotesFeedback(null);
    setSidePanelTab('notes');
    setIsChatOpen(true);
  };

  const handleOpenQuickCardFromNote = (note: StudyNote) => {
    setQuickCardDraft({
      front: note.title || note.sectionSubtitle || lessonKey,
      back: note.content,
    });
    setNotesFeedback(null);
  };

  const handleSaveQuickCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCardDraft || !quickCardDraft.front.trim() || !quickCardDraft.back.trim()) return;
    setSavingQuickCard(true);
    try {
      await saveFlashcard({
        front: quickCardDraft.front.trim(),
        back: quickCardDraft.back.trim(),
        lessonId: lessonKey,
        srsData: initialSRSData(),
      });
      setQuickCardDraft(null);
      setNotesFeedback('Flashcard salvo na fila de revisão SM-2.');
    } finally {
      setSavingQuickCard(false);
    }
  };

  const handleAskTutor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || isTyping) return;

    const userMsg = question.trim();
    setQuestion('');
    setMessages((prev) => [...prev, { role: 'user', text: userMsg }]);
    setIsTyping(true);

    const section = lesson.sections[currentSection];
    const answer = await askTutor(
      userMsg,
      {
        title: lessonKey,
        sectionSubtitle: section.subtitle,
        sectionContent: section.content,
      },
      messages.slice(-4)
    );

    if (!isMountedRef.current) return;

    const cleanAnswer = answer || '';
    let newIndex = 0;
    setMessages((prev) => {
      newIndex = prev.length;
      return [...prev, { role: 'model', text: cleanAnswer }];
    });
    setIsTyping(false);

    if (cleanAnswer) {
      logTutorInteraction(lessonKey, userMsg, cleanAnswer);
      if (tutorPrefsRef.current.autoChatNarration && isChatOpenRef.current) {
        speakSingleMessage(cleanAnswer, newIndex);
      }
    }
  };

  const totalSteps = lesson.sections.length + 1;

  const handleNext = () => {
    stopSpeech();
    if (currentSection < lesson.sections.length - 1) {
      setCurrentSection((curr) => curr + 1);
    } else if (!showQuiz) {
      setShowQuiz(true);
    }
  };

  const handlePrevious = () => {
    stopSpeech();
    setCurrentSection((s) => Math.max(0, s - 1));
  };

  const handleBackToSection = (sectionIndex?: number) => {
    stopSpeech();
    setShowCompletionOptions(false);
    setShowQuiz(false);
    if (typeof sectionIndex === 'number') {
      setCurrentSection(Math.max(0, Math.min(lesson.sections.length - 1, sectionIndex)));
    }
  };

  const handleQuizAnswer = (questionIndex: number, optionIndex: number) => {
    setQuizAnswers({ ...quizAnswers, [questionIndex]: optionIndex });
  };

  const finishQuiz = () => {
    let correct = 0;
    lesson.quiz.forEach((q, i) => {
      if (quizAnswers[i] === q.correctIndex) correct++;
    });
    setQuizResult({ correct, total: lesson.quiz.length });

    if (correct / lesson.quiz.length >= 0.6) {
      if (!hasCompleted) {
        setHasCompleted(true);
        onComplete();
      }
      setShowCompletionOptions(true);
    }
  };

  const activeExplanation = sectionExplanations[currentSection];
  const isLoadingCurrentExplanation = loadingExplanationFor === currentSection;
  const isLessonSpeaking = isSpeaking && speakingOrigin === 'lesson';

  return (
    <div className="flex flex-col lg:flex-row h-full min-h-0 flex-1 gap-5 relative">
      <div className="astryx-panel flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* Interactive Step Progress Bar */}
        <div className="h-1.5 bg-slate-800 flex shrink-0">
          {Array.from({ length: totalSteps }).map((_, i) => {
            const isSectionStep = i < lesson.sections.length;
            const isActive = (showQuiz ? totalSteps - 1 : currentSection) >= i;
            return (
              <button
                key={i}
                type="button"
                onClick={() => {
                  if (isSectionStep) {
                    handleBackToSection(i);
                  } else {
                    stopSpeech();
                    setShowCompletionOptions(false);
                    setShowQuiz(true);
                  }
                }}
                title={
                  isSectionStep
                    ? `Ir para seção ${i + 1}: ${lesson.sections[i].subtitle}`
                    : 'Ir para o Quiz'
                }
                className={`flex-1 transition-colors duration-300 cursor-pointer hover:opacity-80 ${
                  isActive ? 'bg-sky-400' : 'bg-transparent'
                }`}
              />
            );
          })}
        </div>

        <div className="flex-1 min-h-0 p-6 lg:p-8 overflow-y-auto custom-scrollbar relative">
          <AnimatePresence mode="wait">
            {showCompletionOptions ? (
              <motion.div
                key="completion"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="h-full flex flex-col items-center justify-center text-center space-y-6 py-8"
              >
                <div className="w-20 h-20 bg-emerald-500/15 rounded-full flex items-center justify-center border border-emerald-500/30">
                  <Trophy className="w-10 h-10 text-emerald-400" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-3xl font-display font-bold tracking-tight text-white">
                    Lição Concluída!
                  </h2>
                  <p className="text-slate-400 text-sm">Seu progresso foi salvo no SQLite local.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-xl">
                  <button
                    type="button"
                    onClick={() => handleBackToSection(0)}
                    className="flex items-center justify-center gap-2 p-3.5 bg-[#121b2b] border border-slate-800 hover:border-slate-700 rounded-xl font-semibold text-sm text-white transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4 text-sky-400" />
                    Revisar Seções
                  </button>
                  <button
                    type="button"
                    onClick={() => (onBackToDashboard ? onBackToDashboard() : onComplete())}
                    className="flex items-center justify-center gap-2 p-3.5 bg-[#121b2b] border border-slate-800 hover:border-slate-700 rounded-xl font-semibold text-sm text-white transition-colors cursor-pointer"
                  >
                    <LayoutDashboard className="w-4 h-4 text-slate-400" />
                    Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onNext) onNext();
                      else if (onBackToDashboard) onBackToDashboard();
                    }}
                    className="flex items-center justify-center gap-2 p-3.5 bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-xl font-bold text-sm transition-colors cursor-pointer"
                  >
                    Próxima Lição
                    <ArrowRightCircle className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ) : !showQuiz ? (
              <motion.div
                key={`section-${currentSection}`}
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.16 }}
                className="space-y-6 max-w-4xl"
              >
                {/* Header Row: Section Counter + Persistent Interactive Voice Tutor Bar */}
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-sky-400 font-mono text-xs font-semibold tabular-nums">
                      <BookOpen className="w-4 h-4" />
                      <span>
                        Seção {currentSection + 1} de {lesson.sections.length}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Persistent Auto-Narration Toggle */}
                      <button
                        type="button"
                        onClick={handleToggleAutoLesson}
                        title={
                          tutorPrefs.autoLessonNarration
                            ? 'Desativar narração automática ao abrir ou avançar seções'
                            : 'Ativar narração automática ao abrir ou avançar seções'
                        }
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          tutorPrefs.autoLessonNarration
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-[#121b2b] border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>
                          Tutor Auto: {tutorPrefs.autoLessonNarration ? 'Ligado' : 'Desligado'}
                        </span>
                      </button>

                      {/* Segmented Narration Mode Selector (Persisted in SQLite) */}
                      <div
                        className="flex items-center gap-1 p-1 bg-[#0b101b] border border-slate-800 rounded-xl"
                        role="group"
                        aria-label="Modo de narração da aula"
                      >
                        {MODE_OPTIONS.map((opt) => {
                          const active = tutorPrefs.lessonMode === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleSelectLessonMode(opt.id)}
                              title={opt.title}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                active
                                  ? 'bg-sky-500 text-slate-950'
                                  : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Primary Play / Stop Button */}
                      <button
                        type="button"
                        onClick={handleToggleListenButton}
                        disabled={isLoadingCurrentExplanation && !isLessonSpeaking}
                        className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                          isLessonSpeaking
                            ? 'bg-sky-500 border-sky-400 text-slate-950'
                            : 'bg-[#121b2b] border-slate-800 text-slate-200 hover:text-white hover:border-slate-700'
                        }`}
                        title={isLessonSpeaking ? 'Parar leitura' : 'Ouvir no modo selecionado'}
                      >
                        {isLoadingCurrentExplanation && !isLessonSpeaking ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : isLessonSpeaking ? (
                          <VolumeX className="w-4 h-4" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                        <span>{isLessonSpeaking ? 'Parar' : 'Ouvir'}</span>
                      </button>

                      {/* Optional AI Refresh Explanation Button */}
                      {tutorPrefs.lessonMode !== 'read' && aiOnline && (
                        <button
                          type="button"
                          onClick={handleRegenerateExplanation}
                          disabled={isLoadingCurrentExplanation}
                          title="Gerar nova explicação do Tutor com IA e atualizar o cache SQLite"
                          className="p-2 rounded-xl bg-[#121b2b] border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-colors shrink-0 cursor-pointer disabled:opacity-40"
                        >
                          <RefreshCw
                            className={`w-4 h-4 ${isLoadingCurrentExplanation ? 'animate-spin' : ''}`}
                          />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openPanelTab('notes')}
                        className={`lg:hidden p-2 rounded-xl border transition-colors shrink-0 cursor-pointer ${
                          isChatOpen && sidePanelTab === 'notes'
                            ? 'bg-sky-500 border-sky-400 text-slate-950'
                            : 'bg-[#121b2b] border-slate-800 text-slate-300 hover:text-white'
                        }`}
                        title="Anotações da lição"
                      >
                        <NotebookPen className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => openPanelTab('chat')}
                        className={`lg:hidden p-2 rounded-xl border transition-colors shrink-0 cursor-pointer ${
                          isChatOpen && sidePanelTab === 'chat'
                            ? 'bg-sky-500 border-sky-400 text-slate-950'
                            : 'bg-[#121b2b] border-slate-800 text-slate-300 hover:text-white'
                        }`}
                        title="Abrir chat com o Tutor"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {ttsStatus && (
                  <div className="bg-sky-500/10 border border-sky-500/25 rounded-xl p-3 flex items-center gap-2.5 text-sky-200 text-xs font-medium">
                    <Loader2 className="w-4 h-4 text-sky-400 animate-spin shrink-0" />
                    <span>{ttsStatus}</span>
                  </div>
                )}

                {ttsError && (
                  <ExpandableErrorBanner
                    message={ttsError.message}
                    entry={ttsError.entry}
                    onOpenHistory={() => window.dispatchEvent(new Event('ctfl-open-error-log'))}
                    onDismiss={() => setTtsError(null)}
                  />
                )}

                <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight leading-snug">
                  {lesson.sections[currentSection].subtitle}
                </h1>

                <div className="prose prose-invert max-w-none text-slate-300 text-base leading-relaxed">
                  <ReactMarkdown>{lesson.sections[currentSection].content}</ReactMarkdown>
                </div>

                {lesson.sections[currentSection].keyConcepts.length > 0 && (
                  <div className="bg-[#121b2b] rounded-xl p-5 border border-slate-800 space-y-3">
                    <div className="flex items-center gap-2 text-sky-400 font-semibold text-xs">
                      <Lightbulb className="w-4 h-4" />
                      <span>Conceitos-Chave (Clique em qualquer termo para ver definição, ouvir ou criar flashcard)</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {lesson.sections[currentSection].keyConcepts.map((concept, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setActiveConcept(concept)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/12 border border-sky-500/30 text-sky-300 hover:bg-sky-500/25 hover:text-white text-xs font-semibold transition-all cursor-pointer shadow-sm"
                        >
                          <Lightbulb className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                          <span>{concept}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setShowFullSyllabusText((prev) => !prev)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#121b2b] border border-slate-800 hover:border-sky-500/40 text-xs font-semibold text-sky-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4 text-sky-400" />
                    <span>{showFullSyllabusText ? 'Ocultar Texto na Íntegra (Syllabus)' : 'Ver Texto na Íntegra (Syllabus Oficial)'}</span>
                  </button>
                </div>

                {showFullSyllabusText && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-[#0b101b] border border-sky-500/30 rounded-2xl p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-sky-400 uppercase tracking-widest">
                        <BookOpen className="w-4 h-4" />
                        <span>Referência Oficial Completa — ISTQB CTFL v4.0.1 ({lesson.title})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowFullSyllabusText(false)}
                        className="text-slate-400 hover:text-white cursor-pointer"
                      >
                        <CloseIcon className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="space-y-3 text-sm text-slate-300 leading-relaxed font-sans">
                      <p>
                        <strong>Definição e Contexto do Syllabus (v4.0.1):</strong> Esta seção aborda em profundidade os conceitos fundamentais exigidos pelo exame de certificação ISTQB. O entendimento rigoroso desta matéria é essencial para a aplicação prática em testes de software e resolução de questões K1 a K3.
                      </p>
                      <p>
                        <em>Conteúdo detalhado da lição <strong>{lesson.title}</strong> — {lesson.sections[currentSection]?.subtitle}:</em>
                      </p>
                      <div className="p-4 bg-black/40 rounded-xl border border-white/5 space-y-2">
                        <div className="prose prose-invert max-w-none text-slate-300 text-sm leading-relaxed">
                          <ReactMarkdown>{lesson.sections[currentSection]?.content}</ReactMarkdown>
                        </div>
                        {lesson.sections[currentSection]?.keyConcepts.length > 0 && (
                          <div className="pt-3 border-t border-white/5">
                            <span className="text-xs font-bold text-emerald-400 block mb-1">Pontos Críticos para o Exame:</span>
                            <ul className="list-disc pl-4 space-y-1 text-xs text-slate-300">
                              {lesson.sections[currentSection].keyConcepts.map((c, i) => (
                                <li key={i}>{c}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 italic">
                        Dica do Mentor: Ao estudar o texto na íntegra, relacione cada conceito aos produtos de trabalho (work products) correspondentes no seu projeto atual.
                      </p>
                    </div>
                  </motion.div>
                )}

                {/* Tutor Spoken Explanation Preview Card */}
                {showExplanationCard && (
                  <div className="bg-[#0b101b] rounded-xl p-5 border border-slate-800 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span className="font-semibold text-sky-400">Explicação do Tutor</span>
                        <span aria-hidden="true">·</span>
                        <span>Exemplo &amp; Dica de Prova</span>
                        {activeExplanation && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{SOURCE_LABELS[activeExplanation.source]}</span>
                          </>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {activeExplanation && (
                          <button
                            type="button"
                            onClick={() =>
                              isLessonSpeaking
                                ? stopSpeech()
                                : void playSectionByMode(currentSection, 'explain')
                            }
                            className="text-xs font-semibold text-sky-400 hover:text-sky-300 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            {isLessonSpeaking ? 'Parar áudio' : 'Ouvir explicação'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setShowExplanationCard(false)}
                          className="text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                          title="Ocultar explicação"
                        >
                          <CloseIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {isLoadingCurrentExplanation && !activeExplanation ? (
                      <div className="flex items-center gap-2 text-xs text-slate-400 py-1">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
                        <span>Preparando explicação didática e exemplo prático...</span>
                      </div>
                    ) : activeExplanation ? (
                      <p className="text-sm text-slate-200 leading-relaxed">
                        {activeExplanation.text}
                      </p>
                    ) : null}
                  </div>
                )}

                {!showExplanationCard && (
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowExplanationCard(true);
                        void loadExplanationForSection(currentSection);
                      }}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#121b2b] border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                      <span>Ver explicação do Tutor com exemplo prático</span>
                    </button>
                  </div>
                )}

                {/* Practical Examples on the final section */}
                {currentSection === lesson.sections.length - 1 &&
                  Array.isArray(lesson.examples) &&
                  lesson.examples.length > 0 && (
                    <div className="space-y-3 pt-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                        <FlaskConical className="w-4 h-4" />
                        <span>Aplicação Prática em Projetos</span>
                      </div>
                      <div className="grid grid-cols-1 gap-3">
                        {lesson.examples.map((ex, idx) => (
                          <div
                            key={idx}
                            className="bg-[#121b2b] border border-slate-800 rounded-xl p-4 space-y-1"
                          >
                            <h3 className="text-sm font-semibold text-white">{ex.title}</h3>
                            <p className="text-sm text-slate-300 leading-relaxed">
                              {ex.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
              </motion.div>
            ) : (
              <motion.div
                key="quiz"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.16 }}
                className="space-y-8 max-w-2xl mx-auto"
              >
                <div className="text-center space-y-2">
                  <div className="inline-flex p-3 bg-sky-500/15 border border-sky-500/25 rounded-2xl">
                    <HelpCircle className="w-7 h-7 text-sky-400" />
                  </div>
                  <h2 className="text-2xl font-display font-bold text-white">Desafio de Fixação</h2>
                  <p className="text-slate-400 text-sm">Valide o conhecimento adquirido nesta aula.</p>
                </div>

                <div className="space-y-8">
                  {lesson.quiz.map((q, qIndex) => (
                    <div key={qIndex} className="space-y-3">
                      <h3 className="text-base font-bold text-white">
                        <span className="font-mono text-sky-400 mr-1.5 tabular-nums">
                          {qIndex + 1}.
                        </span>
                        {q.question}
                      </h3>
                      <div className="grid gap-2.5">
                        {q.options.map((option, oIndex) => {
                          const isSelected = quizAnswers[qIndex] === oIndex;
                          const isCorrect = quizResult && oIndex === q.correctIndex;
                          const isWrong = quizResult && isSelected && oIndex !== q.correctIndex;

                          return (
                            <button
                              key={oIndex}
                              type="button"
                              onClick={() => !quizResult && handleQuizAnswer(qIndex, oIndex)}
                              className={`p-4 text-left rounded-xl border transition-colors font-medium text-sm cursor-pointer ${
                                isCorrect
                                  ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200 font-semibold'
                                  : isWrong
                                    ? 'border-rose-400 bg-rose-500/15 text-rose-200'
                                    : isSelected
                                      ? 'border-sky-400 bg-sky-500/15 text-white font-semibold'
                                      : 'border-slate-800 bg-[#121b2b] hover:border-slate-700 text-slate-300'
                              }`}
                            >
                              <div className="flex justify-between items-center gap-3">
                                <span>{option}</span>
                                {isCorrect && (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      {quizResult && (
                        <div className="bg-[#090d16] p-4 rounded-xl text-xs text-slate-300 border border-slate-800">
                          <strong className="text-slate-100 block mb-1">Explicação</strong>
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {!quizResult ? (
                  <div className="flex justify-center pt-2">
                    <button
                      type="button"
                      onClick={finishQuiz}
                      disabled={Object.keys(quizAnswers).length < lesson.quiz.length}
                      className="bg-sky-500 hover:bg-sky-400 text-slate-950 px-8 py-3.5 rounded-xl font-bold text-sm transition-colors disabled:opacity-30 cursor-pointer"
                    >
                      Encerrar Quiz
                    </button>
                  </div>
                ) : (
                  <div className="text-center space-y-5 pt-6 border-t border-slate-800">
                    <div>
                      <span className="text-xs font-mono text-slate-400 block">Sua Pontuação</span>
                      <div className="text-4xl font-display font-bold text-white tabular-nums mt-1">
                        {quizResult.correct} / {quizResult.total}
                      </div>
                    </div>
                    <p className="text-slate-300 text-sm">
                      {quizResult.correct / quizResult.total >= 0.6
                        ? 'Excelente domínio do conteúdo.'
                        : 'Quase lá. Revise as seções e tente novamente.'}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleBackToSection()}
                        className="px-5 py-2.5 rounded-xl bg-[#121b2b] border border-slate-800 text-xs font-semibold text-slate-200 hover:border-slate-700 transition-colors cursor-pointer flex items-center gap-2"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        Revisar Seções
                      </button>
                      {quizResult.correct / quizResult.total < 0.6 && (
                        <button
                          type="button"
                          onClick={() => {
                            setQuizAnswers({});
                            setQuizResult(null);
                          }}
                          className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
                        >
                          Refazer Quiz
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {!showCompletionOptions && (
          <div className="px-6 py-4 border-t border-slate-800/80 bg-[#0b101b] flex justify-between items-center shrink-0">
            {!showQuiz ? (
              <>
                <button
                  type="button"
                  onClick={handlePrevious}
                  disabled={currentSection === 0}
                  className="flex items-center gap-1.5 font-semibold text-xs text-slate-400 hover:text-white disabled:opacity-0 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Anterior
                </button>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => openPanelTab('notes')}
                    className={`hidden lg:flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      isChatOpen && sidePanelTab === 'notes'
                        ? 'bg-sky-500 border-sky-400 text-slate-950'
                        : 'bg-[#121b2b] border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    <NotebookPen className="w-4 h-4" />
                    <span>Notas{lessonNotes.length > 0 ? ` (${lessonNotes.length})` : ''}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openPanelTab('chat')}
                    className={`hidden lg:flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      isChatOpen && sidePanelTab === 'chat'
                        ? 'bg-sky-500 border-sky-400 text-slate-950'
                        : 'bg-[#121b2b] border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4" />
                    Dúvida?
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="bg-sky-500 hover:bg-sky-400 text-slate-950 px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-colors text-xs cursor-pointer"
                  >
                    {currentSection < lesson.sections.length - 1 ? 'Próxima Seção' : 'Ir para o Quiz'}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleBackToSection()}
                  className="flex items-center gap-1.5 font-semibold text-xs text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Voltar à Seção
                </button>
                <div className="hidden sm:block text-slate-500 text-xs font-mono">
                  {hasCompleted ? 'Modo Revisão' : 'Avaliação'}
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => openPanelTab('notes')}
                    className={`hidden lg:flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      isChatOpen && sidePanelTab === 'notes'
                        ? 'bg-sky-500 border-sky-400 text-slate-950'
                        : 'bg-[#121b2b] border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    <NotebookPen className="w-4 h-4" />
                    <span>Notas{lessonNotes.length > 0 ? ` (${lessonNotes.length})` : ''}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openPanelTab('chat')}
                    className={`hidden lg:flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      isChatOpen && sidePanelTab === 'chat'
                        ? 'bg-sky-500 border-sky-400 text-slate-950'
                        : 'bg-[#121b2b] border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4" />
                    Dúvida?
                  </button>
                  {hasCompleted && (
                    <button
                      type="button"
                      onClick={() => setShowCompletionOptions(true)}
                      className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 px-4 py-2 rounded-xl text-xs font-semibold hover:bg-emerald-500/25 transition-colors cursor-pointer"
                    >
                      Conclusão
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Side Panel: Tutor Chat & Lesson Notes */}
      <AnimatePresence>
        {isChatOpen && (
          <motion.div
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 40, opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="w-full lg:w-96 flex flex-col astryx-panel overflow-hidden h-[480px] lg:h-full min-h-0 shrink-0"
          >
            {/* Panel Header + Tab Switcher */}
            <div className="p-3.5 border-b border-slate-800 bg-[#121b2b] space-y-2.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div
                  className="flex items-center gap-1 p-0.5 bg-[#090d16] border border-slate-800 rounded-lg"
                  role="tablist"
                >
                  <button
                    type="button"
                    onClick={() => setSidePanelTab('chat')}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      sidePanelTab === 'chat'
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{aiOnline ? 'Mentor IA' : 'Mentor Offline'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSidePanelTab('notes')}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      sidePanelTab === 'notes'
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <NotebookPen className="w-3.5 h-3.5" />
                    <span>Notas ({lessonNotes.length})</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {sidePanelTab === 'chat' && (
                    <button
                      type="button"
                      onClick={handleToggleAutoChatVoice}
                      title={
                        tutorPrefs.autoChatNarration
                          ? 'Desativar narração automática das respostas no chat'
                          : 'Narrar automaticamente todas as novas respostas do Tutor'
                      }
                      className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        tutorPrefs.autoChatNarration
                          ? 'bg-sky-500 border-sky-400 text-slate-950'
                          : 'bg-[#090d16] border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                      }`}
                    >
                      {tutorPrefs.autoChatNarration ? (
                        <Volume2 className="w-3.5 h-3.5" />
                      ) : (
                        <VolumeX className="w-3.5 h-3.5" />
                      )}
                      <span>Auto-voz</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsChatOpen(false)}
                    className="p-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
                    title="Fechar painel"
                  >
                    <CloseIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {sidePanelTab === 'chat' && (
                <span
                  className={`text-[11px] font-mono block truncate ${
                    aiOnline ? 'text-emerald-400' : 'text-sky-400'
                  }`}
                >
                  {aiOnline ? `Conectado · ${aiSettings.provider}` : 'Base Inteligente CTFL v4.0.1'}
                </span>
              )}
            </div>

            {sidePanelTab === 'chat' ? (
              <>
                <div
                  ref={chatScrollRef}
                  className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5 custom-scrollbar"
                >
                  {messages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                      <MessageCircle className="w-8 h-8 text-slate-700" />
                      <div>
                        <p className="text-sm font-semibold text-slate-300">Tire suas dúvidas</p>
                        <p className="text-xs text-slate-500 mt-1">
                          Pergunte qualquer conceito sobre esta seção ou salve respostas como nota ou flashcard.
                        </p>
                      </div>
                    </div>
                  )}
                  {messages.map((m, i) => {
                    const isThisMessageSpeaking = isSpeaking && speakingOrigin === i;
                    const isSavedNote = Boolean(savedMsgIndices[i]);
                    return (
                      <div
                        key={i}
                        className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[92%] p-3.5 rounded-xl text-sm leading-relaxed ${
                            m.role === 'user'
                              ? 'bg-sky-500 text-slate-950 font-medium'
                              : 'bg-[#121b2b] text-slate-200 border border-slate-800'
                          }`}
                        >
                          {m.role === 'user' ? (
                            m.text
                          ) : (
                            <div className="space-y-2.5">
                              <div className="prose prose-sm prose-invert max-w-none leading-relaxed [&>p]:my-1.5 [&>p:first-child]:mt-0 [&>p:last-child]:mb-0 [&>ul]:my-1.5 [&>ul]:list-disc [&>ul]:pl-4 [&>ol]:my-1.5 [&>ol]:list-decimal [&>ol]:pl-4 [&_strong]:text-white [&_strong]:font-semibold">
                                <ReactMarkdown>{m.text}</ReactMarkdown>
                              </div>
                              <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                  <button
                                    type="button"
                                    onClick={() => void handleSaveTutorReplyAsNote(i, m.text)}
                                    className={`inline-flex items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                                      isSavedNote
                                        ? 'text-emerald-400'
                                        : 'text-slate-400 hover:text-white'
                                    }`}
                                  >
                                    {isSavedNote ? (
                                      <Check className="w-3 h-3" />
                                    ) : (
                                      <NotebookPen className="w-3 h-3" />
                                    )}
                                    <span>{isSavedNote ? 'Nota salva' : 'Salvar nota'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenQuickCardFromChat(i, m.text)}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-sky-300 transition-colors cursor-pointer"
                                  >
                                    <CreditCard className="w-3 h-3" />
                                    <span>Virar card</span>
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    isThisMessageSpeaking
                                      ? stopSpeech()
                                      : speakSingleMessage(m.text, i)
                                  }
                                  className={`inline-flex items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                                    isThisMessageSpeaking
                                      ? 'text-sky-400'
                                      : 'text-slate-400 hover:text-white'
                                  }`}
                                >
                                  {isThisMessageSpeaking ? (
                                    <VolumeX className="w-3.5 h-3.5" />
                                  ) : (
                                    <Volume2 className="w-3.5 h-3.5" />
                                  )}
                                  <span>{isThisMessageSpeaking ? 'Parar' : 'Ouvir'}</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {isTyping && (
                    <div className="flex justify-start">
                      <div className="bg-[#121b2b] px-3.5 py-2.5 rounded-xl border border-slate-800 text-xs text-slate-400">
                        Processando resposta...
                      </div>
                    </div>
                  )}
                </div>

                <form
                  onSubmit={handleAskTutor}
                  className="p-3.5 border-t border-slate-800 bg-[#0b101b] shrink-0"
                >
                  <div className="relative">
                    <input
                      type="text"
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      placeholder="Sua pergunta..."
                      className="w-full bg-[#090d16] border border-slate-800 rounded-xl py-2.5 pl-3.5 pr-11 text-sm text-white focus:outline-none focus:border-sky-400 placeholder:text-slate-600 transition-colors"
                    />
                    <button
                      type="submit"
                      disabled={!question.trim() || isTyping}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-lg disabled:opacity-30 transition-colors cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                  {/* Inline Quick Flashcard Converter */}
                  {quickCardDraft && (
                    <form
                      onSubmit={handleSaveQuickCard}
                      className="p-3.5 rounded-xl bg-[#121b2b] border border-sky-500/40 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-sky-400 flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5" />
                          Novo Flashcard (SM-2)
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuickCardDraft(null)}
                          className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                      <input
                        type="text"
                        value={quickCardDraft.front}
                        onChange={(e) =>
                          setQuickCardDraft((d) => (d ? { ...d, front: e.target.value } : d))
                        }
                        placeholder="Pergunta (frente)"
                        className="w-full bg-[#090d16] border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-400"
                      />
                      <textarea
                        rows={3}
                        value={quickCardDraft.back}
                        onChange={(e) =>
                          setQuickCardDraft((d) => (d ? { ...d, back: e.target.value } : d))
                        }
                        placeholder="Resposta (verso)"
                        className="w-full bg-[#090d16] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-400 resize-none"
                      />
                      <button
                        type="submit"
                        disabled={
                          savingQuickCard ||
                          !quickCardDraft.front.trim() ||
                          !quickCardDraft.back.trim()
                        }
                        className="w-full py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors disabled:opacity-40 cursor-pointer"
                      >
                        {savingQuickCard ? 'Salvando...' : 'Adicionar aos Flashcards'}
                      </button>
                    </form>
                  )}

                  {notesFeedback && (
                    <div className="p-2.5 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center justify-between">
                      <span>{notesFeedback}</span>
                      <button
                        type="button"
                        onClick={() => setNotesFeedback(null)}
                        className="text-emerald-200 hover:text-white cursor-pointer"
                      >
                        <CloseIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Quick Note Form */}
                  <form onSubmit={handleSaveLessonNote} className="space-y-2.5">
                    <input
                      type="text"
                      value={noteTitleDraft}
                      onChange={(e) => setNoteTitleDraft(e.target.value)}
                      placeholder="Título da nota (opcional)"
                      className="w-full bg-[#090d16] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-400"
                    />
                    <textarea
                      rows={3}
                      value={noteContentDraft}
                      onChange={(e) => setNoteContentDraft(e.target.value)}
                      placeholder={`Anote macetes de "${lesson.sections[currentSection]?.subtitle || lessonKey}"...`}
                      className="w-full bg-[#090d16] border border-slate-800 rounded-xl p-3 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-sky-400 resize-none leading-relaxed"
                    />
                    <button
                      type="submit"
                      disabled={savingLessonNote || !noteContentDraft.trim()}
                      className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingLessonNote ? 'Salvando...' : 'Salvar Nota da Lição'}</span>
                    </button>
                  </form>

                  {/* Saved Notes for this Lesson */}
                  <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
                    <p className="text-[11px] font-semibold text-slate-400">
                      Notas desta lição ({lessonNotes.length})
                    </p>
                    {lessonNotes.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        Nenhuma nota ainda para esta lição. Escreva acima ou salve respostas do Mentor.
                      </p>
                    ) : (
                      lessonNotes.map((note) => (
                        <div
                          key={note.id}
                          className="p-3 rounded-xl bg-[#121b2b] border border-slate-800 space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-xs font-semibold text-white">{note.title}</h4>
                            <button
                              type="button"
                              onClick={() => void deleteStudyNote(note.id)}
                              className="text-slate-500 hover:text-rose-400 transition-colors cursor-pointer shrink-0"
                              title="Excluir nota"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">
                            {note.content}
                          </p>
                          <div className="pt-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleOpenQuickCardFromNote(note)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
                            >
                              <CreditCard className="w-3 h-3" />
                              <span>Virar Flashcard</span>
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <ConceptDetailModal
        concept={activeConcept}
        lessonTitle={lessonKey}
        onClose={() => setActiveConcept(null)}
        onAskTutor={() => {
          setIsChatOpen(true);
          setSidePanelTab('chat');
        }}
      />
    </div>
  );
};
