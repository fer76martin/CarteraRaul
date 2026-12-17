import React, { useState, useMemo } from 'react';
import {
  BellRing,
  AlertCircle,
  CheckCircle2,
  Calendar,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Phone,
  ExternalLink,
  Check,
  RotateCcw,
  Clock,
  Sparkles,
} from 'lucide-react';
import { Policy, CommentEntry } from '../types/policy';

interface ReminderItem {
  policy: Policy;
  comment: CommentEntry;
  type: 'today' | 'overdue' | 'upcoming' | 'attended';
  date: string;
}

interface RemindersAlertProps {
  policies: Policy[];
  currentUser: string;
  onOpenBitacora: (policy: Policy) => void;
  onToggleReminderAtendido: (policyId: number, commentId: string) => void;
  onOpenWhatsApp?: (policy: Policy) => void;
}

export const RemindersAlert: React.FC<RemindersAlertProps> = ({
  policies,
  currentUser: _currentUser,
  onOpenBitacora,
  onToggleReminderAtendido,
  onOpenWhatsApp,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [activeFilter, setActiveFilter] = useState<'all_pending' | 'today' | 'overdue' | 'attended'>('all_pending');

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Collect all reminders across all policies
  const allReminders = useMemo<ReminderItem[]>(() => {
    const list: ReminderItem[] = [];

    policies.forEach((p) => {
      if (p.bitacora && Array.isArray(p.bitacora)) {
        p.bitacora.forEach((b) => {
          if (b.recordatorioFecha) {
            let type: ReminderItem['type'] = 'upcoming';
            if (b.recordatorioAtendido) {
              type = 'attended';
            } else if (b.recordatorioFecha === todayStr) {
              type = 'today';
            } else if (b.recordatorioFecha < todayStr) {
              type = 'overdue';
            }

            list.push({
              policy: p,
              comment: b,
              type,
              date: b.recordatorioFecha,
            });
          }
        });
      }
    });

    // Sort: overdue first, then today, then upcoming, attended last. Within same group, sort by date
    return list.sort((a, b) => {
      const order = { overdue: 1, today: 2, upcoming: 3, attended: 4 };
      if (order[a.type] !== order[b.type]) {
        return order[a.type] - order[b.type];
      }
      return a.date.localeCompare(b.date);
    });
  }, [policies, todayStr]);

  const todayReminders = useMemo(
    () => allReminders.filter((r) => r.type === 'today'),
    [allReminders]
  );

  const overdueReminders = useMemo(
    () => allReminders.filter((r) => r.type === 'overdue'),
    [allReminders]
  );

  const pendingReminders = useMemo(
    () => allReminders.filter((r) => r.type === 'today' || r.type === 'overdue' || r.type === 'upcoming'),
    [allReminders]
  );

  const attendedReminders = useMemo(
    () => allReminders.filter((r) => r.type === 'attended'),
    [allReminders]
  );

  // Filtered list based on selected tab
  const displayedReminders = useMemo(() => {
    switch (activeFilter) {
      case 'today':
        return todayReminders;
      case 'overdue':
        return overdueReminders;
      case 'attended':
        return attendedReminders;
      case 'all_pending':
      default:
        return pendingReminders;
    }
  }, [activeFilter, todayReminders, overdueReminders, attendedReminders, pendingReminders]);

  const urgentCount = todayReminders.length + overdueReminders.length;

  // Format clean WhatsApp phone link (direct protocol avoids broken wa.me redirects)
  const getWhatsAppLink = (prefijo?: string, tel?: string) => {
    if (!tel) return null;
    const cleanNumber = `${prefijo || '+52'}${tel}`.replace(/[^\d+]/g, '');
    const numOnly = cleanNumber.startsWith('+') ? cleanNumber.slice(1) : cleanNumber;
    return `whatsapp://send?phone=${numOnly}`;
  };

  return (
    <section
      id="seccion-recordatorios"
      className={`mb-6 rounded-xl border transition-all duration-200 overflow-hidden shadow-xs ${
        urgentCount > 0
          ? 'bg-gradient-to-r from-amber-500/10 via-amber-50/50 to-orange-500/10 border-amber-300 ring-1 ring-amber-200'
          : 'bg-white border-slate-200'
      }`}
    >
      {/* Alert Header Banner */}
      <div className="p-4 sm:px-6 flex items-center justify-between flex-wrap gap-3 border-b border-amber-200/60 bg-amber-500/15">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
              urgentCount > 0 ? 'bg-amber-500 text-slate-950' : 'bg-slate-100 text-slate-700'
            }`}
          >
            <BellRing className={`w-5 h-5 ${todayReminders.length > 0 ? 'animate-bounce' : ''}`} />
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
                Alertas de Recordatorios de Bitácora
              </h2>
              {todayReminders.length > 0 && (
                <span className="text-xs bg-amber-500 text-slate-950 font-black px-2 py-0.5 rounded-full shadow-2xs animate-pulse">
                  {todayReminders.length} para Hoy
                </span>
              )}
              {overdueReminders.length > 0 && (
                <span className="text-xs bg-rose-600 text-white font-bold px-2 py-0.5 rounded-full shadow-2xs">
                  {overdueReminders.length} no atendidos / vencidos
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Gestión de seguimientos programados con clientes: promesas de pago, llamadas y acuerdos.
            </p>
          </div>
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-white/90 hover:bg-white text-slate-700 hover:text-slate-900 border border-amber-200 rounded-lg text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
          >
            {isExpanded ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Minimizar</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>
                  Ver {pendingReminders.length > 0 ? `(${pendingReminders.length})` : 'Alertas'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="p-4 sm:p-6 space-y-4">
          {/* Quick Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveFilter('all_pending')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 cursor-pointer ${
                activeFilter === 'all_pending'
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              Todos los Pendientes ({pendingReminders.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('today')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 cursor-pointer ${
                activeFilter === 'today'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-amber-50/50'
              }`}
            >
              🔔 Del Día / Hoy ({todayReminders.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('overdue')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 cursor-pointer ${
                activeFilter === 'overdue'
                  ? 'bg-rose-700 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-rose-50/50'
              }`}
            >
              ⚠️ No Atendidos / Vencidos ({overdueReminders.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('attended')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 cursor-pointer ${
                activeFilter === 'attended'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-emerald-50/50'
              }`}
            >
              ✓ Ya Atendidos ({attendedReminders.length})
            </button>
          </div>

          {/* List of Reminder Cards */}
          {displayedReminders.length === 0 ? (
            <div className="text-center py-8 bg-white/70 rounded-xl border border-dashed border-slate-200 text-slate-500 text-xs">
              <Sparkles className="w-8 h-8 mx-auto mb-2 text-amber-500 opacity-60" />
              <p className="font-semibold text-slate-700 text-sm">
                {activeFilter === 'today'
                  ? '¡No hay recordatorios pendientes para hoy!'
                  : activeFilter === 'overdue'
                  ? '¡Excelente! No tienes recordatorios vencidos pendientes.'
                  : activeFilter === 'attended'
                  ? 'Aún no hay recordatorios marcados como atendidos.'
                  : '¡No hay recordatorios pendientes en este momento!'}
              </p>
              <p className="text-slate-400 mt-1">
                Puedes programar uno nuevo en cualquier momento al agregar una nota en la bitácora de una póliza.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayedReminders.map(({ policy, comment, type, date }) => {
                const isAtendido = type === 'attended';
                const isToday = type === 'today';
                const isOverdue = type === 'overdue';
                const waLink = getWhatsAppLink(policy.prefijoTelefono, policy.telefono);

                return (
                  <div
                    key={`${policy.id}-${comment.id}`}
                    className={`rounded-xl p-4 border transition-all bg-white shadow-2xs hover:shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      isToday
                        ? 'border-amber-400 ring-2 ring-amber-200/70'
                        : isOverdue
                        ? 'border-rose-300 ring-1 ring-rose-200'
                        : isAtendido
                        ? 'border-emerald-200 opacity-90'
                        : 'border-slate-200'
                    }`}
                  >
                    {/* Left: Client & Policy Metadata */}
                    <div className="space-y-1.5 md:w-1/3 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {isToday ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black text-[11px] shadow-2xs">
                            <BellRing className="w-3 h-3" /> HOY
                          </span>
                        ) : isOverdue ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 font-bold text-[11px]">
                            <AlertCircle className="w-3 h-3 text-rose-600" /> NO ATENDIDO
                          </span>
                        ) : isAtendido ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-[11px]">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> ATENDIDO
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold text-[11px]">
                            <Calendar className="w-3 h-3 text-indigo-500" /> PRÓXIMO
                          </span>
                        )}

                        <span className="font-mono text-xs font-bold text-blue-950 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                          {policy.poliza}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Clave: <strong className="font-mono text-slate-700">{policy.clave}</strong>
                        </span>
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {policy.contratante}
                        </p>
                        {policy.asegurado && policy.asegurado !== policy.contratante && (
                          <p className="text-xs text-slate-500 truncate">
                            Asegurado: {policy.asegurado}
                          </p>
                        )}
                      </div>

                      {/* Phone with WhatsApp Link */}
                      <div className="flex items-center gap-2 pt-0.5 flex-wrap">
                        {policy.telefono ? (
                          <span className="inline-flex items-center gap-1 text-xs text-slate-700 font-mono">
                            <Phone className="w-3 h-3 text-slate-400" />
                            {policy.prefijoTelefono || '+52'} {policy.telefono}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Sin teléfono</span>
                        )}

                        {waLink &&
                          (onOpenWhatsApp ? (
                            <button
                              type="button"
                              onClick={() => onOpenWhatsApp(policy)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded border border-emerald-200 transition-colors cursor-pointer"
                              title="Preparar recordatorio por WhatsApp"
                            >
                              <ExternalLink className="w-2.5 h-2.5" />
                              WhatsApp
                            </button>
                          ) : (
                            <a
                              href={waLink}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded border border-emerald-200 transition-colors"
                              title="Contactar por WhatsApp"
                            >
                              <ExternalLink className="w-2.5 h-2.5" />
                              WhatsApp
                            </a>
                          ))}
                      </div>
                    </div>

                    {/* Middle: The Note text */}
                    <div className="md:w-5/12 bg-slate-50/80 p-3 rounded-lg border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="flex items-center gap-1 font-medium">
                          <Clock className="w-3 h-3 text-slate-400" />
                          Nota del {comment.fecha} {comment.autor ? `(${comment.autor})` : ''}
                        </span>
                        <span className="font-bold text-slate-700 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-amber-600" />
                          Fecha alerta: <span className="font-mono">{date}</span>
                        </span>
                      </div>
                      <p className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                        {comment.texto}
                      </p>

                      {isAtendido && comment.recordatorioAtendidoFecha && (
                        <p className="text-[10.5px] text-emerald-700 pt-1 font-medium border-t border-slate-200/60 mt-1">
                          ✓ Atendido el {comment.recordatorioAtendidoFecha}{' '}
                          {comment.recordatorioAtendidoPor ? `por ${comment.recordatorioAtendidoPor}` : ''}
                        </p>
                      )}
                    </div>

                    {/* Right: Action Buttons */}
                    <div className="flex items-center gap-2 shrink-0 md:flex-col sm:items-end justify-end">
                      <button
                        type="button"
                        onClick={() => onToggleReminderAtendido(policy.id, comment.id)}
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold shadow-xs transition-all cursor-pointer w-full sm:w-auto ${
                          isAtendido
                            ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        {isAtendido ? (
                          <>
                            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                            Reabrir Recordatorio
                          </>
                        ) : (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Marcar como Atendido
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenBitacora(policy)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-blue-50 text-blue-900 border border-blue-200 hover:border-blue-400 transition-colors cursor-pointer w-full sm:w-auto"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-blue-700" />
                        Ver Bitácora Completa
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
