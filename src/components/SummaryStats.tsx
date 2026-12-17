import React from 'react';
import { Policy, MonthKey } from '../types/policy';
import { CheckCircle2, AlertCircle, BellRing, CalendarDays, Ban } from 'lucide-react';

interface SummaryStatsProps {
  policies: Policy[];
  currentMonthKey: MonthKey;
  onOpenReminders?: () => void;
}

export const SummaryStats: React.FC<SummaryStatsProps> = ({
  policies,
  currentMonthKey,
  onOpenReminders,
}) => {
  const total = policies.length;
  const enVigor = policies.filter((p) => p.estatus === 'En Vigor').length;
  const anuladas = policies.filter((p) => p.estatus === 'Anulada').length;

  // Compute reminders statistics
  const todayStr = new Date().toISOString().split('T')[0];
  let pendingRemindersCount = 0;
  let todayRemindersCount = 0;
  let unattendedPastCount = 0;

  policies.forEach((p) => {
    if (p.bitacora && Array.isArray(p.bitacora)) {
      p.bitacora.forEach((b) => {
        if (b.recordatorioFecha) {
          const isAtendido = b.recordatorioAtendido === true;
          if (!isAtendido) {
            pendingRemindersCount++;
            if (b.recordatorioFecha === todayStr) {
              todayRemindersCount++;
            } else if (b.recordatorioFecha < todayStr) {
              unattendedPastCount++;
            }
          }
        }
      });
    }
  });

  const currentMonthPaid = policies.filter((p) => p[currentMonthKey] === 'Pagado').length;
  const currentMonthPending = policies.filter((p) => p[currentMonthKey] === 'Pendiente').length;
  const currentMonthWarned = policies.filter((p) => p[currentMonthKey] === 'Avisado').length;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 mb-6">
      <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs flex items-center gap-3">
        <div className="w-9 h-9 rounded-md bg-blue-50 text-blue-800 flex items-center justify-center font-bold">
          {total}
        </div>
        <div>
          <p className="text-xs text-slate-500 font-medium">Total Cartera</p>
          <p className="text-sm font-bold text-slate-800">{total} pólizas</p>
        </div>
      </div>

      <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs flex items-center gap-3">
        <div className="w-9 h-9 rounded-md bg-emerald-50 text-emerald-700 flex items-center justify-center">
          <CheckCircle2 className="w-5 h-5" />
        </div>
        <div>
          <p className="text-xs text-slate-500 font-medium">En Vigor</p>
          <p className="text-sm font-bold text-emerald-800">
            {enVigor} <span className="text-xs font-normal text-slate-400">({total > 0 ? Math.round((enVigor / total) * 100) : 0}%)</span>
          </p>
        </div>
      </div>

      {/* Recordatorios (Sustituye a Prorrogadas) */}
      <div
        onClick={onOpenReminders}
        className={`bg-white p-3.5 rounded-lg border transition-all ${
          onOpenReminders ? 'cursor-pointer hover:border-amber-400 hover:shadow-xs' : ''
        } ${
          todayRemindersCount > 0 || unattendedPastCount > 0
            ? 'border-amber-300 ring-1 ring-amber-200 bg-amber-50/20'
            : 'border-slate-200'
        } shadow-xs flex items-center gap-3`}
        title="Ver recordatorios de la bitácora (haz clic para ver alertas)"
      >
        <div
          className={`w-9 h-9 rounded-md flex items-center justify-center shrink-0 ${
            todayRemindersCount > 0 || unattendedPastCount > 0
              ? 'bg-amber-100 text-amber-800'
              : 'bg-indigo-50 text-indigo-700'
          }`}
        >
          <BellRing className={`w-5 h-5 ${todayRemindersCount > 0 ? 'animate-bounce' : ''}`} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <p className="text-xs text-slate-500 font-medium">Recordatorios</p>
            {todayRemindersCount > 0 && (
              <span className="text-[10px] bg-amber-500 text-slate-950 font-black px-1.5 py-0.2 rounded-full">
                {todayRemindersCount} hoy
              </span>
            )}
          </div>
          <p className="text-sm font-bold text-slate-900 truncate">
            {pendingRemindersCount}{' '}
            <span className="text-xs font-normal text-slate-400">
              ({todayRemindersCount} hoy &bull; {unattendedPastCount} venc.)
            </span>
          </p>
        </div>
      </div>

      <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs flex items-center gap-3">
        <div className="w-9 h-9 rounded-md bg-rose-50 text-rose-700 flex items-center justify-center">
          <Ban className="w-5 h-5" />
        </div>
        <div>
          <p className="text-xs text-slate-500 font-medium">Anuladas</p>
          <p className="text-sm font-bold text-rose-800">{anuladas}</p>
        </div>
      </div>

      <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs flex items-center gap-3">
        <div className="w-9 h-9 rounded-md bg-emerald-50 text-emerald-700 flex items-center justify-center">
          <CalendarDays className="w-5 h-5" />
        </div>
        <div>
          <p className="text-xs text-slate-500 font-medium uppercase font-semibold">Mes ({currentMonthKey}) Pagados</p>
          <p className="text-sm font-bold text-emerald-800">{currentMonthPaid}</p>
        </div>
      </div>

      <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs flex items-center gap-3">
        <div className="w-9 h-9 rounded-md bg-amber-50 text-amber-800 flex items-center justify-center">
          <AlertCircle className="w-5 h-5" />
        </div>
        <div>
          <p className="text-xs text-slate-500 font-medium uppercase font-semibold">Mes ({currentMonthKey}) Pendientes</p>
          <p className="text-sm font-bold text-amber-900">
            {currentMonthPending} <span className="text-xs font-normal text-purple-700 font-semibold">({currentMonthWarned} avisados)</span>
          </p>
        </div>
      </div>
    </div>
  );
};
