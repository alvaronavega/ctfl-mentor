import React from 'react';
import { HelpCircle, X, BookOpen, Lightbulb } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  HelpScreenId,
  SCREEN_HELP_GUIDES,
} from '../../data/screenHelpGuides';

interface ScreenHelpModalProps {
  isOpen: boolean;
  screenId: HelpScreenId;
  initialSettingsTab?: 'ai' | 'knowledge' | 'voice' | 'syllabus';
  onClose: () => void;
}

const SCREEN_ORDER: HelpScreenId[] = [
  'dashboard',
  'modules',
  'active-lesson',
  'flashcards',
  'simulados',
  'planner',
  'notes',
  'settings',
];

export const ScreenHelpModal = ({
  isOpen,
  screenId,
  initialSettingsTab,
  onClose,
}: ScreenHelpModalProps) => {
  const [selectedScreen, setSelectedScreen] = React.useState<HelpScreenId>(screenId);
  const [selectedSettingsSectionIdx, setSelectedSettingsSectionIdx] = React.useState<number>(() => {
    if (initialSettingsTab === 'knowledge') return 1;
    if (initialSettingsTab === 'voice') return 2;
    if (initialSettingsTab === 'syllabus') return 3;
    return 0;
  });

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const guide = SCREEN_HELP_GUIDES[selectedScreen] || SCREEN_HELP_GUIDES.dashboard;
  const visibleSections =
    selectedScreen === 'settings' && guide.sections[selectedSettingsSectionIdx]
      ? [guide.sections[selectedSettingsSectionIdx]]
      : guide.sections;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[70] flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.97, y: 10, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.97, y: 10, opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="screen-help-title"
            className="bg-[#0f1623] border border-slate-800 rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-800/80 flex items-start justify-between gap-4 bg-[#0b101b] shrink-0">
              <div className="flex items-start gap-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-sky-500/15 border border-sky-400/25 text-sky-400 shrink-0">
                  <HelpCircle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="text-sky-400 font-semibold">Ajuda da Tela</span>
                    <span aria-hidden="true">·</span>
                    <span>{guide.screenLabel}</span>
                  </div>
                  <h2
                    id="screen-help-title"
                    className="text-lg sm:text-xl font-display font-bold text-white tracking-tight mt-0.5"
                  >
                    {guide.title}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar ajuda"
                className="p-2 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Screen Selector Switcher */}
            <div className="px-6 py-3 border-b border-slate-800/70 bg-[#0d1421] flex items-center gap-1.5 overflow-x-auto custom-scrollbar shrink-0">
              {SCREEN_ORDER.map((id) => {
                const item = SCREEN_HELP_GUIDES[id];
                const active = selectedScreen === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedScreen(id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-[#121b2b] text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    {item.screenLabel}
                  </button>
                );
              })}
            </div>

            {/* Settings Sub-Tab Filter when viewing Configurações */}
            {selectedScreen === 'settings' && (
              <div className="px-6 py-3 border-b border-slate-800/70 bg-[#0b101b]/60 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <span className="text-xs text-slate-400 font-medium">
                  Escolha a aba de Configurações para detalhar:
                </span>
                <div className="flex flex-wrap gap-1 p-1 bg-[#090d16] border border-slate-800 rounded-xl">
                  {guide.sections.map((sec, idx) => (
                    <button
                      key={sec.title}
                      type="button"
                      onClick={() => setSelectedSettingsSectionIdx(idx)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedSettingsSectionIdx === idx
                          ? 'bg-sky-500/20 border border-sky-400/40 text-sky-300'
                          : 'text-slate-400 hover:text-white border border-transparent'
                      }`}
                    >
                      {sec.title.replace(/^Aba \d+\s*·\s*/, '')}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-6 space-y-6">
              <p className="text-sm text-slate-300 leading-relaxed">{guide.overview}</p>

              {visibleSections.map((section) => (
                <div key={section.title} className="space-y-3">
                  <div className="border-b border-slate-800/80 pb-2">
                    <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-sky-400 shrink-0" />
                      <span>{section.title}</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">{section.summary}</p>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    {section.items.map((opt) => (
                      <div
                        key={opt.name}
                        className="p-4 rounded-xl bg-[#121b2b] border border-slate-800/90 space-y-1.5"
                      >
                        <h4 className="text-xs sm:text-sm font-semibold text-white">
                          {opt.name}
                        </h4>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {opt.description}
                        </p>
                        {opt.tip && (
                          <div className="pt-1.5 flex items-start gap-2 text-xs text-sky-300">
                            <Lightbulb className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                            <span>{opt.tip}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-slate-800/80 bg-[#0b101b] flex items-center justify-between gap-3 shrink-0">
              <span className="text-xs text-slate-500">
                Pressione <code className="text-slate-300">Esc</code> para fechar ou alterne acima para ver outras telas.
              </span>
              <button
                type="button"
                onClick={onClose}
                className="bg-sky-500 hover:bg-sky-400 text-slate-950 px-5 py-2 rounded-xl font-bold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Entendi
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
