import React from 'react';
import { 
  FileText, 
  Upload, 
  AlertCircle,
  Database,
  Search,
  Trash2,
  Eye,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface KnowledgeDoc {
  id: string;
  title: string;
  content: string;
  source: string;
  category: string;
  created_at: number;
}

export function KnowledgeManager() {
  const [docs, setDocs] = React.useState<KnowledgeDoc[]>([]);
  const [isUploading, setIsUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedDoc, setSelectedDoc] = React.useState<KnowledgeDoc | null>(null);

  const loadDocs = async () => {
    try {
      const response = await fetch('/api/db/knowledge');
      const data = await response.json();
      setDocs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load knowledge base', err);
    }
  };

  React.useEffect(() => {
    Promise.resolve().then(() => loadDocs());
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Apenas arquivos PDF são suportados atualmente.');
      return;
    }

    setIsUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/db/knowledge/upload', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Falha no upload');
      }
      
      await loadDocs();
    } catch (err: any) {
      setError(err.message || 'Erro ao processar PDF');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteDoc = async (id: string) => {
    setError(null);
    try {
      const response = await fetch(`/api/db/knowledge/${id}`, {
        method: 'DELETE'
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Não foi possível excluir o documento');
      }
      setDocs(prev => prev.filter(d => d.id !== id));
      if (selectedDoc?.id === id) setSelectedDoc(null);
    } catch (err: any) {
      setError(err.message || 'Erro ao excluir documento');
    }
  };

  const filteredDocs = docs.filter(doc => 
    doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-white">Base de Conhecimento Local</h3>
          <p className="text-xs text-white/40 mt-1">Documentos e simulados usados pelo RAG para fundamentar as respostas da IA.</p>
        </div>
        <div className="flex gap-3">
          <label className={`
            flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider cursor-pointer transition-all
            ${isUploading ? 'bg-white/10 text-white/40 cursor-not-allowed' : 'bg-blue-500 text-white hover:bg-blue-400 shadow-lg shadow-blue-500/20'}
          `}>
            <Upload className="w-4 h-4" />
            <span>{isUploading ? 'Processando...' : 'Subir PDF'}</span>
            <input 
              type="file" 
              className="hidden" 
              accept=".pdf" 
              onChange={handleFileUpload}
              disabled={isUploading}
            />
          </label>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 bg-rose-500/10 text-rose-300 rounded-xl border border-rose-500/20">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="text-xs font-medium">{error}</span>
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
        <input 
          type="text"
          placeholder="Pesquisar na base de conhecimento..."
          className="w-full pl-11 pr-4 py-3 bg-black/30 border border-white/10 rounded-2xl text-sm text-white placeholder:text-white/30 focus:border-blue-500/50 outline-none transition-all"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="grid gap-3">
        {filteredDocs.length > 0 ? (
          filteredDocs.map((doc) => (
            <motion.div 
              key={doc.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="group p-4 bg-white/5 border border-white/10 rounded-2xl hover:border-blue-500/30 hover:bg-white/[0.07] transition-all"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex gap-4 min-w-0">
                  <div className={`p-2.5 rounded-xl shrink-0 ${doc.source === 'official' ? 'bg-indigo-500/15 text-indigo-400' : 'bg-emerald-500/15 text-emerald-400'}`}>
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-bold text-white text-sm truncate">{doc.title}</h4>
                      <span className={`px-2 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-full ${
                        doc.source === 'official' ? 'bg-indigo-500/20 text-indigo-300' : 'bg-emerald-500/20 text-emerald-300'
                      }`}>
                        {doc.source === 'official' ? 'Syllabus/Oficial' : 'Upload'}
                      </span>
                    </div>
                    <p className="text-xs text-white/50 mt-1 line-clamp-1">
                      {doc.content.substring(0, 150)}...
                    </p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-[10px] text-white/30 uppercase font-semibold">
                        Adicionado em {new Date(doc.created_at).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedDoc(doc)}
                    className="p-2 rounded-xl bg-white/5 border border-white/10 text-white/50 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
                    title="Visualizar conteúdo"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  {doc.source !== 'official' && (
                    <button
                      type="button"
                      onClick={() => handleDeleteDoc(doc.id)}
                      className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20 transition-all cursor-pointer"
                      title="Excluir documento"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ))
        ) : (
          <div className="text-center py-12 border-2 border-dashed border-white/10 rounded-2xl bg-black/20">
            <Database className="w-12 h-12 text-white/20 mx-auto mb-4" />
            <p className="text-white/50 font-medium">Nenhum documento encontrado na base.</p>
          </div>
        )}
      </div>

      {/* Document Preview Modal */}
      <AnimatePresence>
        {selectedDoc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedDoc(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#131b2e] border border-white/10 rounded-2xl max-w-2xl w-full p-6 space-y-4 max-h-[80vh] flex flex-col shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">
                    {selectedDoc.source === 'official' ? 'Documento Oficial' : 'Documento Enviado'}
                  </span>
                  <h4 className="text-lg font-black text-white">{selectedDoc.title}</h4>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDoc(null)}
                  className="p-2 rounded-xl bg-white/5 border border-white/10 text-white/50 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="overflow-y-auto text-sm text-white/75 whitespace-pre-wrap leading-relaxed pr-2">
                {selectedDoc.content}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
