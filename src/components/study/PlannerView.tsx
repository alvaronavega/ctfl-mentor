import React from 'react';
import {
  BookOpen,
  PlayCircle,
  ArrowRight,
  Brain,
  Flame,
  Sparkles,
  Bell,
  Circle,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import { MODULES } from '../../constants';
import { StudyReminder } from '../../services/storeService';

interface PlannerAction {
  type: 'review' | 'lesson' | 'exam';
  topic?: string;
}

function getTodayDateString(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDatePtBr(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}`;
}

export const PlannerView = ({
  flashcards,
  completedLessons = 0,
  reminders = [],
  onToggleReminder,
  onOpenRemindersTab,
  onAction,
}: {
  flashcards: any[];
  completedLessons: number;
  reminders?: StudyReminder[];
  onToggleReminder?: (rem: StudyReminder) => void;
  onOpenRemindersTab?: () => void;
  onAction: (action: PlannerAction) => void;
}) => {
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const [todayStr] = React.useState(() => getTodayDateString());
  const cardsToReview = flashcards.filter((c) => c.srsData.nextReview <= now).length;
  const pendingReminders = reminders.filter((r) => !r.done);
  const totalLessons = Math.max(
    1,
    MODULES.reduce((acc, m) => acc + m.lessons.length, 0)
  );
  const progressPct = Math.round((completedLessons / totalLessons) * 100);

  const getNextLessonSuggestion = () => {
    const allLessons = MODULES.flatMap((m) => m.lessons);
    return allLessons[completedLessons] || 'Revisão Geral do Currículo';
  };

  const nextLesson = getNextLessonSuggestion();

  return (
    <div className="h-full flex flex-col gap-4 min-h-0 overflow-y-auto lg:overflow-hidden">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80 shrink-0">
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight">
            Cronograma de Estudo
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-0.5">
            Sequência recomendada com base na sua retenção e avanço no Syllabus 4.0.1.
          </p>
        </div>

        <div className="astryx-card px-4 py-2.5 flex items-center gap-2.5 shrink-0">
          <Flame className="w-4 h-4 text-emerald-400" />
          <div className="text-xs">
            <span className="text-slate-400">Progresso atual: </span>
            <span className="font-mono font-bold text-white tabular-nums">{progressPct}%</span>
          </div>
        </div>
      </header>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Priorities */}
        <div className="lg:col-span-7 min-h-0 lg:overflow-y-auto custom-scrollbar space-y-3 pr-1">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-400">Prioridades do Dia</h2>
            {onOpenRemindersTab && (
              <button
                type="button"
                onClick={onOpenRemindersTab}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300 cursor-pointer whitespace-nowrap"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Gerenciar lembretes</span>
              </button>
            )}
          </div>

          {cardsToReview > 0 && (
            <button
              type="button"
              onClick={() => onAction({ type: 'review' })}
              className="w-full text-left astryx-panel p-5 border-amber-500/30 hover:border-amber-400/50 transition-colors group flex flex-col gap-3 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-400">
                    <Brain className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-display font-bold text-white">
                      Revisão Espaçada Pendente
                    </h3>
                    <span className="text-xs font-mono text-amber-400 tabular-nums">
                      {cardsToReview} flashcards aguardando revisão
                    </span>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all" />
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Revisar os cards vencidos hoje consolida a memória de longo prazo antes de avançar para novos tópicos.
              </p>
            </button>
          )}

          {pendingReminders.length > 0 && (
            <div className="astryx-panel p-5 space-y-3 border-slate-700/80">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-sky-500/15 text-sky-400 shrink-0">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-display font-bold text-white">
                      Lembretes de Estudo ({pendingReminders.length})
                    </h3>
                    <p className="text-xs text-slate-400">
                      Metas pessoais registradas no seu Caderno
                    </p>
                  </div>
                </div>
                {onOpenRemindersTab && (
                  <button
                    type="button"
                    onClick={onOpenRemindersTab}
                    className="text-xs font-semibold text-slate-400 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Ver todos
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {pendingReminders.slice(0, 4).map((rem) => {
                  const isOverdue = Boolean(rem.dueDate && rem.dueDate < todayStr);
                  const isToday = Boolean(rem.dueDate && rem.dueDate === todayStr);

                  return (
                    <div
                      key={rem.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#121b2b] border border-slate-800/90"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => onToggleReminder?.(rem)}
                          title="Marcar como concluído"
                          className="mt-0.5 text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer shrink-0"
                        >
                          <Circle className="w-4 h-4" />
                        </button>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-100 leading-snug">
                            {rem.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1 text-[11px]">
                            {rem.dueDate && (
                              <span
                                className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                                  isOverdue
                                    ? 'text-rose-400'
                                    : isToday
                                    ? 'text-amber-300'
                                    : 'text-slate-400'
                                }`}
                              >
                                {isOverdue ? (
                                  <AlertTriangle className="w-3 h-3" />
                                ) : (
                                  <Clock className="w-3 h-3" />
                                )}
                                <span>
                                  {isOverdue
                                    ? `Atrasado · ${formatDatePtBr(rem.dueDate)}`
                                    : isToday
                                    ? 'Para hoje'
                                    : `Agendado · ${formatDatePtBr(rem.dueDate)}`}
                                </span>
                              </span>
                            )}
                            {rem.lessonTopic && (
                              <span className="text-sky-400 truncate max-w-[220px]">
                                {rem.lessonTopic}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {rem.lessonTopic && (
                        <button
                          type="button"
                          onClick={() => onAction({ type: 'lesson', topic: rem.lessonTopic })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 text-sky-300 text-[11px] font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          <span>Estudar</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => onAction({ type: 'lesson', topic: nextLesson })}
            className="w-full text-left astryx-panel p-5 border-sky-500/30 hover:border-sky-400/50 transition-colors group flex flex-col gap-3 cursor-pointer"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-sky-500/15 text-sky-400 shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-display font-bold text-white">
                    Próxima Lição Sugerida
                  </h3>
                  <p className="text-xs font-semibold text-sky-400 truncate">{nextLesson}</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-sky-400 group-hover:translate-x-0.5 transition-all shrink-0" />
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Avance na trilha sequencial do Syllabus ISTQB CTFL v4.0.1 e gere novos flashcards de fixação.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onAction({ type: 'exam' })}
            className="w-full text-left astryx-panel p-5 hover:border-slate-700 transition-colors group flex flex-col gap-3 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-slate-800 text-slate-200">
                  <PlayCircle className="w-5 h-5 text-sky-400" />
                </div>
                <div>
                  <h3 className="text-base font-display font-bold text-white">Simulado Rápido</h3>
                  <span className="text-xs text-slate-400">Questões mistas K1–K3</span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Treine gestão de tempo e interpretação de enunciados no estilo oficial da banca.
            </p>
          </button>
        </div>

        {/* Right: Insights & Heatmap */}
        <div className="lg:col-span-5 min-h-0 flex flex-col gap-4">
          <div className="astryx-panel p-5 space-y-4 shrink-0">
            <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-400" />
              Diagnóstico de Ritmo
            </h3>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[#121b2b] border border-slate-800">
                <p className="font-semibold text-white">Cobertura do Syllabus</p>
                <p className="text-slate-400 leading-relaxed mt-1 tabular-nums">
                  Você concluiu <strong className="text-slate-200">{progressPct}%</strong> das{' '}
                  {totalLessons} lições obrigatórias da versão 4.0.1.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#121b2b] border border-slate-800">
                <p className="font-semibold text-white">Foco em Defeitos Precoces</p>
                <p className="text-slate-400 leading-relaxed mt-1">
                  O teste estático reduz custos de correção antes da execução de código — não negligencie o Capítulo 3.
                </p>
              </div>
            </div>
          </div>

          <div className="astryx-panel p-5 flex-1 min-h-0 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-display font-bold text-white">Mapa de Consistência</h3>
              <span className="text-xs font-mono text-slate-400">Últimos 35 dias</span>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-mono text-slate-500 mb-1.5">
              {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((day, idx) => (
                <span key={idx}>{day}</span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5 flex-1 items-center">
              {[...Array(35)].map((_, i) => (
                <div
                  key={i}
                  className={`aspect-square w-full max-h-9 rounded-md border transition-colors ${
                    i < completedLessons
                      ? 'bg-sky-500/35 border-sky-400/40'
                      : 'bg-slate-800/50 border-slate-800'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
