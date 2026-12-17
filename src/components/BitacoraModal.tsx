import React, { useState } from 'react';
import {
  X,
  MessageSquare,
  Plus,
  Edit2,
  Trash2,
  Calendar,
  Clock,
  Check,
  User as UserIcon,
  BellRing,
  CheckCircle2,
  AlertCircle,
  CalendarClock,
} from 'lucide-react';
import { Policy, CommentEntry } from '../types/policy';

interface BitacoraModalProps {
  isOpen: boolean;
  policy: Policy | null;
  currentUser: string;
  onClose: () => void;
  onUpdateBitacora: (policyId: number, comments: CommentEntry[]) => void;
}

export const BitacoraModal: React.FC<BitacoraModalProps> = ({
  isOpen,
  policy,
  currentUser,
  onClose,
  onUpdateBitacora,
}) => {
  if (!isOpen || !policy) return null;

  const getTodayDateString = () => {
    return new Date().toISOString().split('T')[0];
  };

  const getCurrentDateTimeString = () => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const yyyy = now.getFullYear();
    const mm = pad(now.getMonth() + 1);
    const dd = pad(now.getDate());
    const hh = pad(now.getHours());
    const min = pad(now.getMinutes());
    return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
  };

  const getFutureDate = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  };

  const [fechaCaptura, setFechaCaptura] = useState(getCurrentDateTimeString());
  const [autorCaptura, setAutorCaptura] = useState(currentUser || 'Asesor');
  const [nuevoTexto, setNuevoTexto] = useState('');

  // Reminder state for new comment
  const [hasReminder, setHasReminder] = useState(false);
  const [reminderDate, setReminderDate] = useState(getTodayDateString());

  // Edit comment state
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editTexto, setEditTexto] = useState('');
  const [editFecha, setEditFecha] = useState('');
  const [editAutor, setEditAutor] = useState('');
  const [editHasReminder, setEditHasReminder] = useState(false);
  const [editReminderDate, setEditReminderDate] = useState('');
  const [editReminderAtendido, setEditReminderAtendido] = useState(false);

  const getExistingComments = (): CommentEntry[] => {
    if (policy.bitacora && policy.bitacora.length > 0) {
      return policy.bitacora;
    }
    if (policy.comentarios && policy.comentarios.trim().length > 0) {
      return [
        {
          id: `${policy.id}-initial`,
          fecha: policy.fecha ? `${policy.fecha} 10:00` : getCurrentDateTimeString(),
          texto: policy.comentarios,
          autor: policy.updatedBy || currentUser || 'Asesor',
        },
      ];
    }
    return [];
  };

  const comments = getExistingComments();

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoTexto.trim()) return;

    const newEntry: CommentEntry = {
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      fecha: fechaCaptura || getCurrentDateTimeString(),
      texto: nuevoTexto.trim(),
      autor: autorCaptura.trim() || currentUser || 'Asesor',
      ...(hasReminder && reminderDate
        ? {
            recordatorioFecha: reminderDate,
            recordatorioAtendido: false,
          }
        : {}),
    };

    const updated = [newEntry, ...comments];
    onUpdateBitacora(policy.id, updated);
    setNuevoTexto('');
    setFechaCaptura(getCurrentDateTimeString());
    setHasReminder(false);
    setReminderDate(getTodayDateString());
  };

  const handleStartEdit = (entry: CommentEntry) => {
    setEditingCommentId(entry.id);
    setEditTexto(entry.texto);
    setEditFecha(entry.fecha);
    setEditAutor(entry.autor || currentUser || 'Asesor');
    setEditHasReminder(Boolean(entry.recordatorioFecha));
    setEditReminderDate(entry.recordatorioFecha || getTodayDateString());
    setEditReminderAtendido(Boolean(entry.recordatorioAtendido));
  };

  const handleCancelEdit = () => {
    setEditingCommentId(null);
    setEditTexto('');
    setEditFecha('');
    setEditAutor('');
    setEditHasReminder(false);
    setEditReminderDate('');
    setEditReminderAtendido(false);
  };

  const handleSaveEdit = (commentId: string) => {
    if (!editTexto.trim()) return;
    const updated = comments.map((c) => {
      if (c.id === commentId) {
        const hasRem = editHasReminder && Boolean(editReminderDate);
        const base: CommentEntry = {
          id: c.id,
          texto: editTexto.trim(),
          fecha: editFecha || c.fecha,
          autor: editAutor.trim() || c.autor || currentUser,
        };
        if (hasRem) {
          base.recordatorioFecha = editReminderDate;
          base.recordatorioAtendido = editReminderAtendido;
          if (editReminderAtendido) {
            base.recordatorioAtendidoPor = c.recordatorioAtendidoPor || currentUser;
            base.recordatorioAtendidoFecha =
              c.recordatorioAtendidoFecha || getCurrentDateTimeString();
          }
        }
        return base;
      }
      return c;
    });
    onUpdateBitacora(policy.id, updated);
    handleCancelEdit();
  };

  const handleToggleAtendido = (commentId: string) => {
    const updated = comments.map((c) => {
      if (c.id === commentId) {
        const nextAtendido = !c.recordatorioAtendido;
        const copy: CommentEntry = {
          id: c.id,
          fecha: c.fecha,
          texto: c.texto,
          ...(c.autor ? { autor: c.autor } : {}),
          ...(c.recordatorioFecha ? { recordatorioFecha: c.recordatorioFecha } : {}),
          recordatorioAtendido: nextAtendido,
        };
        if (nextAtendido) {
          copy.recordatorioAtendidoPor = currentUser;
          copy.recordatorioAtendidoFecha = getCurrentDateTimeString();
        }
        return copy;
      }
      return c;
    });
    onUpdateBitacora(policy.id, updated);
  };

  const handleDeleteComment = (commentId: string) => {
    if (window.confirm('¿Deseas eliminar este registro de la bitácora?')) {
      const updated = comments.filter((c) => c.id !== commentId);
      onUpdateBitacora(policy.id, updated);
      if (editingCommentId === commentId) {
        handleCancelEdit();
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden my-6 flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="bg-blue-950 text-white px-6 py-4 flex items-center justify-between border-b border-blue-900">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-800 text-white flex items-center justify-center shadow-xs">
              <MessageSquare className="w-5 h-5 text-sky-300" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-tight">
                Bitácora de Seguimiento y Comentarios
              </h2>
              <p className="text-xs text-blue-200">
                Póliza: <strong className="text-white font-mono">{policy.poliza}</strong> &bull;{' '}
                {policy.contratante}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-blue-300 hover:text-white p-1 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* Quick info banner */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
            <div>
              <span className="text-slate-400 block font-medium">Clave Asesor:</span>
              <span className="font-semibold text-slate-800 font-mono">{policy.clave}</span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Plan:</span>
              <span className="font-semibold text-slate-800 truncate block">{policy.plan}</span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Estatus:</span>
              <span className="font-semibold text-slate-800">{policy.estatus}</span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Día Cobro:</span>
              <span className="font-semibold text-slate-800">Día {policy.fechaCobro || '--'}</span>
            </div>
          </div>

          {/* Form to add a new note */}
          <form
            onSubmit={handleAddComment}
            className="bg-blue-50/60 border border-blue-200 rounded-xl p-4 shadow-2xs space-y-3"
          >
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold text-blue-950 uppercase tracking-wide flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-blue-700" />
                Registrar Nuevo Comentario en Bitácora
              </span>

              {/* Botón de recordatorio con fecha */}
              <button
                type="button"
                onClick={() => setHasReminder(!hasReminder)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  hasReminder
                    ? 'bg-amber-500 text-slate-950 shadow-xs ring-2 ring-amber-300'
                    : 'bg-white text-slate-700 border border-slate-300 hover:border-amber-400 hover:bg-amber-50/50'
                }`}
              >
                <BellRing className={`w-3.5 h-3.5 ${hasReminder ? 'text-slate-950' : 'text-amber-600'}`} />
                <span>{hasReminder ? 'Recordatorio Activado' : 'Agregar Recordatorio con Fecha'}</span>
              </button>
            </div>

            {/* Panel de configuración de Recordatorio si está activo */}
            {hasReminder && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-2 animate-in fade-in slide-in-from-top-1">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                    <CalendarClock className="w-4 h-4 text-amber-700" />
                    Fecha del Recordatorio:
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setReminderDate(getTodayDateString())}
                      className="px-2 py-0.5 text-[11px] bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 rounded font-medium cursor-pointer"
                    >
                      Hoy
                    </button>
                    <button
                      type="button"
                      onClick={() => setReminderDate(getFutureDate(1))}
                      className="px-2 py-0.5 text-[11px] bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 rounded font-medium cursor-pointer"
                    >
                      Mañana
                    </button>
                    <button
                      type="button"
                      onClick={() => setReminderDate(getFutureDate(3))}
                      className="px-2 py-0.5 text-[11px] bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 rounded font-medium cursor-pointer"
                    >
                      +3 días
                    </button>
                    <button
                      type="button"
                      onClick={() => setReminderDate(getFutureDate(7))}
                      className="px-2 py-0.5 text-[11px] bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 rounded font-medium cursor-pointer"
                    >
                      +1 semana
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    required={hasReminder}
                    value={reminderDate}
                    onChange={(e) => setReminderDate(e.target.value)}
                    className="text-xs py-1.5 px-3 bg-white border border-amber-300 rounded-md font-mono text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                  />
                  <span className="text-[11px] text-amber-800">
                    Se generará una alerta el día programado y permanecerá activa hasta ser atendida.
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-1 space-y-2">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                    Fecha y Hora de la Nota
                  </label>
                  <input
                    type="text"
                    value={fechaCaptura}
                    onChange={(e) => setFechaCaptura(e.target.value)}
                    placeholder="YYYY-MM-DD HH:mm"
                    className="w-full text-xs py-1.5 px-2 bg-white border border-slate-300 rounded-md text-slate-800 font-mono focus:ring-2 focus:ring-blue-900 focus:outline-hidden"
                  />
                </div>

                {/* Registro de Quién Capturó */}
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                    Capturado por (Asesor):
                  </label>
                  <div className="relative">
                    <UserIcon className="w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={autorCaptura}
                      onChange={(e) => setAutorCaptura(e.target.value)}
                      placeholder="Tu nombre"
                      className="w-full text-xs py-1.5 pl-7 pr-2 bg-white border border-slate-300 rounded-md text-slate-800 font-semibold focus:ring-2 focus:ring-blue-900 focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                  Espacio para Comentario / Detalle de Gestión
                </label>
                <textarea
                  rows={4}
                  required
                  value={nuevoTexto}
                  onChange={(e) => setNuevoTexto(e.target.value)}
                  placeholder="Escribe aquí el comentario, llamada con el cliente, fecha de promesa de pago, acuerdos..."
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded-md text-slate-800 focus:ring-2 focus:ring-blue-900 focus:outline-hidden resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              {hasReminder ? (
                <span className="text-xs text-amber-800 font-medium flex items-center gap-1">
                  <BellRing className="w-3.5 h-3.5 text-amber-600" />
                  Con recordatorio para: <strong className="font-mono">{reminderDate}</strong>
                </span>
              ) : (
                <span className="text-xs text-slate-400">Sin recordatorio programado</span>
              )}

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-md text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Guardar en Bitácora
              </button>
            </div>
          </form>

          {/* Historical Log */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-slate-500" />
                Histórico de Comentarios ({comments.length})
              </h3>
            </div>

            {comments.length === 0 ? (
              <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-slate-400 text-xs">
                <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30" />
                No hay comentarios registrados para esta póliza aún.
              </div>
            ) : (
              <div className="space-y-3">
                {comments.map((entry) => {
                  const isEditing = editingCommentId === entry.id;
                  const todayStr = getTodayDateString();
                  const hasRem = Boolean(entry.recordatorioFecha);
                  const isAtendido = entry.recordatorioAtendido === true;
                  const isToday = entry.recordatorioFecha === todayStr;
                  const isOverdue = Boolean(
                    entry.recordatorioFecha && entry.recordatorioFecha < todayStr && !isAtendido
                  );

                  return (
                    <div
                      key={entry.id}
                      className={`bg-white border rounded-xl p-3.5 shadow-2xs transition-all ${
                        hasRem && !isAtendido && isToday
                          ? 'border-amber-400 ring-2 ring-amber-200/80 bg-amber-50/10'
                          : hasRem && !isAtendido && isOverdue
                          ? 'border-rose-300 ring-1 ring-rose-200 bg-rose-50/10'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {isEditing ? (
                        <div className="space-y-2.5">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">
                                Fecha:
                              </label>
                              <input
                                type="text"
                                value={editFecha}
                                onChange={(e) => setEditFecha(e.target.value)}
                                className="w-full text-xs py-1 px-2 border border-slate-300 rounded bg-white font-mono text-slate-800"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">
                                Autor:
                              </label>
                              <input
                                type="text"
                                value={editAutor}
                                onChange={(e) => setEditAutor(e.target.value)}
                                className="w-full text-xs py-1 px-2 border border-slate-300 rounded bg-white text-slate-800 font-semibold"
                              />
                            </div>
                          </div>

                          {/* Recordatorio en edición */}
                          <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                              <input
                                type="checkbox"
                                checked={editHasReminder}
                                onChange={(e) => setEditHasReminder(e.target.checked)}
                                className="rounded text-blue-900"
                              />
                              Activar recordatorio con fecha
                            </label>

                            {editHasReminder && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                <div>
                                  <label className="text-[10px] text-slate-500 block mb-0.5">
                                    Fecha de Recordatorio:
                                  </label>
                                  <input
                                    type="date"
                                    value={editReminderDate}
                                    onChange={(e) => setEditReminderDate(e.target.value)}
                                    className="w-full text-xs py-1 px-2 border border-slate-300 rounded bg-white font-mono text-slate-800"
                                  />
                                </div>
                                <div className="flex items-center pt-4">
                                  <label className="flex items-center gap-1.5 text-xs text-slate-700 font-medium cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={editReminderAtendido}
                                      onChange={(e) => setEditReminderAtendido(e.target.checked)}
                                      className="rounded text-emerald-600"
                                    />
                                    Marcar como ya atendido
                                  </label>
                                </div>
                              </div>
                            )}
                          </div>

                          <textarea
                            rows={3}
                            value={editTexto}
                            onChange={(e) => setEditTexto(e.target.value)}
                            className="w-full text-xs p-2 border border-blue-400 rounded-md focus:ring-2 focus:ring-blue-900 focus:outline-hidden"
                          />
                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={handleCancelEdit}
                              className="px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100 rounded cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(entry.id)}
                              className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded shadow-xs cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Guardar Cambios
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100 flex-wrap gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-900 font-mono text-[10.5px] font-semibold border border-blue-100">
                                <Calendar className="w-3 h-3 text-blue-700" />
                                {entry.fecha}
                              </span>

                              {/* Autor badge */}
                              {entry.autor && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10.5px] font-bold border border-slate-200">
                                  <UserIcon className="w-3 h-3 text-slate-500" />
                                  {entry.autor}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleStartEdit(entry)}
                                className="p-1 text-slate-400 hover:text-blue-900 hover:bg-blue-50 rounded transition-colors cursor-pointer"
                                title="Editar comentario"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteComment(entry.id)}
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                                title="Eliminar comentario"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Recordatorio Badge and Quick Action */}
                          {hasRem && (
                            <div className="mb-2 p-2 rounded-lg flex items-center justify-between flex-wrap gap-2 border bg-slate-50/80">
                              {isAtendido ? (
                                <div className="flex items-center gap-1.5 text-xs text-emerald-800 font-semibold">
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                  <span>
                                    Recordatorio atendido{' '}
                                    <span className="text-[11px] font-normal text-slate-500">
                                      ({entry.recordatorioAtendidoFecha || entry.recordatorioFecha}
                                      {entry.recordatorioAtendidoPor ? ` por ${entry.recordatorioAtendidoPor}` : ''})
                                    </span>
                                  </span>
                                </div>
                              ) : isToday ? (
                                <div className="flex items-center gap-1.5 text-xs text-amber-950 font-bold bg-amber-400 px-2.5 py-0.5 rounded-full shadow-2xs animate-pulse">
                                  <BellRing className="w-3.5 h-3.5 text-slate-950" />
                                  <span>¡RECORDATORIO PARA HOY! ({entry.recordatorioFecha})</span>
                                </div>
                              ) : isOverdue ? (
                                <div className="flex items-center gap-1.5 text-xs text-rose-800 font-bold bg-rose-100 px-2.5 py-0.5 rounded-full border border-rose-300">
                                  <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                                  <span>⚠️ RECORDATORIO VENCIDO ({entry.recordatorioFecha})</span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5 text-xs text-indigo-800 font-semibold bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                                  <CalendarClock className="w-3.5 h-3.5 text-indigo-600" />
                                  <span>Recordatorio programado: {entry.recordatorioFecha}</span>
                                </div>
                              )}

                              <button
                                type="button"
                                onClick={() => handleToggleAtendido(entry.id)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold shadow-2xs transition-colors cursor-pointer ${
                                  isAtendido
                                    ? 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                }`}
                                title={isAtendido ? 'Reabrir recordatorio como pendiente' : 'Marcar como atendido'}
                              >
                                {isAtendido ? (
                                  <>Reabrir Recordatorio</>
                                ) : (
                                  <>
                                    <Check className="w-3 h-3" />
                                    Marcar Atendido
                                  </>
                                )}
                              </button>
                            </div>
                          )}

                          <p className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed pl-1">
                            {entry.texto}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-md text-xs font-bold transition-colors cursor-pointer"
          >
            Cerrar Bitácora
          </button>
        </div>
      </div>
    </div>
  );
};
