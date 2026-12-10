import React from 'react';
import {
  BookOpen,
  LayoutDashboard,
  CreditCard,
  ClipboardList,
  Calendar,
  Settings,
  ChevronRight,
  Menu,
  X,
  HelpCircle,
  Info,
  Shield,
  BrainCircuit,
  Lock,
  CheckCircle as CheckCircle2,
  Cpu,
  NotebookPen,
  AlertTriangle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { BrandMark } from '../brand/BrandMark';
import { ScreenHelpModal } from '../common/ScreenHelpModal';
import { HelpScreenId } from '../../data/screenHelpGuides';
import { ErrorLogModal } from '../common/ErrorLogModal';
import { useAppErrors } from '../../lib/errorLog';

interface SidebarItemProps {
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
  collapsed?: boolean;
}

const SidebarItem = ({ icon, label, isActive, onClick, collapsed }: SidebarItemProps) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors duration-150 cursor-pointer whitespace-nowrap ${
      isActive
        ? 'bg-sky-500/12 text-white border border-sky-400/25'
        : 'text-slate-400 border border-transparent hover:bg-slate-800/50 hover:text-slate-100'
    }`}
  >
    <div className={isActive ? 'text-sky-400 shrink-0' : 'text-slate-500 shrink-0'}>
      {icon}
    </div>
    {!collapsed && <span className="font-semibold text-sm truncate">{label}</span>}
    {isActive && !collapsed && <ChevronRight className="ml-auto w-4 h-4 text-sky-400/70 shrink-0" />}
  </button>
);

const getCleanName = (fullName: string | null) => {
  if (!fullName) return 'Estudante';
  return fullName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
};

const getInitials = (fullName: string | null) => {
  const cleanName = getCleanName(fullName);
  if (cleanName === 'Estudante') return 'ES';
  const parts = cleanName.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return parts[0].substring(0, 2).toUpperCase();
};

export const AppShell = ({
  children,
  activeTab,
  setActiveTab,
  progress = 0,
  user,
}: {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  progress?: number;
  user?: any;
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [isAboutOpen, setIsAboutOpen] = React.useState(false);
  const [isScreenHelpOpen, setIsScreenHelpOpen] = React.useState(false);
  const [isErrorLogOpen, setIsErrorLogOpen] = React.useState(false);
  const appErrors = useAppErrors();
  const [versionInfo, setVersionInfo] = React.useState<{
    version: string;
    commit?: string;
    branch?: string;
  }>({ version: typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.2.0' });

  React.useEffect(() => {
    let active = true;
    fetch('/api/version')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.version) {
          setVersionInfo(data);
        }
      })
      .catch(() => {});
    const openLog = () => setIsErrorLogOpen(true);
    window.addEventListener('ctfl-open-error-log', openLog);
    return () => {
      active = false;
      window.removeEventListener('ctfl-open-error-log', openLog);
    };
  }, []);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'modules', label: 'Módulos', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'flashcards', label: 'Flashcards', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'simulados', label: 'Simulados', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'planner', label: 'Cronograma', icon: <Calendar className="w-4 h-4" /> },
    { id: 'notes', label: 'Caderno', icon: <NotebookPen className="w-4 h-4" /> },
    { id: 'settings', label: 'Configurações', icon: <Settings className="w-4 h-4" /> },
  ];

  const activeTitle =
    menuItems.find((m) => m.id === activeTab)?.label ||
    (activeTab === 'active-lesson' ? 'Lição Ativa' : 'Dashboard');

  const validHelpScreens: HelpScreenId[] = [
    'dashboard',
    'modules',
    'active-lesson',
    'flashcards',
    'simulados',
    'planner',
    'notes',
    'settings',
  ];
  const currentHelpScreen: HelpScreenId = validHelpScreens.includes(activeTab as HelpScreenId)
    ? (activeTab as HelpScreenId)
    : 'dashboard';

  return (
    <div className="flex h-dvh bg-[#090d16] text-slate-100 overflow-hidden relative font-sans">
      {/* Sidebar (Desktop) */}
      <motion.aside
        initial={false}
        animate={{ width: isSidebarOpen ? 248 : 76 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="hidden lg:flex bg-[#0b101b] border-r border-slate-800/80 flex-col z-20 shrink-0"
      >
        <div className="h-16 px-4 border-b border-slate-800/80 flex items-center justify-between">
          {isSidebarOpen ? (
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandMark size="sm" />
              <span className="font-display font-bold text-base tracking-tight text-white whitespace-nowrap truncate">
                CTFL Mentor
              </span>
            </div>
          ) : (
            <div className="w-full flex justify-center">
              <BrandMark size="sm" />
            </div>
          )}
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto custom-scrollbar">
          {menuItems.map((item) => (
            <SidebarItem
              key={item.id}
              icon={item.icon}
              label={item.label}
              isActive={activeTab === item.id}
              onClick={() => setActiveTab(item.id)}
              collapsed={!isSidebarOpen}
            />
          ))}

          <div className="pt-3 mt-3 border-t border-slate-800/70">
            <button
              type="button"
              onClick={() => setIsAboutOpen(true)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-900/50 text-slate-300 hover:border-sky-500/30 hover:text-white transition-colors text-left cursor-pointer"
            >
              <Info className="w-4 h-4 text-sky-400 shrink-0" />
              {isSidebarOpen && (
                <span className="font-semibold text-xs whitespace-nowrap">Sobre o Sistema</span>
              )}
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-slate-800/80 bg-[#090d16]/50 space-y-3">
          {isSidebarOpen ? (
            <>
              <div>
                <div className="flex justify-between text-xs text-slate-400 mb-1.5 font-medium">
                  <span>Progresso do Syllabus</span>
                  <span className="font-mono tabular-nums text-slate-200">{progress}%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sky-400 transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 pt-1 border-t border-slate-800/60 tabular-nums">
                <span>v{versionInfo.version}</span>
                <span>{versionInfo.commit ? `${versionInfo.branch || 'main'} · ${versionInfo.commit}` : 'local'}</span>
              </div>
            </>
          ) : (
            <div className="text-center font-mono text-[10px] text-slate-400 tabular-nums">
              {progress}%
            </div>
          )}
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Top Bar Contract: Zone 1 (Toggle + Breadcrumb) — Zone 2 (Clean Page Anchor) — Zone 3 (User Profile) */}
        <header className="h-16 shrink-0 border-b border-slate-800/80 flex items-center justify-between px-4 lg:px-8 bg-[#0b101b]/80">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="hidden lg:flex p-2 -ml-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer"
              aria-label="Alternar barra lateral"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden flex items-center gap-2.5">
              <BrandMark size="sm" />
              <span className="font-display font-bold text-base tracking-tight text-white whitespace-nowrap">
                CTFL Mentor
              </span>
            </div>
            <div className="hidden lg:flex items-center gap-2 text-sm text-slate-400">
              <span className="text-slate-500">CTFL v4.0.1</span>
              <span aria-hidden="true">/</span>
              <span className="text-slate-100 font-semibold whitespace-nowrap">{activeTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {appErrors.length > 0 && (
              <button
                type="button"
                onClick={() => setIsErrorLogOpen(true)}
                title="Abrir log de erros para expandir e copiar"
                aria-label={`Log de erros (${appErrors.length})`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/35 text-rose-200 hover:text-white hover:border-rose-400/60 transition-colors text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>Log ({appErrors.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsScreenHelpOpen(true)}
              title={`Ajuda: ${activeTitle}`}
              aria-label={`Ajuda da tela ${activeTitle}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#121b2b] border border-slate-800 text-slate-300 hover:text-white hover:border-sky-500/40 transition-colors text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="hidden sm:inline">Ajuda</span>
            </button>
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 pl-1">
              <span>Estudante</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-slate-100">
                {getCleanName(user?.displayName || user?.email || 'Estudante')}
              </span>
            </div>
            <div className="w-9 h-9 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center font-mono font-bold text-xs text-sky-300 shrink-0 overflow-hidden">
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt="Avatar"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                getInitials(user?.displayName || user?.email || 'Estudante')
              )}
            </div>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 text-slate-300 hover:text-white bg-slate-800/70 rounded-lg border border-slate-700 cursor-pointer"
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden p-4 lg:p-6 custom-scrollbar">
          <div className="max-w-[1440px] mx-auto h-full flex flex-col min-h-0">
            {children}
          </div>
        </div>
      </main>

      {/* Mobile Drawer & Sobre o Sistema Modal */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#090d16]/95 backdrop-blur-md z-[60] flex flex-col lg:hidden"
          >
            <div className="p-5 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-3">
                <BrandMark size="sm" />
                <span className="font-display font-bold text-lg text-white">CTFL Mentor</span>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 px-5 py-6 space-y-2 overflow-y-auto">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3.5 p-3.5 rounded-xl transition-colors ${
                    activeTab === item.id
                      ? 'bg-sky-500/15 border border-sky-400/30 text-white'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
                  }`}
                >
                  <div className={activeTab === item.id ? 'text-sky-400' : 'text-slate-500'}>
                    {item.icon}
                  </div>
                  <span className="font-semibold text-base">{item.label}</span>
                  {activeTab === item.id && <ChevronRight className="ml-auto w-4 h-4 text-sky-400" />}
                </button>
              ))}

              <div className="pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsAboutOpen(true);
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3.5 p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-sky-400 font-semibold"
                >
                  <Info className="w-5 h-5" />
                  <span>Sobre o Sistema</span>
                </button>
              </div>
            </nav>

            <div className="p-6 border-t border-slate-800 bg-[#0b101b]">
              <div className="flex items-center justify-between mb-2 text-xs text-slate-400">
                <span>Progresso Geral</span>
                <span className="font-mono tabular-nums text-sky-400">{progress}%</span>
              </div>
              <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-sky-400" style={{ width: `${progress}%` }} />
              </div>
            </div>
          </motion.div>
        )}

        {isAboutOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsAboutOpen(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.97, y: 12, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.97, y: 12, opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#0f1623] border border-slate-800 rounded-2xl max-w-2xl w-full p-7 relative shadow-2xl max-h-[88vh] overflow-y-auto custom-scrollbar"
            >
              <button
                type="button"
                onClick={() => setIsAboutOpen(false)}
                aria-label="Fechar janela Sobre o Sistema"
                className="absolute top-5 right-5 p-2 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 mb-5">
                <BrandMark size="md" />
                <div>
                  <span className="text-xs font-mono text-sky-400 block">
                    Sobre o Sistema · v{versionInfo.version}
                  </span>
                  <h2 className="text-xl font-bold text-white leading-tight">
                    CTFL Study Mentor — Arquitetura e Recursos
                  </h2>
                </div>
              </div>

              <div className="space-y-5 text-slate-300 text-sm leading-relaxed">
                <p>
                  O <strong className="text-white">CTFL Study Mentor</strong> é uma plataforma completa de preparação para a certificação ISTQB CTFL v4.0.1 que funciona tanto 100% offline quanto conectada a provedores de IA (Gemini, OpenAI, OpenRouter, Ollama ou GGUF local).
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div className="p-4 rounded-xl border border-slate-800 bg-[#121b2b]">
                    <div className="flex items-center gap-2 text-sky-400 mb-1.5 font-semibold text-sm">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>Privacidade &amp; Banco SQLite</span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Progresso, flashcards, anotações, rascunho livre, lembretes, preferências e Knowledge Base ficam no SQLite local; chaves de API permanecem somente no <code className="text-slate-200">.env</code> do servidor.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-800 bg-[#121b2b]">
                    <div className="flex items-center gap-2 text-sky-400 mb-1.5 font-semibold text-sm">
                      <BrainCircuit className="w-4 h-4 shrink-0" />
                      <span>Repetição Espaçada (SM-2)</span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      O algoritmo SuperMemo-2 agenda revisões personalizadas para cards gerados nas lições, criados manualmente ou convertidos das suas notas e respostas do Tutor.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-800 bg-[#121b2b]">
                    <div className="flex items-center gap-2 text-emerald-400 mb-1.5 font-semibold text-sm">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Syllabus 4.0.1 + RAG Offline</span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      As 22 lições oficiais, simulados K1–K3 e FAQ inteligente funcionam sem internet, complementados por indexação local (RAG) dos PDFs enviados por você.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-800 bg-[#121b2b]">
                    <div className="flex items-center gap-2 text-sky-400 mb-1.5 font-semibold text-sm">
                      <Cpu className="w-4 h-4 shrink-0" />
                      <span>Explicador em Voz &amp; Caderno</span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Ouça leitura e explicações automáticas em pt-BR (Online, Kokoro 82M ou Piper TTS), registre notas nas aulas e acompanhe lembretes no Cronograma e Dashboard.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/60 text-xs text-slate-300 flex gap-3 items-start">
                  <Shield className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <span>
                    Precisa entender os botões de uma tela específica? Clique no ícone <strong className="text-white">Ajuda (?)</strong> no topo de qualquer tela para abrir o manual detalhado daquela área.
                  </span>
                </div>

                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/60 text-xs text-slate-400 text-center space-y-1.5">
                  <p>Desenvolvido por</p>
                  <p className="text-white font-bold text-sm">Alvaro Navega</p>
                  <a
                    href="https://www.linkedin.com/in/alvaronavega/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sky-400 hover:text-sky-300 font-semibold text-xs transition-colors pt-0.5"
                  >
                    <svg className="w-4 h-4 fill-current text-sky-400" viewBox="0 0 24 24">
                      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
                    </svg>
                    <span>Conectar no LinkedIn</span>
                  </a>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAboutOpen(false);
                    setIsScreenHelpOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#121b2b] border border-slate-700 text-slate-200 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4 text-sky-400" />
                  <span>Abrir ajuda da tela atual</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAboutOpen(false)}
                  className="bg-sky-500 hover:bg-sky-400 text-slate-950 px-6 py-2.5 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                >
                  Voltar aos estudos
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ScreenHelpModal
        key={`screen-help-${currentHelpScreen}-${isScreenHelpOpen}`}
        isOpen={isScreenHelpOpen}
        screenId={currentHelpScreen}
        onClose={() => setIsScreenHelpOpen(false)}
      />

      <ErrorLogModal
        isOpen={isErrorLogOpen}
        onClose={() => setIsErrorLogOpen(false)}
      />
    </div>
  );
};
