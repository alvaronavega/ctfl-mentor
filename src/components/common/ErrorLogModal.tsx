import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Trash2,
  X,
} from 'lucide-react';
import {
  AppErrorEntry,
  clearAppErrors,
  copyTextToClipboard,
  formatAllErrorsForCopy,
  formatErrorEntryForCopy,
  useAppErrors,
} from '../../lib/errorLog';

export function ExpandableErrorBanner({
  message,
  entry,
  onDismiss,
  onOpenHistory,
  className = '',
}: {
  message: string;
  entry?: AppErrorEntry | null;
  onDismiss?: () => void;
  onOpenHistory?: () => void;
  className?: string;
}) {
  const [expanded, setExpanded] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [fallbackTimestamp] = React.useState(() => Date.now());

  const fallbackEntry: AppErrorEntry = entry || {
    id: 'inline',
    timestamp: fallbackTimestamp,
    source: 'Aplicação',
    message,
  };

  const formattedText = formatErrorEntryForCopy(fallbackEntry);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(formattedText);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className={`bg-rose-500/10 border border-rose-500/30 rounded-xl p-3.5 text-rose-200 text-xs ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span className="font-medium leading-snug break-words">{message}</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-950/60 border border-rose-500/30 text-rose-200 hover:text-white hover:border-rose-400/50 transition-colors font-semibold cursor-pointer"
          >
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{expanded ? 'Ocultar log' : 'Ver log'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-100 hover:bg-rose-500/30 transition-colors font-semibold cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copiado!' : 'Copiar erro'}</span>
          </button>

          {onOpenHistory && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="px-2.5 py-1.5 rounded-lg bg-[#0f1623] border border-slate-700 text-slate-300 hover:text-white transition-colors font-semibold cursor-pointer"
            >
              Histórico
            </button>
          )}

          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Fechar alerta de erro"
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <pre className="mt-3 p-3 rounded-lg bg-[#090d16] border border-slate-800 text-[11px] font-mono text-slate-300 overflow-x-auto max-h-56 overflow-y-auto custom-scrollbar whitespace-pre-wrap break-words select-all">
          {formattedText}
        </pre>
      )}
    </div>
  );
}

export function ErrorLogModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const errors = useAppErrors();
  const [expandedIds, setExpandedIds] = React.useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [copiedAll, setCopiedAll] = React.useState(false);

  if (!isOpen) return null;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyOne = async (entry: AppErrorEntry) => {
    const ok = await copyTextToClipboard(formatErrorEntryForCopy(entry));
    if (ok) {
      setCopiedId(entry.id);
      setTimeout(() => setCopiedId((curr) => (curr === entry.id ? null : curr)), 2000);
    }
  };

  const handleCopyAll = async () => {
    if (errors.length === 0) return;
    const ok = await copyTextToClipboard(formatAllErrorsForCopy(errors));
    if (ok) {
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#0f1623] border border-slate-800 rounded-2xl max-w-3xl w-full max-h-[86vh] flex flex-col shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0 bg-[#121b2b]">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
            <div>
              <h2 className="text-base font-display font-bold text-white leading-tight">
                Log de Erros para Suporte ({errors.length})
              </h2>
              <p className="text-xs text-slate-400">
                Expanda um registro para ver os detalhes técnicos ou copie para enviar para análise.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {errors.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleCopyAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
                >
                  {copiedAll ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedAll ? 'Todos copiados!' : 'Copiar todos'}</span>
                </button>
                <button
                  type="button"
                  onClick={clearAppErrors}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                  <span>Limpar</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar log de erros"
              className="p-2 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-5 space-y-3">
          {errors.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">
              Nenhum erro registrado nesta sessão.
            </div>
          ) : (
            errors.map((entry, idx) => {
              const isExpanded = Boolean(expandedIds[entry.id] ?? idx === 0);
              const isCopied = copiedId === entry.id;
              return (
                <div
                  key={entry.id}
                  className="rounded-xl border border-rose-500/25 bg-[#121b2b]/80 overflow-hidden"
                >
                  <div className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleExpand(entry.id)}
                      className="flex items-start gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400">
                          <span className="text-rose-300 font-semibold">{entry.source}</span>
                          <span>·</span>
                          <span>{new Date(entry.timestamp).toLocaleTimeString('pt-BR')}</span>
                        </div>
                        <p className="text-xs font-medium text-slate-100 mt-0.5 break-words">
                          {entry.message}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyOne(entry)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-200 hover:text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      {isCopied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{isCopied ? 'Copiado!' : 'Copiar'}</span>
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="px-3.5 pb-3.5 pt-0">
                      <pre className="p-3 rounded-lg bg-[#090d16] border border-slate-800 text-[11px] font-mono text-slate-300 overflow-x-auto max-h-60 overflow-y-auto custom-scrollbar whitespace-pre-wrap break-words select-all">
                        {formatErrorEntryForCopy(entry)}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
