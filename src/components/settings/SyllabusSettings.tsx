import React from 'react';
import { Upload, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

type ImportJob = {
  id: string;
  status: string;
  pdfName?: string;
  pdfSha256?: string;
};

type Preview = {
  ok: boolean;
  version: string | null;
  itemCount: number;
  summary: { modules: number; lessons: number; objectives: number; questions: number };
  issues: Array<{ level: 'error' | 'warning'; code: string; message: string }>;
  fingerprint: string | null;
};

export function SyllabusSettings() {
  const [file, setFile] = React.useState<File | null>(null);
  const [job, setJob] = React.useState<ImportJob | null>(null);
  const [preview, setPreview] = React.useState<Preview | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const doImport = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setPreview(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/admin/syllabus/import', { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Falha ao importar PDF.');
      setJob(data.job);
    } catch (e: any) {
      setError(e?.message || 'Erro ao importar PDF.');
    } finally {
      setBusy(false);
    }
  };

  const doExtract = async () => {
    if (!job?.id) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/syllabus/extract/${encodeURIComponent(job.id)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'openai', model: 'gpt-4o-mini' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Falha ao extrair JSON.');
      setJob(data.job);
    } catch (e: any) {
      setError(e?.message || 'Erro ao extrair JSON.');
    } finally {
      setBusy(false);
    }
  };

  const doPreview = async () => {
    if (!job?.id) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/syllabus/preview/${encodeURIComponent(job.id)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Falha ao gerar preview.');
      setPreview(data.preview);
    } catch (e: any) {
      setError(e?.message || 'Erro ao gerar preview.');
    } finally {
      setBusy(false);
    }
  };

  const doApply = async () => {
    if (!job?.id) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/syllabus/apply/${encodeURIComponent(job.id)}`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Falha ao aplicar.');
      // refresh preview to show fingerprint/version
      setPreview(data.preview || null);
    } catch (e: any) {
      setError(e?.message || 'Erro ao aplicar.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-white">Syllabus (Admin)</h3>
        <p className="text-slate-400 text-xs">
          Importa um PDF, extrai JSON com IA, valida e aplica no banco como versão draft.
        </p>
      </div>

      <div className="p-4 rounded-xl bg-[#0f1623] border border-slate-800 space-y-3">
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-slate-300">PDF do Syllabus</label>
          <input
            type="file"
            accept="application/pdf"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="text-xs text-slate-300"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!file || busy}
            onClick={doImport}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-sky-500 text-slate-950 text-xs font-semibold disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            Importar PDF
          </button>
          <button
            type="button"
            disabled={!job || busy}
            onClick={doExtract}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#182235] border border-slate-700 text-slate-200 text-xs font-semibold disabled:opacity-50"
          >
            Extrair JSON (IA)
          </button>
          <button
            type="button"
            disabled={!job || busy}
            onClick={doPreview}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#182235] border border-slate-700 text-slate-200 text-xs font-semibold disabled:opacity-50"
          >
            Preview/Validação
          </button>
          <button
            type="button"
            disabled={!job || busy}
            onClick={doApply}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-500 text-slate-950 text-xs font-semibold disabled:opacity-50"
          >
            Aplicar (Draft)
          </button>
        </div>

        {job && (
          <div className="text-xs text-slate-300">
            <div><span className="text-slate-500">Job:</span> {job.id}</div>
            {job.pdfName && <div><span className="text-slate-500">Arquivo:</span> {job.pdfName}</div>}
            {job.status && <div><span className="text-slate-500">Status:</span> {job.status}</div>}
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 text-xs text-red-200 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
            <AlertCircle className="w-4 h-4 mt-0.5" />
            <div>{error}</div>
          </div>
        )}

        {preview && (
          <div className="text-xs text-slate-300 space-y-2">
            <div className="flex items-center gap-2">
              {preview.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-400" />
              )}
              <div>
                <span className="text-slate-500">Versão:</span> {preview.version || '—'} |{' '}
                <span className="text-slate-500">Itens:</span> {preview.itemCount}
              </div>
            </div>
            <div className="text-slate-400">
              Módulos: {preview.summary.modules} | Lições: {preview.summary.lessons} | Objetivos: {preview.summary.objectives} | Questões: {preview.summary.questions}
            </div>
            {preview.issues?.length > 0 && (
              <ul className="list-disc pl-5 space-y-1">
                {preview.issues.slice(0, 8).map((i, idx) => (
                  <li key={idx} className={i.level === 'error' ? 'text-red-200' : 'text-amber-200'}>
                    [{i.level}] {i.code}: {i.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
