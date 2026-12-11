import React from 'react';
import { Sparkles, Upload, RefreshCw, BookOpen } from 'lucide-react';
import { generateLessonContent } from '../../lib/aiContent';
import { AppErrorEntry, recordAppError } from '../../lib/errorLog';
import { ExpandableErrorBanner } from '../common/ErrorLogModal';

export const ContentIngestion = ({
  onLessonGenerated,
}: {
  onLessonGenerated: (lesson: any) => void;
}) => {
  const [content, setContent] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [uploadingPdf, setUploadingPdf] = React.useState(false);
  const [error, setError] = React.useState<{ message: string; entry: AppErrorEntry } | null>(null);

  const handleSubmit = async () => {
    if (!content.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const lesson = await generateLessonContent(content);
      onLessonGenerated(lesson);
      setContent('');
    } catch (e: any) {
      console.error(e);
      const message =
        e?.message || 'Erro ao gerar aula. Verifique sua configuração de IA e tente novamente.';
      const entry = recordAppError('Gerar Aula (Conteúdo Customizado)', e);
      setError({ message, entry });
    } finally {
      setLoading(false);
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      const message = 'Selecione um arquivo .pdf válido.';
      setError({ message, entry: recordAppError('Upload PDF', message, { fileName: file.name }) });
      return;
    }

    setUploadingPdf(true);
    setError(null);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/pdf/extract', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Falha ao extrair texto do PDF.');

      const extracted = (data.text || '').trim();
      if (!extracted) {
        throw new Error('Não foi possível extrair texto deste PDF.');
      }
      setContent(extracted.slice(0, 12000));
    } catch (err: any) {
      const message = err?.message || 'Erro ao processar PDF.';
      const entry = recordAppError('Upload PDF', err, { fileName: file.name });
      setError({ message, entry });
    } finally {
      setUploadingPdf(false);
      e.target.value = '';
    }
  };

  return (
    <div className="astryx-panel p-5 flex flex-col gap-4 flex-1 min-h-0">
      <div className="flex items-center gap-3 shrink-0">
        <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center border border-slate-700 shrink-0">
          <BookOpen className="w-5 h-5 text-sky-400" />
        </div>
        <div className="min-w-0">
          <h2 className="text-lg font-display font-bold text-white leading-tight">
            Novo Conteúdo
          </h2>
          <p className="text-slate-400 text-xs leading-snug">
            Cole um trecho ou importe um PDF para gerar uma aula interativa.
          </p>
        </div>
      </div>

      {error && (
        <ExpandableErrorBanner
          className="shrink-0"
          message={error.message}
          entry={error.entry}
          onOpenHistory={() => window.dispatchEvent(new Event('ctfl-open-error-log'))}
          onDismiss={() => setError(null)}
        />
      )}

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Ex: 'Capítulo 2 - Fundamentos de Teste. O que é teste de software? Princípios de teste...'"
        className="w-full flex-1 min-h-[140px] bg-[#090d16] border border-slate-800 rounded-xl p-4 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-sky-400 transition-colors resize-none"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading || uploadingPdf || !content.trim()}
          className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold py-3 px-4 rounded-xl transition-colors disabled:opacity-40 flex items-center justify-center gap-2 text-xs whitespace-nowrap cursor-pointer"
        >
          {loading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Gerando aula...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Gerar Aula</span>
            </>
          )}
        </button>

        <label className="border border-dashed border-slate-700 hover:border-sky-400/60 rounded-xl flex items-center justify-center gap-2 py-3 px-4 cursor-pointer transition-colors bg-[#090d16]/60 text-xs font-semibold text-slate-200 whitespace-nowrap">
          {uploadingPdf ? (
            <RefreshCw className="w-4 h-4 animate-spin text-sky-400" />
          ) : (
            <Upload className="w-4 h-4 text-sky-400" />
          )}
          <span>{uploadingPdf ? 'Extraindo PDF...' : 'Importar PDF'}</span>
          <input
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={handlePdfUpload}
            disabled={uploadingPdf || loading}
          />
        </label>
      </div>
    </div>
  );
};
