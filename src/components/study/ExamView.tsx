import React from 'react';
import {
  ClipboardList,
  AlertCircle,
  CheckCircle,
  Timer,
  ChevronRight,
  Play,
  Trophy,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { generateExamQuestions } from '../../lib/aiContent';
import { AppErrorEntry, recordAppError } from '../../lib/errorLog';
import { ExpandableErrorBanner } from '../common/ErrorLogModal';

const EXAM_DURATION_SECONDS = 60 * 60;

function formatTimer(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const ExamView = ({
  moduleTopic,
  onExamComplete,
  onExit,
}: {
  moduleTopic?: string;
  onExamComplete?: (score: number) => void | Promise<void>;
  onExit?: () => void;
}) => {
  const [examStarted, setExamStarted] = React.useState(!!moduleTopic);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<{ message: string; entry: AppErrorEntry } | null>(null);
  const [questions, setQuestions] = React.useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<number, number>>({});
  const [showResults, setShowResults] = React.useState(false);
  const [timeLeft, setTimeLeft] = React.useState(EXAM_DURATION_SECONDS);
  const autoStartedRef = React.useRef(false);

  const startExam = React.useCallback(async () => {
    setIsLoading(true);
    setExamStarted(true);
    setShowResults(false);
    setAnswers({});
    setCurrentIndex(0);
    setTimeLeft(EXAM_DURATION_SECONDS);
    setError(null);
    try {
      const q = await generateExamQuestions(moduleTopic || 'Geral CTFL 4.0.1');
      if (!q || q.length === 0) {
        throw new Error('Não foi possível gerar questões para este simulado.');
      }
      setQuestions(q);
    } catch (e: any) {
      console.error(e);
      setQuestions([]);
      const message =
        e?.message || 'Erro ao gerar simulado. Verifique seu provedor de IA nas Configurações.';
      const entry = recordAppError('Simulado IA', e, { topic: moduleTopic || 'Geral CTFL 4.0.1' });
      setError({ message, entry });
    } finally {
      setIsLoading(false);
    }
  }, [moduleTopic]);

  React.useEffect(() => {
    if (moduleTopic && !autoStartedRef.current) {
      autoStartedRef.current = true;
      startExam();
    }
  }, [moduleTopic, startExam]);

  const calculateScore = React.useCallback(() => {
    let score = 0;
    questions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) score++;
    });
    return questions.length > 0 ? (score / questions.length) * 100 : 0;
  }, [answers, questions]);

  const finishExam = React.useCallback(() => {
    const score = calculateScore();
    setShowResults(true);
    onExamComplete?.(score);
  }, [calculateScore, onExamComplete]);

  const finishExamRef = React.useRef(finishExam);
  React.useEffect(() => {
    finishExamRef.current = finishExam;
  }, [finishExam]);

  React.useEffect(() => {
    if (!examStarted || isLoading || showResults || questions.length === 0) return;

    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          Promise.resolve().then(() => finishExamRef.current());
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [examStarted, isLoading, showResults, questions.length]);

  const handleAnswer = (optionIndex: number) => {
    setAnswers({ ...answers, [currentIndex]: optionIndex });
  };

  if (showResults) {
    const score = calculateScore();
    return (
      <div className="h-full min-h-0 overflow-y-auto custom-scrollbar pr-1">
        <div className="max-w-3xl mx-auto py-4 space-y-6">
          <div className="astryx-panel p-8 text-center space-y-5">
            <div className="inline-flex p-4 bg-emerald-500/15 rounded-full border border-emerald-500/30">
              <Trophy className="w-10 h-10 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-3xl font-display font-bold text-white">Resultado Final</h1>
              <p className="text-slate-400 text-sm mt-1">
                Você concluiu o simulado adaptativo CTFL 4.0.1.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#121b2b] p-5 rounded-xl border border-slate-800">
                <span className="text-xs text-slate-400 block mb-1">Pontuação</span>
                <span
                  className={`text-3xl font-display font-bold tabular-nums ${
                    score >= 65 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {Math.round(score)}%
                </span>
              </div>
              <div className="bg-[#121b2b] p-5 rounded-xl border border-slate-800">
                <span className="text-xs text-slate-400 block mb-1">Status</span>
                <span
                  className={`text-xl font-display font-bold ${
                    score >= 65 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {score >= 65 ? 'APROVADO' : 'REPROVADO'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  if (onExit) {
                    onExit();
                  } else {
                    setExamStarted(false);
                    setShowResults(false);
                    setQuestions([]);
                    setAnswers({});
                    setCurrentIndex(0);
                  }
                }}
                className="w-full py-3 bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-xl font-bold text-sm transition-colors cursor-pointer"
              >
                Voltar ao Dashboard
              </button>
              <button
                type="button"
                onClick={startExam}
                className="w-full py-3 bg-[#121b2b] text-white border border-slate-800 hover:border-slate-700 rounded-xl font-semibold text-sm transition-colors cursor-pointer"
              >
                Novo Simulado
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-base font-display font-bold text-white">Revisão de Questões</h3>
            {questions.map((q, idx) => (
              <div key={idx} className="astryx-panel p-5 space-y-3">
                <p className="font-semibold text-sm text-white">
                  <span className="font-mono text-sky-400 mr-1.5 tabular-nums">{idx + 1}.</span>
                  {q.question}
                </p>
                <div className="space-y-2">
                  {q.options.map((opt: string, oIdx: number) => {
                    const isCorrect = oIdx === q.correctIndex;
                    const isSelected = oIdx === answers[idx];
                    return (
                      <div
                        key={oIdx}
                        className={`p-3 rounded-xl border text-xs ${
                          isCorrect
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-100'
                            : isSelected
                              ? 'bg-rose-500/15 border-rose-500/40 text-rose-100'
                              : 'bg-[#121b2b] border-slate-800 text-slate-300'
                        }`}
                      >
                        {opt}
                      </div>
                    );
                  })}
                </div>
                <div className="p-3.5 bg-[#090d16] rounded-xl text-xs text-slate-300 border border-slate-800">
                  <strong className="text-white block mb-1">Explicação</strong>
                  {q.explanation}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (isLoading && examStarted) {
    return (
      <div className="h-full flex flex-col items-center justify-center space-y-4">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
          className="w-14 h-14 border-2 border-slate-800 border-t-sky-400 rounded-full"
        />
        <div className="text-center space-y-1">
          <h3 className="text-xl font-display font-bold text-white">Gerando Simulado...</h3>
          <p className="text-slate-400 text-sm">Preparando questões inéditas CTFL 4.0.1.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center p-4">
        <div className="astryx-panel p-7 border-rose-500/30 max-w-2xl w-full space-y-5">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-7 h-7 text-rose-400 shrink-0" />
            <div>
              <h3 className="text-lg font-display font-bold text-white">Falha ao gerar simulado</h3>
              <p className="text-xs text-slate-400">Você pode expandir e copiar os detalhes técnicos abaixo.</p>
            </div>
          </div>
          <ExpandableErrorBanner
            message={error.message}
            entry={error.entry}
            onOpenHistory={() => window.dispatchEvent(new Event('ctfl-open-error-log'))}
          />
          <div className="flex gap-3 justify-end">
            <button
              type="button"
              onClick={startExam}
              className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-xl font-bold text-xs cursor-pointer"
            >
              Tentar Novamente
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setExamStarted(false);
              }}
              className="px-5 py-2.5 bg-[#121b2b] border border-slate-800 text-white rounded-xl font-semibold text-xs cursor-pointer"
            >
              Voltar
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = questions && questions.length > 0 ? questions[currentIndex] : null;

  return (
    <div className="h-full min-h-0 flex flex-col">
      {!examStarted ? (
        <div className="h-full flex items-center justify-center">
          <div className="max-w-2xl w-full text-center space-y-7">
            <div className="inline-flex p-4 bg-[#0f1623] border border-slate-800 rounded-2xl">
              <ClipboardList className="w-10 h-10 text-sky-400" />
            </div>
            <div className="space-y-2">
              <h1 className="text-3xl lg:text-4xl font-display font-bold text-white tracking-tight">
                Simulado Adaptativo
              </h1>
              <p className="text-slate-400 text-sm sm:text-base max-w-xl mx-auto">
                Questões inéditas no padrão K1–K3 focadas nos temas mais cobrados da certificação CTFL 4.0.1.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-left">
              <div className="astryx-panel p-4">
                <Timer className="w-5 h-5 text-sky-400 mb-2" />
                <span className="text-xs text-slate-400 block">Duração</span>
                <p className="text-sm font-bold text-white tabular-nums">60 minutos</p>
              </div>
              <div className="astryx-panel p-4">
                <AlertCircle className="w-5 h-5 text-amber-400 mb-2" />
                <span className="text-xs text-slate-400 block">Nível</span>
                <p className="text-sm font-bold text-white">Adaptativo K1–K3</p>
              </div>
              <div className="astryx-panel p-4">
                <CheckCircle className="w-5 h-5 text-emerald-400 mb-2" />
                <span className="text-xs text-slate-400 block">Nota de Corte</span>
                <p className="text-sm font-bold text-white tabular-nums">65% de acerto</p>
              </div>
            </div>

            <button
              type="button"
              onClick={startExam}
              className="w-full sm:w-auto px-10 py-3.5 bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-xl font-bold text-sm transition-colors inline-flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Iniciar Simulado
            </button>
          </div>
        </div>
      ) : (
        <div className="max-w-3xl w-full mx-auto flex flex-col h-full min-h-0 gap-4">
          <header className="flex items-center justify-between gap-4 shrink-0">
            <div className="flex gap-1.5 flex-wrap">
              {questions.map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1.5 w-7 rounded-full ${
                    idx === currentIndex
                      ? 'bg-sky-400'
                      : answers[idx] !== undefined
                        ? 'bg-slate-500'
                        : 'bg-slate-800'
                  }`}
                />
              ))}
            </div>
            <div
              className={`flex items-center gap-1.5 font-mono font-bold text-sm tabular-nums shrink-0 ${
                timeLeft < 300 ? 'text-rose-400' : 'text-slate-300'
              }`}
            >
              <Timer className="w-4 h-4" />
              <span>{formatTimer(timeLeft)}</span>
            </div>
          </header>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.16 }}
              className="astryx-panel p-6 lg:p-8 flex-1 min-h-0 flex flex-col justify-between gap-6 overflow-y-auto custom-scrollbar"
            >
              <div className="space-y-5">
                <div className="space-y-2">
                  <span className="text-xs font-mono text-sky-400 tabular-nums">
                    Questão {currentIndex + 1} de {questions.length}
                  </span>
                  <h2 className="text-xl font-display font-bold text-white leading-snug">
                    {currentQuestion?.question || 'Carregando questão...'}
                  </h2>
                </div>

                <div className="space-y-2.5">
                  {currentQuestion?.options?.map((opt: string, idx: number) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAnswer(idx)}
                      className={`w-full text-left p-4 rounded-xl border transition-colors flex items-center justify-between gap-3 text-sm cursor-pointer ${
                        answers[currentIndex] === idx
                          ? 'bg-sky-500/15 border-sky-400 text-white font-semibold'
                          : 'bg-[#121b2b] border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                      }`}
                    >
                      <span>{opt}</span>
                      {answers[currentIndex] === idx && (
                        <CheckCircle className="w-4 h-4 text-sky-400 shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-between pt-4 border-t border-slate-800 shrink-0">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((c) => c - 1)}
                  className="px-4 py-2 text-slate-400 font-semibold text-xs hover:text-white disabled:opacity-0 transition-colors cursor-pointer"
                >
                  Anterior
                </button>
                {currentIndex === questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={finishExam}
                    className="bg-emerald-400 hover:bg-emerald-300 text-slate-950 px-6 py-2.5 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                  >
                    Finalizar Simulado
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCurrentIndex((c) => c + 1)}
                    className="bg-sky-500 hover:bg-sky-400 text-slate-950 px-6 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    Próxima <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};
