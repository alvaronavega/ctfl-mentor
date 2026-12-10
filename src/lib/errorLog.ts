import { useSyncExternalStore } from 'react';

export interface AppErrorEntry {
  id: string;
  timestamp: number;
  source: string;
  message: string;
  stack?: string;
  context?: Record<string, string | number | boolean | undefined>;
}

const MAX_ERRORS = 30;
let entries: AppErrorEntry[] = [];
const listeners = new Set<() => void>();
let globalCaptureInstalled = false;

function emitChange() {
  listeners.forEach((fn) => fn());
}

export function subscribeAppErrors(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getAppErrors(): AppErrorEntry[] {
  return entries;
}

export function useAppErrors(): AppErrorEntry[] {
  return useSyncExternalStore(subscribeAppErrors, getAppErrors, getAppErrors);
}

export function clearAppErrors(): void {
  entries = [];
  emitChange();
}

function normalizeErrorDetails(err: unknown): { message: string; stack?: string } {
  if (err instanceof Error) {
    return {
      message: err.message || err.name || 'Erro desconhecido',
      stack: err.stack,
    };
  }
  if (typeof err === 'string') {
    return { message: err };
  }
  try {
    return { message: JSON.stringify(err) };
  } catch {
    return { message: String(err) };
  }
}

export function recordAppError(
  source: string,
  err: unknown,
  context?: Record<string, string | number | boolean | undefined>
): AppErrorEntry {
  const { message, stack } = normalizeErrorDetails(err);
  const now = Date.now();

  // Deduplicate rapid identical errors within 1.5s
  const latest = entries[0];
  if (
    latest &&
    latest.source === source &&
    latest.message === message &&
    now - latest.timestamp < 1500
  ) {
    return latest;
  }

  const entry: AppErrorEntry = {
    id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: now,
    source,
    message,
    stack,
    context,
  };

  entries = [entry, ...entries].slice(0, MAX_ERRORS);
  emitChange();
  return entry;
}

export function formatErrorEntryForCopy(entry: AppErrorEntry): string {
  const appVersion = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'unknown';
  const iso = new Date(entry.timestamp).toISOString();
  const local = new Date(entry.timestamp).toLocaleString('pt-BR');
  const lines: string[] = [
    `[CTFL Study Mentor v${appVersion}] Erro em: ${entry.source}`,
    `Data/Hora: ${local} (${iso})`,
    `Mensagem: ${entry.message}`,
  ];

  if (entry.context) {
    const ctxPairs = Object.entries(entry.context).filter(
      ([, val]) => val !== undefined && val !== ''
    );
    if (ctxPairs.length > 0) {
      lines.push('Contexto:');
      for (const [k, v] of ctxPairs) {
        lines.push(`  - ${k}: ${String(v)}`);
      }
    }
  }

  if (typeof window !== 'undefined') {
    lines.push(`URL: ${window.location.href}`);
  }

  if (entry.stack) {
    lines.push('Stack / Detalhes:');
    lines.push(entry.stack);
  }

  return lines.join('\n');
}

export function formatAllErrorsForCopy(list: AppErrorEntry[] = entries): string {
  return list.map((e, idx) => `--- Erro #${idx + 1} ---\n${formatErrorEntryForCopy(e)}`).join('\n\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
  return false;
}

export function installGlobalErrorCapture(): void {
  if (globalCaptureInstalled || typeof window === 'undefined') return;
  globalCaptureInstalled = true;

  window.addEventListener('error', (event) => {
    const err = event.error || event.message || 'Erro de execução no navegador';
    recordAppError('Erro Global (JS)', err, {
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    recordAppError('Promessa não tratada', event.reason || 'Unhandled promise rejection');
  });
}
