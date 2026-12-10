import React from 'react';
import { CheckCircle, PlayCircle, ChevronRight, Lightbulb, ClipboardCheck, Sparkles } from 'lucide-react';
import { ContentIngestion } from './ContentIngestion';
import { MODULES } from '../../constants';

export const CurriculumView = ({
  onLessonGenerated,
  completedLessons = [],
}: {
  onLessonGenerated: (lesson: any) => void;
  completedLessons?: string[];
}) => {
  const [selectedModuleId, setSelectedModuleId] = React.useState<number | 'all'>('all');
  const [showIngestion, setShowIngestion] = React.useState(false);

  const visibleModules =
    selectedModuleId === 'all'
      ? MODULES
      : MODULES.filter((m) => m.id === selectedModuleId);

  return (
    <div className="h-full flex flex-col gap-4 min-h-0 overflow-y-auto lg:overflow-hidden">
      {/* Compact Header + Chapter Filter Bar + Ingestion Toggle */}
      <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-slate-800/80 shrink-0">
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight">
            Módulos de Estudo CTFL 4.0.1
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-0.5">
            Selecione uma lição oficial ou gere uma aula personalizada a partir de texto ou PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowIngestion((prev) => !prev)}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-xl border transition-all flex items-center gap-2 cursor-pointer ${
              showIngestion
                ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                : 'bg-[#0f1623] border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span>{showIngestion ? 'Ocultar Novo Conteúdo' : 'Gerar Aula / PDF'}</span>
          </button>

          <div className="flex items-center gap-1 p-1 bg-[#0f1623] border border-slate-800 rounded-xl overflow-x-auto max-w-full shrink-0">
            <button
              type="button"
              onClick={() => setSelectedModuleId('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedModuleId === 'all'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Todos
            </button>
            {MODULES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedModuleId(m.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                  selectedModuleId === m.id
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Cap. {m.id}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Split Workspace: Modules occupy full 12 cols by default or 8 cols when ContentIngestion is open */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div
          className={`${
            showIngestion ? 'lg:col-span-8' : 'lg:col-span-12'
          } min-h-0 lg:overflow-y-auto custom-scrollbar lg:pr-1 space-y-4 transition-all duration-300`}
        >
          {visibleModules.map((module) => {
            const moduleLessons = module.lessons;
            const completedInModule = moduleLessons.filter((l) =>
              completedLessons.includes(l)
            );
            const isModuleComplete = completedInModule.length === moduleLessons.length;
            const pct = Math.round((completedInModule.length / moduleLessons.length) * 100);

            return (
              <div key={module.id} className="astryx-panel overflow-hidden">
                <div className="px-5 py-4 bg-[#121b2b] border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-mono font-bold text-sm shrink-0 ${
                        isModuleComplete
                          ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400'
                          : 'bg-sky-500/15 border border-sky-500/30 text-sky-400'
                      }`}
                    >
                      {isModuleComplete ? <CheckCircle className="w-4 h-4" /> : module.id}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base font-display font-bold text-white truncate">
                        {module.title}
                      </h2>
                      <div className="flex items-center gap-2.5 mt-1">
                        <div className="w-24 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-500 ${
                              isModuleComplete ? 'bg-emerald-400' : 'bg-sky-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-mono text-slate-400 tabular-nums">
                          {completedInModule.length}/{moduleLessons.length} concluídas
                        </span>
                      </div>
                    </div>
                  </div>

                  {isModuleComplete ? (
                    <button
                      type="button"
                      onClick={() =>
                        onLessonGenerated({
                          title: `Prova do Módulo ${module.id}: ${module.title}`,
                          custom: true,
                          isExam: true,
                        })
                      }
                      className="px-3.5 py-2 bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      Prova do Módulo
                    </button>
                  ) : (
                    <span className="text-xs font-mono text-slate-500 tabular-nums whitespace-nowrap shrink-0">
                      {module.lessons.length} lições
                    </span>
                  )}
                </div>

                <div className={`p-3.5 grid grid-cols-1 ${showIngestion ? 'md:grid-cols-2' : 'md:grid-cols-3'} gap-2.5`}>
                  {module.lessons.map((lesson, lIdx) => {
                    const isDone = completedLessons.includes(lesson);
                    return (
                      <button
                        key={lIdx}
                        type="button"
                        onClick={() => onLessonGenerated({ title: lesson, custom: true })}
                        className={`flex items-center gap-3 px-3.5 py-3 rounded-xl border transition-colors text-left group cursor-pointer ${
                          isDone
                            ? 'bg-emerald-500/8 border-emerald-500/25 hover:border-emerald-400/50'
                            : 'bg-[#121b2b]/60 border-slate-800/80 hover:bg-[#141d2e] hover:border-slate-700'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 flex items-center justify-center rounded-full shrink-0 ${
                            isDone
                              ? 'bg-emerald-400 text-slate-950'
                              : 'text-slate-500 group-hover:text-sky-400'
                          }`}
                        >
                          {isDone ? (
                            <CheckCircle className="w-3.5 h-3.5" />
                          ) : (
                            <PlayCircle className="w-4 h-4" />
                          )}
                        </div>
                        <span
                          className={`text-sm font-medium transition-colors line-clamp-1 ${
                            isDone
                              ? 'text-emerald-300'
                              : 'text-slate-200 group-hover:text-white'
                          }`}
                        >
                          {lesson}
                        </span>
                        <ChevronRight className="w-4 h-4 ml-auto text-slate-600 group-hover:text-slate-300 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Collapsible Side Ingestion & Mentor Tip Column */}
        {showIngestion && (
          <div className="lg:col-span-4 min-h-0 lg:overflow-y-auto custom-scrollbar flex flex-col gap-4">
            <ContentIngestion onLessonGenerated={onLessonGenerated} />

            <div className="astryx-panel p-4 bg-[#121b2b] shrink-0">
              <div className="flex items-center gap-2 mb-1.5">
                <Lightbulb className="w-4 h-4 text-sky-400 shrink-0" />
                <h3 className="font-display font-bold text-xs text-white">Dica de Preparação</h3>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                O Capítulo 4 (Análise e Design de Teste) concentra grande parte das questões K3. Priorize Particionamento de Equivalência e Análise de Valor Limite.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
