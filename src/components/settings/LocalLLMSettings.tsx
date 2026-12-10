import React from 'react';
import { 
  FileCode,
  Download,
  RefreshCw,
  CheckCircle,
  Zap,
  Cpu
} from 'lucide-react';
import { AISettings } from '../../types/ai';

interface LocalLLMSettingsProps {
  settings: AISettings;
  onUpdate: (updates: Partial<AISettings>) => void;
}

export function LocalLLMSettings({ settings, onUpdate }: LocalLLMSettingsProps) {
  const [localModels, setLocalModels] = React.useState<string[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [downloading, setDownloading] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState<string | null>(null);

  const fetchModels = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/local-ai/models');
      const data = await response.json();
      setLocalModels(data.models || []);
    } catch (err) {
      console.error("Failed to fetch local models", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const init = async () => {
      await fetchModels();
    };
    init();
  }, [fetchModels]);

  const handleDownloadRecommended = async () => {
    setDownloading('qwen');
    setStatus('Baixando Qwen2.5-1.5B (aprox. 1GB)...');
    try {
      const response = await fetch('/api/local-ai/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: 'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf',
          fileName: 'qwen2.5-1.5b-instruct-q4_k_m.gguf'
        })
      });
      if (response.ok) {
        setStatus('Download concluído!');
        await fetchModels();
      } else {
        throw new Error('Falha no download');
      }
    } catch (err: any) {
      setStatus('Erro: ' + err.message);
    } finally {
      setDownloading(null);
    }
  };

  const updateConfig = (updates: any) => {
    onUpdate({
      localConfig: {
        ...(settings.localConfig || { gpuLayers: 0, threads: 4 }),
        ...updates
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-white">Configuração Local (llama.cpp)</h3>
          <p className="text-xs text-white/40">Use seu próprio hardware para processar a IA sem internet.</p>
        </div>
        <button 
          onClick={fetchModels}
          className="p-2 hover:bg-white/5 rounded-lg text-white/60 transition-all"
          title="Recarregar modelos"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Model Selection */}
        <div className="space-y-3">
          <label className="text-[10px] uppercase font-bold tracking-widest text-white/40 flex items-center gap-2">
            <FileCode className="w-3 h-3" />
            Arquivo GGUF
          </label>
          <select 
            value={settings.model}
            onChange={(e) => onUpdate({ model: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-indigo-500 transition-all"
          >
            <option value="" className="bg-slate-900">Selecione um modelo...</option>
            {localModels.map(m => (
              <option key={m} value={m} className="bg-slate-900">{m}</option>
            ))}
          </select>
          {localModels.length === 0 && !downloading && (
            <button 
              onClick={handleDownloadRecommended}
              className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 rounded-xl text-xs font-bold hover:bg-indigo-600/30 transition-all"
            >
              <Download className="w-4 h-4" />
              Baixar Modelo Recomendado (Qwen 1.5B)
            </button>
          )}
          {downloading && (
            <div className="p-3 bg-white/5 rounded-xl border border-white/10 flex items-center gap-3">
              <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin" />
              <span className="text-xs text-white/60">{status}</span>
            </div>
          )}
        </div>

        {/* Hardware Selection */}
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-bold tracking-widest text-white/40 flex items-center justify-between">
              <span className="flex items-center gap-2"><Zap className="w-3 h-3" /> Camadas GPU (VRAM)</span>
              <span className="text-white/60">{settings.localConfig?.gpuLayers || 0}</span>
            </label>
            <input 
              type="range" 
              min="0" 
              max="100" 
              value={settings.localConfig?.gpuLayers || 0}
              onChange={(e) => updateConfig({ gpuLayers: parseInt(e.target.value) })}
              className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
            <p className="text-[9px] text-white/30 italic">Use 0 para processamento puramente via CPU.</p>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] uppercase font-bold tracking-widest text-white/40 flex items-center justify-between">
              <span className="flex items-center gap-2"><Cpu className="w-3 h-3" /> Threads de CPU</span>
              <span className="text-white/60">{settings.localConfig?.threads || 4}</span>
            </label>
            <input 
              type="range" 
              min="1" 
              max="32" 
              value={settings.localConfig?.threads || 4}
              onChange={(e) => updateConfig({ threads: parseInt(e.target.value) })}
              className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
          </div>
        </div>
      </div>

      <div className="p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-xl flex gap-3">
        <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
        <div>
          <p className="text-sm font-bold text-emerald-400">Pronto para rodar offline</p>
          <p className="text-xs text-white/40 mt-0.5">
            Ao selecionar 'Local' no provedor, o servidor executará o modelo selecionado acima.
            Certifique-se de que o hardware tem RAM suficiente (min. 4GB para modelos de 1.5B).
          </p>
        </div>
      </div>
    </div>
  );
}
