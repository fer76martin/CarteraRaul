import { Policy } from '../types/policy';

export const SPANISH_MONTHS_UPPER = [
  'ENERO',
  'FEBRERO',
  'MARZO',
  'ABRIL',
  'MAYO',
  'JUNIO',
  'JULIO',
  'AGOSTO',
  'SEPTIEMBRE',
  'OCTUBRE',
  'NOVIEMBRE',
  'DICIEMBRE',
];

export type WhatsAppMessageType = 'renewal' | 'overdue_payment';

export interface WhatsAppMessageParams {
  greeting: string;
  senderName: string;
  teamLeader: string;
  renewalMonth: string;
  policyType: string;
  vigenciaStart: string;
  vigenciaEnd: string;
  paymentForm: string;
  chargeDay: string;
}

export interface OverduePaymentParams {
  clientName: string;
  policyType: string;
  paymentConcept: string;
  dueDate: string;
}

/**
 * Normaliza el prefijo de país y el número de teléfono a solo dígitos para WhatsApp (sin "+").
 */
export function formatWhatsAppPhoneDigits(prefix?: string, phone?: string): string {
  const prefixDigits = (prefix || '+52').replace(/\D/g, '') || '52';
  const phoneDigits = (phone || '').replace(/\D/g, '');

  if (!phoneDigits) return '';

  // Evitar duplicar el código de país si el teléfono ya fue capturado con el prefijo completo
  if (
    phoneDigits.startsWith(prefixDigits) &&
    phoneDigits.length >= prefixDigits.length + 10
  ) {
    return phoneDigits;
  }

  return `${prefixDigits}${phoneDigits}`;
}

/**
 * Saludo dinámico según la hora local del dispositivo:
 * Mañana (< 12:00): "Buenos días"
 * Tarde (>= 12:00): "Buenas tardes"
 */
export function getTimeBasedGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  return hour < 12 ? 'Buenos días' : 'Buenas tardes';
}

function parseFlexibleDate(rawDate?: string): { year: number; monthIdx: number; day: number } | null {
  if (!rawDate) return null;
  const trimmed = rawDate.trim();
  const sep = trimmed.includes('-') ? '-' : trimmed.includes('/') ? '/' : null;
  if (!sep) return null;

  const parts = trimmed.split(sep).map((p) => parseInt(p, 10));
  if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return null;

  // YYYY-MM-DD
  if (String(trimmed.split(sep)[0]).length === 4) {
    const [y, m, d] = parts;
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return { year: y, monthIdx: m - 1, day: d };
    }
  }

  // DD/MM/YYYY
  if (String(trimmed.split(sep)[2]).length === 4) {
    const [d, m, y] = parts;
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return { year: y, monthIdx: m - 1, day: d };
    }
  }

  return null;
}

function addMonthsClamped(year: number, monthIdx: number, day: number, monthsToAdd: number): Date {
  const targetTotalMonths = year * 12 + monthIdx + monthsToAdd;
  const targetYear = Math.floor(targetTotalMonths / 12);
  const targetMonth = ((targetTotalMonths % 12) + 12) % 12;
  const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  return new Date(targetYear, targetMonth, Math.min(day, lastDayOfTargetMonth));
}

function formatDDMMYYYY(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function getPeriodMonths(forma?: string): number {
  const f = (forma || '').toLowerCase().trim();
  if (f.includes('mensual')) return 1;
  if (f.includes('trimestral')) return 3;
  if (f.includes('semestral')) return 6;
  return 12; // Anual por defecto
}

export function detectPolicyTypeLabel(policy: Policy): string {
  const plan = (policy.plan || '').trim();
  if (plan) {
    return plan.toUpperCase();
  }

  const polNum = (policy.poliza || '').toUpperCase().trim();
  if (polNum.startsWith('GM')) {
    return 'GMM';
  }

  return 'VIDA';
}

/**
 * Calcula los datos sugeridos para el mensaje de renovación de la póliza.
 */
export function computePolicyRenewalParams(
  policy: Policy,
  activeRenewalMonth?: string,
  now: Date = new Date()
): WhatsAppMessageParams {
  const parsedOrig = parseFlexibleDate(policy.fecha) || {
    year: now.getFullYear(),
    monthIdx: now.getMonth(),
    day: now.getDate(),
  };

  const periodMonths = getPeriodMonths(policy.forma);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  let cycleIndex = 0;
  let startDate = addMonthsClamped(parsedOrig.year, parsedOrig.monthIdx, parsedOrig.day, 0);
  let nextStartDate = addMonthsClamped(
    parsedOrig.year,
    parsedOrig.monthIdx,
    parsedOrig.day,
    periodMonths
  );
  let endDate = new Date(nextStartDate.getFullYear(), nextStartDate.getMonth(), nextStartDate.getDate() - 1);

  // Avanzar al periodo vigente o próximo respecto a hoy
  while (endDate < todayStart && cycleIndex < 300) {
    cycleIndex += 1;
    startDate = addMonthsClamped(
      parsedOrig.year,
      parsedOrig.monthIdx,
      parsedOrig.day,
      cycleIndex * periodMonths
    );
    nextStartDate = addMonthsClamped(
      parsedOrig.year,
      parsedOrig.monthIdx,
      parsedOrig.day,
      (cycleIndex + 1) * periodMonths
    );
    endDate = new Date(
      nextStartDate.getFullYear(),
      nextStartDate.getMonth(),
      nextStartDate.getDate() - 1
    );
  }

  // Determinar el mes de renovación a mostrar en el mensaje
  let renewalMonth = SPANISH_MONTHS_UPPER[endDate.getMonth()];
  if (activeRenewalMonth) {
    const idx = parseInt(activeRenewalMonth, 10) - 1;
    if (idx >= 0 && idx < 12) {
      renewalMonth = SPANISH_MONTHS_UPPER[idx];
    }
  }

  const chargeDay = (policy.fechaCobro || '').trim() || String(parsedOrig.day);
  const paymentForm = (policy.forma || 'ANUAL').toUpperCase().trim();

  return {
    greeting: getTimeBasedGreeting(now),
    senderName: 'Sandy',
    teamLeader: 'Ing Raul Ramirez',
    renewalMonth,
    policyType: detectPolicyTypeLabel(policy),
    vigenciaStart: formatDDMMYYYY(startDate),
    vigenciaEnd: formatDDMMYYYY(endDate),
    paymentForm,
    chargeDay,
  };
}

/**
 * Construye el mensaje exacto de renovación para WhatsApp.
 */
export function buildRenewalWhatsAppMessage(params: WhatsAppMessageParams): string {
  const greeting = params.greeting.trim() || getTimeBasedGreeting();
  const sender = params.senderName.trim() || 'Sandy';
  const team = params.teamLeader.trim() || 'Ing Raul Ramirez';
  const month = params.renewalMonth.trim().toUpperCase() || 'ESTE MES';
  const policyType = params.policyType.trim() || 'GMM';
  const vigencia = `${params.vigenciaStart.trim()} al ${params.vigenciaEnd.trim()}`;
  const paymentForm = params.paymentForm.trim().toUpperCase() || 'ANUAL';
  const chargeDay = params.chargeDay.trim() || '--';

  return `${greeting},
Le escribe ${sender} del equipo del ${team}.
¡Muchas gracias por su confianza y preferencia!

Con el gusto de saludarle le comparto que en este mes de *${month}* comienza la RENOVACION de su póliza de ${policyType} de Seguros Monterrey New York Life.

*Con vigencia: ${vigencia}*
*Forma de pago: ${paymentForm}*
*Dia de cobro: ${chargeDay}*


Sin mas por el momento, agradeciendo su amable atención y confirmación de recibido, me despido quedando a sus ordenes para cualquier comentario.

Saludos,`;
}

export const SPANISH_MONTHS_LOWER = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

/**
 * Convierte un nombre completo en MAYÚSCULAS a formato Nombre Propio legible.
 */
export function formatClientTitleCase(rawName?: string): string {
  const cleaned = (rawName || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'Cliente';

  const minorWords = new Set(['de', 'del', 'la', 'las', 'los', 'y']);
  return cleaned
    .toLowerCase()
    .split(' ')
    .map((word, index) => {
      if (index > 0 && minorWords.has(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

/**
 * Calcula la fecha pasada más reciente de cobro mensual para recordatorios de pago con atraso.
 */
export function computeLastDueDateLabel(policy: Policy, now: Date = new Date()): string {
  const parsedOrig = parseFlexibleDate(policy.fecha);
  const parsedChargeDay = parseInt((policy.fechaCobro || '').trim(), 10);
  const chargeDay =
    !Number.isNaN(parsedChargeDay) && parsedChargeDay >= 1 && parsedChargeDay <= 31
      ? parsedChargeDay
      : parsedOrig?.day || now.getDate();

  const currentDay = now.getDate();
  let targetYear = now.getFullYear();
  let targetMonth = now.getMonth();

  // Si el día de cobro es hoy o posterior en el mes actual, el cobro atrasado corresponde al mes anterior
  if (chargeDay >= currentDay) {
    targetMonth -= 1;
    if (targetMonth < 0) {
      targetMonth = 11;
      targetYear -= 1;
    }
  }

  const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const clampedDay = Math.min(chargeDay, lastDayOfTargetMonth);

  return `${clampedDay} de ${SPANISH_MONTHS_LOWER[targetMonth]}`;
}

export function detectPaymentConcept(forma?: string): string {
  const f = (forma || '').toLowerCase().trim();
  if (f.includes('mensual') || !f) return 'mensualidad';
  if (f.includes('trimestral')) return 'pago trimestral';
  if (f.includes('semestral')) return 'pago semestral';
  if (f.includes('anual')) return 'anualidad';
  return 'mensualidad';
}

/**
 * Calcula los datos iniciales sugeridos para el recordatorio de pago con días de atraso.
 */
export function computeOverduePaymentParams(
  policy: Policy,
  now: Date = new Date()
): OverduePaymentParams {
  const rawClient = (policy.contratante || policy.asegurado || '').trim();
  const rawPlan = (policy.plan || '').trim();
  const policyType = rawPlan
    ? formatClientTitleCase(rawPlan)
    : detectPolicyTypeLabel(policy);

  return {
    clientName: formatClientTitleCase(rawClient),
    policyType,
    paymentConcept: detectPaymentConcept(policy.forma),
    dueDate: computeLastDueDateLabel(policy, now),
  };
}

/**
 * Construye el mensaje de recordatorio de pago pendiente / con días de atraso.
 */
export function buildOverduePaymentWhatsAppMessage(params: OverduePaymentParams): string {
  const clientName = params.clientName.trim() || 'Cliente';
  const policyType = params.policyType.trim() || 'tu póliza';
  const paymentConcept = params.paymentConcept.trim() || 'mensualidad';
  const dueDate = params.dueDate.trim() || 'pasado mes';

  return `Hola, *${clientName}*, ¿qué tal tu semana?
Te escribimos de *Servicio al Cliente de Martín Madera Consultores*.

Solo pasamos a dejarte un recordatorio rápido sobre tu ${paymentConcept} de *${policyType}* del pasado *${dueDate}*, ya que aún nos figura pendiente de aplicación.

Avísanos si necesitas que te reenviemos tu recibo o si hubo algún inconveniente con el cobro para apoyarte enseguida y mantener todo en orden. ¡Saludos!

_Si ya realizaste tu pago, por favor haz caso omiso a este mensaje._`;
}

/**
 * URI directa para WhatsApp Desktop (evita el redireccionamiento roto de wa.me cuando la app ya está abierta).
 */
export function getWhatsAppDesktopUri(phoneDigits: string, message: string): string {
  return `whatsapp://send?phone=${phoneDigits}&text=${encodeURIComponent(message)}`;
}

/**
 * URL directa a WhatsApp Web (siempre abre el chat en el navegador aunque WhatsApp Desktop esté abierto).
 */
export function getWhatsAppWebUrl(phoneDigits: string, message: string): string {
  return `https://web.whatsapp.com/send?phone=${phoneDigits}&text=${encodeURIComponent(message)}`;
}

/**
 * URL alternativa directa de api.whatsapp.com (sin landing page intermedia de wa.me).
 */
export function getWhatsAppApiUrl(phoneDigits: string, message: string): string {
  return `https://api.whatsapp.com/send?phone=${phoneDigits}&text=${encodeURIComponent(message)}`;
}
