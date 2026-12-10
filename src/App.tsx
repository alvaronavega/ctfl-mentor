/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppShell } from './components/layout/Shell';
import { Dashboard } from './components/dashboard/Overview';
import { LessonView } from './components/study/LessonView';
import { FlashcardView } from './components/study/FlashcardView';
import { PlannerView } from './components/study/PlannerView';
import { ExamView } from './components/study/ExamView';
import { NotesView } from './components/study/NotesView';
import { initialSRSData } from './lib/srs';
import {
  getUserProgress,
  saveFlashcard,
  getFlashcardsToReview,
  updateCardSRSData,
  addCompletedLesson,
  recordExamResult,
  getStudyReminders,
  saveStudyReminder,
  StudyReminder,
} from './services/storeService';
import { RefreshCw, AlertCircle, BookOpen, BrainCircuit, Volume2, ArrowRight, Sparkles } from 'lucide-react';
import { CurriculumView } from './components/study/CurriculumView';
import { generateLessonContent } from './lib/gemini';
import { motion } from 'motion/react';
import { MODULES, SYLLABUS_VERSION } from './constants';
import SettingsView from './components/settings/SettingsView';
import {
  getAISettings,
  getEnvKeyStatus,
  initClientConfig,
  isAIConfigured as checkAIConfigured,
  LocalUser,
  saveLocalUser,
} from './lib/geminiClient';
import { BrandMark, BrandBannerSVG } from './components/brand/BrandMark';
import { AppErrorEntry, installGlobalErrorCapture, recordAppError } from './lib/errorLog';
import { ExpandableErrorBanner } from './components/common/ErrorLogModal';

export default function App() {
  const [user, setUser] = React.useState<LocalUser | null>(null);
  const [loadingConfig, setLoadingConfig] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState('dashboard');
  const [currentLesson, setCurrentLesson] = React.useState<any>(null);
  const [flashcards, setFlashcards] = React.useState<any[]>([]);
  const [reminders, setReminders] = React.useState<StudyReminder[]>([]);
  const [notesInitialTab, setNotesInitialTab] = React.useState<'notes' | 'scratchpad' | 'reminders'>('notes');
  const [todayKey] = React.useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  });
  const [stats, setStats] = React.useState<any>(null);
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [lessonError, setLessonError] = React.useState<{
    message: string;
    entry: AppErrorEntry;
  } | null>(null);
  const [currentExamTopic, setCurrentExamTopic] = React.useState<string | null>(null);
  const [aiSettings, setAiSettings] = React.useState(() => getAISettings());
  const [, setEnvKeyStatus] = React.useState(() => getEnvKeyStatus());
  const [showFirstAccessModal, setShowFirstAccessModal] = React.useState(false);

  React.useEffect(() => {
    installGlobalErrorCapture();
    let active = true;
    initClientConfig()
      .then(({ localUser, aiSettings: loadedAi, envKeyStatus: loadedEnv }) => {
        if (!active) return;
        setUser(localUser);
        if (localUser && localUser.firstAccessShown === false) {
          setShowFirstAccessModal(true);
        }
        setAiSettings(loadedAi);
        setEnvKeyStatus(loadedEnv);
      })
      .finally(() => {
        if (active) setLoadingConfig(false);
      });

    const syncAISettings = () => {
      setAiSettings(getAISettings());
      setEnvKeyStatus(getEnvKeyStatus());
    };
    window.addEventListener('ctfl-ai-settings-updated', syncAISettings);
    return () => {
      active = false;
      window.removeEventListener('ctfl-ai-settings-updated', syncAISettings);
    };
  }, []);

  const loadDashboardData = React.useCallback(async () => {
    try {
      const [progress, initialCards, loadedReminders] = await Promise.all([
        getUserProgress(),
        getFlashcardsToReview(),
        getStudyReminders(),
      ]);
      setStats(progress || { completedLessons: [], readinessScore: 0 });
      setFlashcards(initialCards || []);
      setReminders(loadedReminders || []);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  }, []);

  React.useEffect(() => {
    if (!user) return;
    Promise.resolve().then(() => loadDashboardData());

    const handleSync = () => {
      loadDashboardData();
    };
    window.addEventListener('ctfl-flashcards-updated', handleSync);
    window.addEventListener('ctfl-reminders-updated', handleSync);
    return () => {
      window.removeEventListener('ctfl-flashcards-updated', handleSync);
      window.removeEventListener('ctfl-reminders-updated', handleSync);
    };
  }, [user, loadDashboardData]);

  const handleStartLocal = async (name: string) => {
    const newUser: LocalUser = { displayName: name, isGuest: true, firstAccessShown: false };
    try {
      await saveLocalUser(newUser);
    } catch (err) {
      console.error('Erro ao salvar usuário no banco:', err);
    }
    setUser(newUser);
    setShowFirstAccessModal(true);
  };

  const handleLessonGenerated = (lesson: any) => {
    if (lesson.custom) {
      if (lesson.isExam) {
        setCurrentExamTopic(lesson.title);
        setActiveTab('simulados');
        return;
      }
      generateSpecificLesson(lesson.title);
      return;
    }
    setCurrentLesson(lesson);
    setActiveTab('active-lesson');
  };

  const generateSpecificLesson = async (topic: string) => {
    setIsGenerating(true);
    setLessonError(null);
    setActiveTab('active-lesson');
    try {
      const lesson = await generateLessonContent(topic);
      setCurrentLesson(lesson);
    } catch (e: any) {
      console.error(e);
      const msg =
        e?.message || 'Erro ao gerar a lição. Verifique sua configuração de IA nas Configurações.';
      const currentAi = getAISettings();
      const entry = recordAppError('Gerar Aula', e, {
        topic,
        provider: currentAi.provider,
        model: currentAi.model,
      });
      setLessonError({ message: msg, entry });
      setActiveTab('modules');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLessonComplete = async () => {
    if (currentLesson && user) {
      await addCompletedLesson(currentLesson.canonicalTopic || currentLesson.title);

      if (currentLesson.flashcards) {
        for (const f of currentLesson.flashcards) {
          await saveFlashcard({
            front: f.front,
            back: f.back,
            lessonId: 'generated',
            srsData: initialSRSData(),
          });
        }
      }

      await loadDashboardData();
    }
  };

  const handleNextLesson = () => {
    if (!currentLesson) return;

    const allLessons = MODULES.flatMap((m) => m.lessons);
    const lookupTitle = (currentLesson.canonicalTopic || currentLesson.title || '').trim();
    const codePrefix = lookupTitle.match(/^(\d+\.\d+)/)?.[1];
    let currentIndex = allLessons.indexOf(lookupTitle);
    if (currentIndex === -1 && codePrefix) {
      currentIndex = allLessons.findIndex((t) => t.startsWith(codePrefix));
    }

    if (currentIndex !== -1 && currentIndex < allLessons.length - 1) {
      const nextTitle = allLessons[currentIndex + 1];
      generateSpecificLesson(nextTitle);
    } else {
      setActiveTab('dashboard');
    }
  };

  const handlePlannerAction = (action: any) => {
    switch (action.type) {
      case 'review':
        setActiveTab('flashcards');
        break;
      case 'lesson':
        if (action.topic) generateSpecificLesson(action.topic);
        break;
      case 'exam':
        setActiveTab('simulados');
        break;
    }
  };

  const updateCardSRS = async (id: string, srsData: any) => {
    await updateCardSRSData(id, srsData);
    setFlashcards((prev) => prev.filter((c) => c.id !== id));
    await loadDashboardData();
  };

  if (loadingConfig) {
    return (
      <div className="h-dvh w-full flex items-center justify-center bg-[#090d16] text-sky-400">
        <RefreshCw className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-dvh lg:h-dvh w-full bg-[#090d16] text-slate-100 flex flex-col justify-between p-6 lg:p-10 overflow-y-auto lg:overflow-hidden">
        {/* Clean Editorial Top Row */}
        <header className="max-w-6xl w-full mx-auto flex items-center justify-between gap-6 shrink-0">
          <div className="flex items-center gap-3">
            <BrandMark size="md" />
            <span className="font-display font-bold text-lg tracking-tight text-white whitespace-nowrap">
              CTFL Study Mentor
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
            <span>ISTQB Syllabus v{SYLLABUS_VERSION}</span>
            <span aria-hidden="true">·</span>
            <span>Execução Local</span>
          </div>
        </header>

        {/* Main 12-Column Split Onboarding */}
        <main className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center my-auto py-8 lg:py-0">
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <h1
                className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold text-white leading-[1.12] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Preparação estruturada para certificação CTFL {SYLLABUS_VERSION}
              </h1>
              <p className="text-slate-400 text-base leading-relaxed max-w-2xl">
                Estude os seis capítulos do syllabus oficial com lições interativas, revisão espaçada SM-2, simulados adaptativos e narração neural em português.
              </p>
            </div>

            <BrandBannerSVG className="max-w-xl" />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 max-w-xl">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Syllabus + RAG</span>
                </div>
                <p className="text-xs text-slate-400 leading-snug">
                  22 lições mapeadas e suporte a PDFs próprios.
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold">
                  <BrainCircuit className="w-3.5 h-3.5" />
                  <span>Memória SM-2</span>
                </div>
                <p className="text-xs text-slate-400 leading-snug">
                  Flashcards gerados e agendados por desempenho.
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold">
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Áudio pt-BR</span>
                </div>
                <p className="text-xs text-slate-400 leading-snug">
                  Vozes online com fallback neural local Kokoro e Piper.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="astryx-panel p-7 sm:p-8 space-y-6">
              <div className="space-y-1.5">
                <h2 className="font-display text-2xl font-bold text-white tracking-tight">
                  Iniciar Sessão de Estudo
                </h2>
                <p className="text-sm text-slate-400">
                  Informe seu nome para personalizar o painel de métricas e progresso.
                </p>
              </div>

              <form
                onSubmit={(e: any) => {
                  e.preventDefault();
                  const name = e.target.name.value?.trim() || 'Estudante';
                  handleStartLocal(name);
                }}
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <label
                    htmlFor="student-name"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    Nome do estudante
                  </label>
                  <input
                    id="student-name"
                    name="name"
                    placeholder="Ex: Alvaro"
                    autoFocus
                    className="w-full bg-[#090d16] border border-slate-800 rounded-xl py-3.5 px-4 text-white text-sm font-medium placeholder:text-slate-600 focus:outline-none focus:border-sky-400 transition-colors"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 py-3.5 px-6 rounded-xl font-bold text-sm transition-colors cursor-pointer"
                >
                  <span>Começar a Estudar</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <p className="text-xs text-slate-500 pt-2 border-t border-slate-800/80">
                Progresso e preferências são persistidos no SQLite local; chaves de API ficam somente no arquivo <code className="text-slate-300">.env</code> do servidor.
              </p>
            </div>
          </div>
        </main>

        <footer className="max-w-6xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 shrink-0">
          <span>CTFL Study Mentor — Desenvolvido por <strong className="text-slate-300">Alvaro Navega</strong></span>
          <div className="flex items-center gap-4">
            <a
              href="https://www.linkedin.com/in/alvaronavega/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sky-400 hover:text-sky-300 font-semibold transition-colors"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
              </svg>
              <span>LinkedIn</span>
            </a>
            <span className="font-mono">SQLite · Multi-Provider AI</span>
          </div>
        </footer>
      </div>
    );
  }

  const completedArray = stats?.completedLessons || [];
  const pendingReminders = reminders.filter((r) => !r.done);
  const overdueRemindersCount = pendingReminders.filter(
    (r) => Boolean(r.dueDate && r.dueDate < todayKey)
  ).length;

  const openRemindersWorkspace = () => {
    setNotesInitialTab('reminders');
    setActiveTab('notes');
  };

  const handleToggleReminder = async (rem: StudyReminder) => {
    try {
      await saveStudyReminder({ ...rem, done: !rem.done });
    } catch (err) {
      console.error('Erro ao atualizar lembrete:', err);
    }
  };

  const renderContent = () => {
    if (isGenerating) {
      return (
        <div className="h-full flex flex-col items-center justify-center space-y-5">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
            className="w-14 h-14 border-2 border-slate-800 border-t-sky-400 rounded-full"
          />
          <div className="text-center space-y-1">
            <h3 className="text-xl font-bold tracking-tight text-white">Preparando Lição...</h3>
            <p className="text-slate-400 text-sm">
              Estruturando os conceitos oficiais do Syllabus {SYLLABUS_VERSION}.
            </p>
          </div>
        </div>
      );
    }

    switch (activeTab) {
      case 'dashboard':
        return (
          <Dashboard
            user={user}
            statistics={stats}
            reviewCount={flashcards.filter((c) => c.srsData.nextReview <= Date.now()).length}
            pendingRemindersCount={pendingReminders.length}
            overdueRemindersCount={overdueRemindersCount}
            onOpenReminders={openRemindersWorkspace}
          />
        );
      case 'modules':
        return (
          <CurriculumView
            onLessonGenerated={handleLessonGenerated}
            completedLessons={completedArray}
          />
        );
      case 'active-lesson':
        return currentLesson ? (
          <LessonView
            key={currentLesson.title}
            lesson={currentLesson}
            onComplete={handleLessonComplete}
            onNext={handleNextLesson}
            onBackToDashboard={() => {
              setCurrentLesson(null);
              setActiveTab('dashboard');
            }}
          />
        ) : (
          <div className="h-full flex items-center justify-center text-slate-400 text-sm">
            Nenhuma aula ativa no momento.
          </div>
        );
      case 'flashcards':
        return (
          <FlashcardView
            flashcards={flashcards}
            onUpdate={updateCardSRS}
            onCardCreated={loadDashboardData}
            onBackToDashboard={() => setActiveTab('dashboard')}
          />
        );
      case 'simulados':
        return (
          <ExamView
            moduleTopic={currentExamTopic || undefined}
            onExamComplete={async (score) => {
              await recordExamResult(score);
              await loadDashboardData();
            }}
            onExit={() => {
              setCurrentExamTopic(null);
              setActiveTab('dashboard');
            }}
          />
        );
      case 'planner':
        return (
          <PlannerView
            flashcards={flashcards}
            completedLessons={completedArray.length}
            reminders={reminders}
            onToggleReminder={handleToggleReminder}
            onOpenRemindersTab={openRemindersWorkspace}
            onAction={handlePlannerAction}
          />
        );
      case 'notes':
        return (
          <NotesView
            key={`notes-${notesInitialTab}`}
            initialTab={notesInitialTab}
            onOpenLesson={(topic) => generateSpecificLesson(topic)}
          />
        );
      case 'settings':
        return <SettingsView />;
      default:
        return (
          <Dashboard
            user={user}
            statistics={stats}
            reviewCount={flashcards.length}
            pendingRemindersCount={pendingReminders.length}
            overdueRemindersCount={overdueRemindersCount}
            onOpenReminders={openRemindersWorkspace}
          />
        );
    }
  };

  const totalLessons = MODULES.reduce((acc, m) => acc + m.lessons.length, 0);
  const calculatedProgress = completedArray.length
    ? Math.round((completedArray.length / totalLessons) * 100)
    : 0;
  const aiReady = checkAIConfigured(aiSettings);

  return (
    <>
      <AppShell
        user={user}
        activeTab={activeTab}
        setActiveTab={(tab: string) => {
          if (tab === 'notes') setNotesInitialTab('notes');
          setActiveTab(tab);
        }}
        progress={calculatedProgress}
      >
        {!aiReady && activeTab !== 'settings' && (
          <div className="mb-4 shrink-0 bg-[#121b2b] border border-amber-500/30 rounded-xl px-4 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <p className="text-xs text-slate-300 leading-snug">
                <strong className="text-white">Modo Estudo Offline:</strong> todas as 22 lições do Syllabus, tutor offline inteligente, simulados e flashcards estão ativos. Configure um provedor em <span className="text-amber-300 font-semibold">Configurações</span> para aulas inéditas sob medida com IA.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="shrink-0 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs px-4 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Configurar IA
            </button>
          </div>
        )}
        {lessonError && (
          <ExpandableErrorBanner
            className="mb-4 shrink-0"
            message={lessonError.message}
            entry={lessonError.entry}
            onOpenHistory={() => window.dispatchEvent(new Event('ctfl-open-error-log'))}
            onDismiss={() => setLessonError(null)}
          />
        )}
        <div className="flex-1 min-h-0 flex flex-col">
          {renderContent()}
        </div>
      </AppShell>

      {showFirstAccessModal && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#131b2e] border border-sky-500/30 rounded-2xl max-w-xl w-full p-8 space-y-6 shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="p-3 bg-sky-500/15 text-sky-400 rounded-2xl border border-sky-500/30">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-sky-400">
                  Bem-vindo ao CTFL Study Mentor
                </span>
                <h2 className="text-xl font-black text-white">Guia de Primeiro Acesso</h2>
              </div>
            </div>

            <div className="space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
              <p>
                Parabéns por iniciar sua jornada rumo à certificação <strong className="text-white">ISTQB CTFL v4.0.1</strong>. Este sistema foi desenhado para garantir seu sucesso de forma eficiente e 100% offline:
              </p>

              <div className="space-y-3">
                <div className="flex gap-3 p-3 bg-black/30 rounded-xl border border-white/5">
                  <div className="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 font-bold flex items-center justify-center text-xs shrink-0">1</div>
                  <p className="text-xs text-slate-300 pt-0.5">
                    <strong className="text-white">Estude os 6 Capítulos (22 Lições):</strong> Acesse a aba <em>Módulos</em> para seguir a trilha oficial de estudos com explicações em áudio e RAG.
                  </p>
                </div>

                <div className="flex gap-3 p-3 bg-black/30 rounded-xl border border-white/5">
                  <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center text-xs shrink-0">2</div>
                  <p className="text-xs text-slate-300 pt-0.5">
                    <strong className="text-white">Repetição Espaçada SM-2:</strong> Revise flashcards gerados automaticamente após cada lição para gravar conceitos e armadilhas de prova na memória de longo prazo.
                  </p>
                </div>

                <div className="flex gap-3 p-3 bg-black/30 rounded-xl border border-white/5">
                  <div className="w-6 h-6 rounded-full bg-indigo-500/20 text-indigo-400 font-bold flex items-center justify-center text-xs shrink-0">3</div>
                  <p className="text-xs text-slate-300 pt-0.5">
                    <strong className="text-white">Simulados Adaptativos K1–K3:</strong> Valide seu preparo com simulados cronometrados e relatórios detalhados de desempenho.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={async () => {
                  if (user) {
                    const updated = { ...user, firstAccessShown: true };
                    setUser(updated);
                    await saveLocalUser(updated);
                  }
                  setShowFirstAccessModal(false);
                }}
                className="w-full sm:w-auto px-8 py-3.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-sky-500/20 cursor-pointer"
              >
                Começar Jornada de Estudo
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </>
  );
}
