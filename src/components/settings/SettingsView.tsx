import React from 'react';
import { Database, Volume2, Cpu, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { VoiceSettings } from './VoiceSettings';
import { KnowledgeManager } from './KnowledgeManager';
import { AudioSettings } from './AudioSettings';
import { SyllabusSettings } from './SyllabusSettings';
import { ScreenHelpModal } from '../common/ScreenHelpModal';

type SettingsTab = 'ai' | 'knowledge' | 'voice' | 'syllabus';

export default function SettingsView() {
  const [activeTab, setActiveTab] = React.useState<SettingsTab>('ai');
  const [isHelpOpen, setIsHelpOpen] = React.useState(false);

  const tabs = [
    { id: 'ai', label: 'Provedor & IA', icon: Cpu },
    { id: 'knowledge', label: 'Knowledge Base', icon: Database },
    { id: 'voice', label: 'Voz & Áudio', icon: Volume2 },
    { id: 'syllabus', label: 'Syllabus', icon: Database },
  ];

  return (
    <div className="h-full flex flex-col gap-4 min-h-0">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800/80 shrink-0">
        <div>
          <h2 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight">
            Configurações
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm">
            Gerencie provedores de IA, Knowledge Base, síntese de voz pt-BR e importação do syllabus.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex flex-wrap gap-1 p-1 bg-[#0f1623] border border-slate-800 rounded-xl w-fit">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as SettingsTab)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <tab.icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsHelpOpen(true)}
            title="Explicar todas as opções desta aba de Configurações"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#0f1623] border border-slate-800 hover:border-sky-500/40 text-sky-300 hover:text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Ajuda das Opções</span>
          </button>
        </div>
      </div>

      <div className="astryx-panel p-6 lg:p-8 flex-1 min-h-0 overflow-y-auto custom-scrollbar">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.14 }}
          >
            {activeTab === 'ai' && <VoiceSettings />}
            {activeTab === 'knowledge' && <KnowledgeManager />}
            {activeTab === 'voice' && <AudioSettings />}
            {activeTab === 'syllabus' && <SyllabusSettings />}
          </motion.div>
        </AnimatePresence>
      </div>

      <ScreenHelpModal
        key={`settings-help-${activeTab}-${isHelpOpen}`}
        isOpen={isHelpOpen}
        screenId="settings"
        initialSettingsTab={activeTab}
        onClose={() => setIsHelpOpen(false)}
      />
    </div>
  );
}
