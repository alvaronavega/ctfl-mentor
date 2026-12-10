import React from 'react';
import {
  TrendingUp,
  BookOpen,
  CheckCircle,
  Target,
  Award,
  BrainCircuit,
  Bell,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
} from 'recharts';
import { MODULES } from '../../constants';
import { motion } from 'motion/react';

const StatCard = ({ label, value, icon, sublabel }: any) => (
  <div className="astryx-panel p-4 flex items-center justify-between gap-3">
    <div className="min-w-0">
      <p className="text-xs font-medium text-slate-400 truncate">{label}</p>
      <div className="flex items-baseline gap-2 mt-1">
        <p className="text-2xl font-display font-bold text-white tracking-tight tabular-nums">
          {value}
        </p>
        {sublabel && (
          <span className="text-[11px] font-mono text-emerald-400 tabular-nums truncate">
            {sublabel}
          </span>
        )}
      </div>
    </div>
    <div className="p-2.5 rounded-xl bg-slate-800/70 border border-slate-700/70 text-sky-400 shrink-0">
      {icon}
    </div>
  </div>
);

export const Dashboard = ({
  statistics,
  user,
  reviewCount = 0,
  pendingRemindersCount = 0,
  overdueRemindersCount = 0,
  onOpenReminders,
}: {
  statistics?: any;
  user?: any;
  reviewCount?: number;
  pendingRemindersCount?: number;
  overdueRemindersCount?: number;
  onOpenReminders?: () => void;
}) => {
  const readiness = statistics?.readinessScore || 0;
  const completedLessons = React.useMemo(
    () => statistics?.completedLessons || [],
    [statistics?.completedLessons]
  );
  const totalLessons = MODULES.reduce((acc, m) => acc + m.lessons.length, 0);

  const moduleMastery = MODULES.map((module) => {
    const total = module.lessons.length;
    const completed = module.lessons.filter((l) => completedLessons.includes(l)).length;
    const percentage = Math.round((completed / total) * 100);
    return {
      id: module.id,
      name: module.shortName,
      fullName: module.title,
      mastery: percentage,
      total,
      completed,
    };
  });

  const radarData = moduleMastery.map((m) => ({
    subject: m.name,
    A: m.mastery,
    fullMark: 100,
  }));

  const dailyActivity = statistics?.dailyActivity;

  const activityData = React.useMemo(() => {
    const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
    const now = new Date();
    const dayOfWeek = (now.getDay() + 6) % 7;
    const monday = new Date(now);
    monday.setDate(now.getDate() - dayOfWeek);

    return days.map((name, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const entry = dailyActivity?.[key];
      return {
        name,
        estudo: entry?.estudo || 0,
        revisao: entry?.revisao || 0,
      };
    });
  }, [dailyActivity]);

  const rawName = user?.displayName || user?.email || 'Estudante';
  const cleanName = rawName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const firstName = cleanName.split(/\s+/)[0] || 'Estudante';

  const weakestModule = [...moduleMastery].sort((a, b) => a.mastery - b.mastery)[0];
  const strongestModule = [...moduleMastery].sort((a, b) => b.mastery - a.mastery)[0];

  return (
    <div className="h-full flex flex-col gap-4 min-h-0 overflow-y-auto lg:overflow-hidden">
      {/* Compact Top Insight Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800/80 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="text-sky-400 font-semibold">Visão Geral</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">
              Próximo foco: <strong className="text-slate-200">{weakestModule?.fullName}</strong>
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight mt-0.5">
            Bem-vindo, {firstName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {pendingRemindersCount > 0 && (
            <button
              type="button"
              onClick={onOpenReminders}
              className={`flex items-center gap-2 text-xs px-3.5 py-2 rounded-xl border transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                overdueRemindersCount > 0
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:border-rose-400/50'
                  : 'bg-[#0f1623] border-slate-800 text-slate-300 hover:border-sky-500/40 hover:text-white'
              }`}
            >
              <Bell className={`w-3.5 h-3.5 ${overdueRemindersCount > 0 ? 'text-rose-400' : 'text-sky-400'}`} />
              <span>
                {overdueRemindersCount > 0
                  ? `${overdueRemindersCount} atrasado(s) · ${pendingRemindersCount} lembretes`
                  : `${pendingRemindersCount} ${pendingRemindersCount === 1 ? 'lembrete' : 'lembretes'}`}
              </span>
            </button>
          )}
          <div className="flex items-center gap-2 text-xs text-slate-300 bg-[#0f1623] border border-slate-800 px-3.5 py-2 rounded-xl shrink-0 tabular-nums whitespace-nowrap">
            <Award className="w-4 h-4 text-sky-400" />
            <span>{reviewCount > 0 ? `${reviewCount} cards pendentes` : 'Revisões em dia'}</span>
          </div>
        </div>
      </div>

      {/* 4 Tabular KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 shrink-0">
        <StatCard
          label="Lições Concluídas"
          value={`${completedLessons.length}/${totalLessons}`}
          icon={<BookOpen className="w-4 h-4" />}
          sublabel={completedLessons.length > 0 ? 'em andamento' : undefined}
        />
        <StatCard
          label="Cards Dominados"
          value={statistics?.cardsMastered || 0}
          icon={<BrainCircuit className="w-4 h-4" />}
          sublabel={(statistics?.cardsMastered || 0) > 0 ? 'SRS ativo' : undefined}
        />
        <StatCard
          label="Média de Acerto"
          value={`${statistics?.avgQuizScore || 0}%`}
          icon={<Target className="w-4 h-4" />}
          sublabel={
            (statistics?.examCount || 0) > 0 ? `${statistics.examCount} simulado(s)` : undefined
          }
        />
        <div className="astryx-panel p-4 flex flex-col justify-between border-emerald-500/25">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-400">Prontidão Estimada</p>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-display font-bold text-emerald-400 tabular-nums">
              {readiness}%
            </span>
            <span className="text-[11px] font-mono text-slate-500">META ≥ 65%</span>
          </div>
          <div className="mt-2 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${readiness}%` }}
              className="h-full bg-emerald-400 transition-all duration-700"
            />
          </div>
        </div>
      </div>

      {/* Main Viewport-Locked Bento Row */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Cognitive Radar */}
        <div className="lg:col-span-4 astryx-panel p-5 flex flex-col min-h-[280px] lg:min-h-0">
          <div className="flex items-center justify-between shrink-0">
            <div>
              <h2 className="text-base font-display font-bold text-white">Domínio por Área</h2>
              <p className="text-xs text-slate-400">Equilíbrio entre os 6 capítulos</p>
            </div>
          </div>

          <div className="flex-1 min-h-0 flex items-center justify-center my-2">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="74%" data={radarData}>
                <PolarGrid stroke="rgba(148, 163, 184, 0.14)" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: '#94A3B8', fontSize: 11, fontWeight: 600 }}
                />
                <Radar
                  name="Domínio"
                  dataKey="A"
                  stroke="#38BDF8"
                  fill="#38BDF8"
                  fillOpacity={0.22}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800/80 shrink-0 text-xs">
            <div className="min-w-0">
              <span className="text-slate-500 block">Reforçar</span>
              <p className="font-semibold text-sky-400 truncate" title={weakestModule?.fullName}>
                {weakestModule?.mastery === 100 ? 'Tudo concluído' : weakestModule?.name}
              </p>
            </div>
            <div className="min-w-0">
              <span className="text-slate-500 block">Destaque</span>
              <p className="font-semibold text-emerald-400 truncate" title={strongestModule?.fullName}>
                {strongestModule && strongestModule.mastery > 0
                  ? strongestModule.name
                  : 'Nenhum ainda'}
              </p>
            </div>
          </div>
        </div>

        {/* Weekly Activity */}
        <div className="lg:col-span-5 astryx-panel p-5 flex flex-col min-h-[280px] lg:min-h-0">
          <div className="flex items-center justify-between mb-3 shrink-0">
            <div>
              <h2 className="text-base font-display font-bold text-white">Consistência Semanal</h2>
              <p className="text-xs text-slate-400">Lições e revisões na semana</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-sky-400 rounded-sm inline-block" /> Estudo
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-slate-600 rounded-sm inline-block" /> Revisão
              </span>
            </div>
          </div>

          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activityData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgba(148, 163, 184, 0.08)"
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 11, fontWeight: 600 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={28}
                  tick={{ fill: '#64748B', fontSize: 11, fontWeight: 600 }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.06)' }}
                  contentStyle={{
                    backgroundColor: '#0F1623',
                    borderRadius: '10px',
                    border: '1px solid rgba(148, 163, 184, 0.2)',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: '#F1F5F9' }}
                />
                <Bar dataKey="estudo" fill="#38BDF8" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="revisao" fill="#475569" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 6-Chapter Syllabus Map (fits directly inside the viewport grid) */}
        <div className="lg:col-span-3 astryx-panel p-5 flex flex-col min-h-[280px] lg:min-h-0">
          <div className="flex items-center justify-between mb-3 shrink-0">
            <div>
              <h2 className="text-base font-display font-bold text-white">Mapa do Syllabus</h2>
              <p className="text-xs text-slate-400">Versão 4.0.1</p>
            </div>
            <span className="text-xs font-mono text-slate-400 tabular-nums">6 caps</span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-2.5 pr-1">
            {moduleMastery.map((m) => (
              <div
                key={m.id}
                className="p-3 rounded-xl bg-[#121b2b] border border-slate-800/90 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-mono text-sky-400">Cap. 0{m.id}</span>
                    <h4 className="text-xs font-semibold text-slate-100 leading-snug line-clamp-1">
                      {m.fullName}
                    </h4>
                  </div>
                  {m.mastery === 100 ? (
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <span className="text-xs font-mono text-slate-400 tabular-nums shrink-0">
                      {m.completed}/{m.total}
                    </span>
                  )}
                </div>

                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      m.mastery === 100 ? 'bg-emerald-400' : 'bg-sky-400'
                    }`}
                    style={{ width: `${m.mastery}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
