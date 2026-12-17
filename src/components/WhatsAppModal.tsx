import React, { useState, useEffect } from 'react';
import {
  X,
  MessageCircle,
  Copy,
  Check,
  ExternalLink,
  RotateCcw,
  Globe,
  Sun,
  Sunset,
  Info,
  ClipboardCheck,
  CalendarClock,
  RefreshCw,
} from 'lucide-react';
import { Policy } from '../types/policy';
import {
  SPANISH_MONTHS_UPPER,
  WhatsAppMessageType,
  WhatsAppMessageParams,
  OverduePaymentParams,
  buildRenewalWhatsAppMessage,
  buildOverduePaymentWhatsAppMessage,
  computePolicyRenewalParams,
  computeOverduePaymentParams,
  formatClientTitleCase,
  formatWhatsAppPhoneDigits,
  getTimeBasedGreeting,
  getWhatsAppDesktopUri,
  getWhatsAppWebUrl,
  getWhatsAppApiUrl,
} from '../utils/whatsappHelper';

const SENDER_STORAGE_KEY = 'mmc_wa_sender_name';

interface WhatsAppModalProps {
  isOpen: boolean;
  policy: Policy | null;
  activeRenewalMonth?: string;
  onClose: () => void;
  onLogWhatsAppSent?: (policy: Policy, messageSummary: string) => void;
}

export const WhatsAppModal: React.FC<WhatsAppModalProps> = ({
  isOpen,
  policy,
  activeRenewalMonth,
  onClose,
  onLogWhatsAppSent,
}) => {
  const [messageType, setMessageType] = useState<WhatsAppMessageType>('renewal');
  const [params, setParams] = useState<WhatsAppMessageParams | null>(null);
  const [overdueParams, setOverdueParams] = useState<OverduePaymentParams | null>(null);
  const [messageText, setMessageText] = useState('');
  const [isCustomEdited, setIsCustomEdited] = useState(false);
  const [copied, setCopied] = useState(false);
  const [autoLogBitacora, setAutoLogBitacora] = useState(false);
  const [launchFeedback, setLaunchFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !policy) return;

    const now = new Date();
    const computedRenewal = computePolicyRenewalParams(policy, activeRenewalMonth, now);
    try {
      const savedSender = localStorage.getItem(SENDER_STORAGE_KEY);
      if (savedSender && savedSender.trim()) {
        computedRenewal.senderName = savedSender.trim();
      }
    } catch {
      // ignore storage errors
    }

    const computedOverdue = computeOverduePaymentParams(policy, now);

    setMessageType('renewal');
    setParams(computedRenewal);
    setOverdueParams(computedOverdue);
    setMessageText(buildRenewalWhatsAppMessage(computedRenewal));
    setIsCustomEdited(false);
    setCopied(false);
    setLaunchFeedback(null);
  }, [isOpen, policy, activeRenewalMonth]);

  if (!isOpen || !policy || !params || !overdueParams) return null;

  const phoneDigits = formatWhatsAppPhoneDigits(policy.prefijoTelefono, policy.telefono);
  const desktopUri = getWhatsAppDesktopUri(phoneDigits, messageText);
  const webUrl = getWhatsAppWebUrl(phoneDigits, messageText);
  const apiUrl = getWhatsAppApiUrl(phoneDigits, messageText);

  const handleSelectMessageType = (nextType: WhatsAppMessageType) => {
    setMessageType(nextType);
    setIsCustomEdited(false);
    setLaunchFeedback(null);
    if (nextType === 'renewal') {
      setMessageText(buildRenewalWhatsAppMessage(params));
    } else {
      setMessageText(buildOverduePaymentWhatsAppMessage(overdueParams));
    }
  };

  const updateParam = <K extends keyof WhatsAppMessageParams>(
    key: K,
    value: WhatsAppMessageParams[K]
  ) => {
    const nextParams = { ...params, [key]: value };
    setParams(nextParams);

    if (key === 'senderName') {
      try {
        localStorage.setItem(SENDER_STORAGE_KEY, String(value));
      } catch {
        // ignore storage errors
      }
    }

    if (!isCustomEdited && messageType === 'renewal') {
      setMessageText(buildRenewalWhatsAppMessage(nextParams));
    }
  };

  const updateOverdueParam = <K extends keyof OverduePaymentParams>(
    key: K,
    value: OverduePaymentParams[K]
  ) => {
    const nextOverdue = { ...overdueParams, [key]: value };
    setOverdueParams(nextOverdue);

    if (!isCustomEdited && messageType === 'overdue_payment') {
      setMessageText(buildOverduePaymentWhatsAppMessage(nextOverdue));
    }
  };

  const handleRegenerateTemplate = () => {
    if (messageType === 'renewal') {
      setMessageText(buildRenewalWhatsAppMessage(params));
    } else {
      setMessageText(buildOverduePaymentWhatsAppMessage(overdueParams));
    }
    setIsCustomEdited(false);
  };

  const copyMessageToClipboard = async (): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
      return true;
    } catch {
      return false;
    }
  };

  const handleLaunchSideEffects = async (channelLabel: string) => {
    await copyMessageToClipboard();
    setLaunchFeedback(
      `Abriendo ${channelLabel}... El mensaje también se copió al portapapeles como respaldo.`
    );
    if (autoLogBitacora && onLogWhatsAppSent) {
      const summary =
        messageType === 'renewal'
          ? `Se envió aviso de renovación (${params.renewalMonth}) por WhatsApp (${channelLabel}).`
          : `Se envió recordatorio de pago pendiente del ${overdueParams.dueDate} por WhatsApp (${channelLabel}).`;
      onLogWhatsAppSent(policy, summary);
    }
  };

  const isMorning = params.greeting.toLowerCase().includes('días');
  const fullTitleName = formatClientTitleCase(policy.contratante || policy.asegurado);
  const firstNameOnly = fullTitleName.split(' ')[0] || fullTitleName;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-modal-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5 text-emerald-100" />
            </div>
            <div className="min-w-0">
              <h3 id="wa-modal-title" className="text-base font-bold tracking-tight truncate">
                Enviar Recordatorio por WhatsApp
              </h3>
              <p className="text-xs text-emerald-100 truncate">
                {policy.contratante} &bull; Póliza{' '}
                <span className="font-mono font-bold text-white">{policy.poliza}</span> &bull;{' '}
                <span className="font-mono font-semibold text-white">
                  {policy.prefijoTelefono || '+52'} {policy.telefono}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-emerald-100 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
            title="Cerrar ventana"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Selector de Plantilla de Mensaje */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleSelectMessageType('renewal')}
              className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                messageType === 'renewal'
                  ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-200 text-emerald-950 shadow-2xs'
                  : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  messageType === 'renewal'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                <RefreshCw className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold leading-tight">Aviso de Renovación</p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  Vigencia, forma y día de cobro
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectMessageType('overdue_payment')}
              className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                messageType === 'overdue_payment'
                  ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-200 text-amber-950 shadow-2xs'
                  : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  messageType === 'overdue_payment'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                <CalendarClock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold leading-tight">
                  Recordatorio de Pago (Atraso)
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  Mensualidades pendientes de aplicación
                </p>
              </div>
            </button>
          </div>

          {/* Quick editable fields */}
          {messageType === 'renewal' ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Datos de Renovación (Revisión Rápida)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateParam('greeting', 'Buenos días')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                      isMorning
                        ? 'bg-amber-100 border-amber-400 text-amber-900'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    Buenos días
                  </button>
                  <button
                    type="button"
                    onClick={() => updateParam('greeting', 'Buenas tardes')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                      !isMorning
                        ? 'bg-indigo-100 border-indigo-400 text-indigo-900'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Sunset className="w-3.5 h-3.5" />
                    Buenas tardes
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Quien escribe
                  </label>
                  <input
                    type="text"
                    value={params.senderName}
                    onChange={(e) => updateParam('senderName', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Mes de Renovación
                  </label>
                  <select
                    value={params.renewalMonth}
                    onChange={(e) => updateParam('renewalMonth', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 font-semibold focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 cursor-pointer"
                  >
                    {SPANISH_MONTHS_UPPER.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Producto / Plan
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={params.policyType}
                      onChange={(e) => updateParam('policyType', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 font-semibold focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                    />
                    {params.policyType !== 'GMM' && (
                      <button
                        type="button"
                        onClick={() => updateParam('policyType', 'GMM')}
                        className="px-2 py-1.5 text-[10px] font-bold bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-md shrink-0 cursor-pointer"
                        title="Usar GMM"
                      >
                        GMM
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Vigencia Del
                  </label>
                  <input
                    type="text"
                    value={params.vigenciaStart}
                    onChange={(e) => updateParam('vigenciaStart', e.target.value)}
                    placeholder="DD/MM/AAAA"
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-800 focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Vigencia Al
                  </label>
                  <input
                    type="text"
                    value={params.vigenciaEnd}
                    onChange={(e) => updateParam('vigenciaEnd', e.target.value)}
                    placeholder="DD/MM/AAAA"
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-800 focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Forma de Pago
                  </label>
                  <input
                    type="text"
                    value={params.paymentForm}
                    onChange={(e) => updateParam('paymentForm', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 font-semibold uppercase focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Día de Cobro
                  </label>
                  <input
                    type="text"
                    value={params.chargeDay}
                    onChange={(e) => updateParam('chargeDay', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-800 font-bold text-center focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                  Datos de Recordatorio de Pago (Atraso)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateOverdueParam('clientName', firstNameOnly)}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                      overdueParams.clientName === firstNameOnly
                        ? 'bg-amber-200 border-amber-400 text-amber-950'
                        : 'bg-white border-amber-200 text-slate-600 hover:bg-amber-100/60'
                    }`}
                  >
                    Solo primer nombre
                  </button>
                  <button
                    type="button"
                    onClick={() => updateOverdueParam('clientName', fullTitleName)}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                      overdueParams.clientName === fullTitleName
                        ? 'bg-amber-200 border-amber-400 text-amber-950'
                        : 'bg-white border-amber-200 text-slate-600 hover:bg-amber-100/60'
                    }`}
                  >
                    Nombre completo
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Nombre del Cliente
                  </label>
                  <input
                    type="text"
                    value={overdueParams.clientName}
                    onChange={(e) => updateOverdueParam('clientName', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-amber-300 rounded-lg text-slate-800 font-semibold focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Tipo de Póliza / Producto
                  </label>
                  <input
                    type="text"
                    value={overdueParams.policyType}
                    onChange={(e) => updateOverdueParam('policyType', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-amber-300 rounded-lg text-slate-800 font-semibold focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Concepto de Pago
                  </label>
                  <select
                    value={overdueParams.paymentConcept}
                    onChange={(e) => updateOverdueParam('paymentConcept', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-amber-300 rounded-lg text-slate-800 font-semibold focus:ring-2 focus:ring-amber-500 focus:border-amber-500 cursor-pointer"
                  >
                    <option value="mensualidad">mensualidad</option>
                    <option value="pago">pago</option>
                    <option value="pago trimestral">pago trimestral</option>
                    <option value="pago semestral">pago semestral</option>
                    <option value="anualidad">anualidad</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Fecha del Cobro Pendiente
                  </label>
                  <input
                    type="text"
                    value={overdueParams.dueDate}
                    onChange={(e) => updateOverdueParam('dueDate', e.target.value)}
                    placeholder="ej. 15 de noviembre"
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-amber-300 rounded-lg text-slate-800 font-semibold focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Editable Message Preview */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="wa-message-textarea"
                className="text-xs font-bold text-slate-700 flex items-center gap-1.5"
              >
                Mensaje Listo para Enviar
                {messageType === 'renewal' && (
                  <span className="text-[11px] font-normal text-slate-500">
                    (Saludo automático: {getTimeBasedGreeting()})
                  </span>
                )}
              </label>

              {isCustomEdited && (
                <button
                  type="button"
                  onClick={handleRegenerateTemplate}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-800 hover:text-blue-950 bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded border border-blue-200 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Restablecer plantilla
                </button>
              )}
            </div>

            <textarea
              id="wa-message-textarea"
              rows={12}
              value={messageText}
              onChange={(e) => {
                setMessageText(e.target.value);
                setIsCustomEdited(true);
              }}
              className="w-full p-3.5 text-xs sm:text-[13px] leading-relaxed bg-emerald-50/35 border border-emerald-200 rounded-xl text-slate-800 focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 font-sans resize-y"
            />
          </div>

          {/* Optional Bitacora auto-log */}
          {onLogWhatsAppSent && (
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
              <input
                type="checkbox"
                checked={autoLogBitacora}
                onChange={(e) => setAutoLogBitacora(e.target.checked)}
                className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 cursor-pointer"
              />
              <span>
                Registrar automáticamente en la <strong>Bitácora</strong> que se envió este recordatorio
              </span>
            </label>
          )}

          {/* Feedback banner when launched */}
          {launchFeedback && (
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-300 rounded-lg px-3 py-2">
              <ClipboardCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{launchFeedback}</span>
            </div>
          )}

          {/* Windows WhatsApp App Launch Info */}
          <div className="flex items-start gap-2 text-[11px] text-slate-600 bg-blue-50/70 border border-blue-200/80 rounded-lg px-3 py-2">
            <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <p className="leading-snug">
              Usa <strong>Abrir en App WhatsApp</strong> (conexión directa{' '}
              <code className="font-mono text-[10.5px] bg-white px-1 rounded border border-blue-200">
                whatsapp://
              </code>{' '}
              sin página intermedia). Si la aplicación de Windows ya estaba abierta y no cambia al
              chat del cliente, usa <strong>WhatsApp Web</strong> o pega el mensaje que se copió
              automáticamente.
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyMessageToClipboard}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-2xs transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">¡Mensaje Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  <span>Copiar Mensaje</span>
                </>
              )}
            </button>

            <a
              href={apiUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleLaunchSideEffects('api.whatsapp.com')}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
              title="Enlace directo api.whatsapp.com"
            >
              <ExternalLink className="w-3 h-3" />
              <span>api.whatsapp</span>
            </a>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer"
            >
              Cancelar
            </button>

            <a
              href={webUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleLaunchSideEffects('WhatsApp Web')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-teal-700 hover:bg-teal-800 text-white shadow-xs transition-colors"
              title="Abre el chat directamente en el navegador sin conflictos con la app de escritorio"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>WhatsApp Web</span>
            </a>

            <a
              href={desktopUri}
              target="_top"
              onClick={() => handleLaunchSideEffects('App WhatsApp')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors"
              title="Abre el chat directo con protocolo whatsapp://"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Abrir en App WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
