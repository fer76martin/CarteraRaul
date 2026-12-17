import { Policy, MonthKey, MONTH_LIST } from '../types/policy';

export type AnalyticsDenominatorMode = 'billable' | 'in_force' | 'all';

export interface MonthlyPaymentStat {
  key: MonthKey;
  label: string;
  fullLabel: string;
  monthIndex: number; // 0..11
  paid: number;
  pending: number;
  warned: number;
  noAnswer: number;
  stoppedPaying: number;
  subsequent: number;
  blank: number;
  unpaidTotal: number;
  billableTotal: number;
  denominator: number;
  paidPct: number;
  unpaidPct: number;
  meetsTarget: boolean;
  deltaTargetPct: number;
  // Acumulado del año hasta este mes (YTD)
  ytdPaid: number;
  ytdUnpaid: number;
  ytdDenominator: number;
  ytdPaidPct: number;
  ytdUnpaidPct: number;
  hasActivity: boolean;
}

export interface AnnualPaymentSummary {
  months: MonthlyPaymentStat[];
  evaluatedMonthsCount: number;
  monthsMeetingTarget: number;
  totalPaid: number;
  totalPending: number;
  totalWarned: number;
  totalNoAnswer: number;
  totalStoppedPaying: number;
  totalUnpaid: number;
  totalDenominator: number;
  annualPaidPct: number;
  annualUnpaidPct: number;
  meetsAnnualTarget: boolean;
  deltaAnnualTargetPct: number;
  bestMonth: MonthlyPaymentStat | null;
  lowestMonth: MonthlyPaymentStat | null;
}

export interface DimensionBreakdown {
  label: string;
  paid: number;
  unpaid: number;
  denominator: number;
  paidPct: number;
  unpaidPct: number;
}

const FULL_SPANISH_MONTHS: Record<MonthKey, string> = {
  ene: 'Enero',
  feb: 'Febrero',
  mar: 'Marzo',
  abr: 'Abril',
  may: 'Mayo',
  jun: 'Junio',
  jul: 'Julio',
  ago: 'Agosto',
  sep: 'Septiembre',
  oct: 'Octubre',
  nov: 'Noviembre',
  dic: 'Diciembre',
};

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function classifyMonthCell(rawStatus?: string):
  | 'paid'
  | 'pending'
  | 'warned'
  | 'noAnswer'
  | 'stoppedPaying'
  | 'subsequent'
  | 'blank' {
  const s = (rawStatus || '').trim();
  switch (s) {
    case 'Pagado':
      return 'paid';
    case 'Pendiente':
      return 'pending';
    case 'Avisado':
      return 'warned';
    case 'No contesta':
      return 'noAnswer';
    case 'No seguirá pagando':
      return 'stoppedPaying';
    case 'Subsecuente':
      return 'subsequent';
    default:
      return 'blank';
  }
}

export function computeAnnualPaymentAnalytics(
  policies: Policy[],
  options: {
    minTargetPct: number;
    denominatorMode: AnalyticsDenominatorMode;
    maxMonthIndex?: number; // 0..11, defaults to 11 (Dic)
  }
): AnnualPaymentSummary {
  const { minTargetPct, denominatorMode, maxMonthIndex = 11 } = options;

  const inForceCount = policies.filter((p) => p.estatus === 'En Vigor').length;
  const totalPoliciesCount = policies.length;

  let ytdPaid = 0;
  let ytdUnpaid = 0;
  let ytdDenominator = 0;

  let totalPending = 0;
  let totalWarned = 0;
  let totalNoAnswer = 0;
  let totalStoppedPaying = 0;

  const months: MonthlyPaymentStat[] = MONTH_LIST.map((m, idx) => {
    let paid = 0;
    let pending = 0;
    let warned = 0;
    let noAnswer = 0;
    let stoppedPaying = 0;
    let subsequent = 0;
    let blank = 0;

    policies.forEach((p) => {
      const cat = classifyMonthCell(p[m.key] as string);
      if (cat === 'paid') paid++;
      else if (cat === 'pending') pending++;
      else if (cat === 'warned') warned++;
      else if (cat === 'noAnswer') noAnswer++;
      else if (cat === 'stoppedPaying') stoppedPaying++;
      else if (cat === 'subsequent') subsequent++;
      else blank++;
    });

    const unpaidTotal = pending + warned + noAnswer + stoppedPaying;
    const billableTotal = paid + unpaidTotal;

    let denominator = billableTotal;
    if (denominatorMode === 'in_force') {
      denominator = inForceCount;
    } else if (denominatorMode === 'all') {
      denominator = totalPoliciesCount;
    }

    const hasActivity = billableTotal > 0;
    const paidPct = denominator > 0 ? roundOneDecimal((paid / denominator) * 100) : 0;
    const unpaidPct = denominator > 0 ? roundOneDecimal((unpaidTotal / denominator) * 100) : 0;
    const meetsTarget = hasActivity && denominator > 0 && paidPct >= minTargetPct;
    const deltaTargetPct = hasActivity && denominator > 0 ? roundOneDecimal(paidPct - minTargetPct) : 0;

    if (idx <= maxMonthIndex && hasActivity) {
      ytdPaid += paid;
      ytdUnpaid += unpaidTotal;
      ytdDenominator += denominator;
      totalPending += pending;
      totalWarned += warned;
      totalNoAnswer += noAnswer;
      totalStoppedPaying += stoppedPaying;
    }

    const ytdPaidPct =
      ytdDenominator > 0 ? roundOneDecimal((ytdPaid / ytdDenominator) * 100) : 0;
    const ytdUnpaidPct =
      ytdDenominator > 0 ? roundOneDecimal((ytdUnpaid / ytdDenominator) * 100) : 0;

    return {
      key: m.key,
      label: m.label,
      fullLabel: FULL_SPANISH_MONTHS[m.key],
      monthIndex: idx,
      paid,
      pending,
      warned,
      noAnswer,
      stoppedPaying,
      subsequent,
      blank,
      unpaidTotal,
      billableTotal,
      denominator,
      paidPct,
      unpaidPct,
      meetsTarget,
      deltaTargetPct,
      ytdPaid,
      ytdUnpaid,
      ytdDenominator,
      ytdPaidPct,
      ytdUnpaidPct,
      hasActivity,
    };
  });

  const activeMonths = months.filter((m) => m.monthIndex <= maxMonthIndex && m.hasActivity);
  const evaluatedMonthsCount = activeMonths.length;
  const monthsMeetingTarget = activeMonths.filter((m) => m.meetsTarget).length;

  const annualPaidPct =
    ytdDenominator > 0 ? roundOneDecimal((ytdPaid / ytdDenominator) * 100) : 0;
  const annualUnpaidPct =
    ytdDenominator > 0 ? roundOneDecimal((ytdUnpaid / ytdDenominator) * 100) : 0;

  let bestMonth: MonthlyPaymentStat | null = null;
  let lowestMonth: MonthlyPaymentStat | null = null;

  activeMonths.forEach((m) => {
    if (!bestMonth || m.paidPct > bestMonth.paidPct) {
      bestMonth = m;
    }
    if (!lowestMonth || m.paidPct < lowestMonth.paidPct) {
      lowestMonth = m;
    }
  });

  return {
    months,
    evaluatedMonthsCount,
    monthsMeetingTarget,
    totalPaid: ytdPaid,
    totalPending,
    totalWarned,
    totalNoAnswer,
    totalStoppedPaying,
    totalUnpaid: ytdUnpaid,
    totalDenominator: ytdDenominator,
    annualPaidPct,
    annualUnpaidPct,
    meetsAnnualTarget: ytdDenominator > 0 && annualPaidPct >= minTargetPct,
    deltaAnnualTargetPct:
      ytdDenominator > 0 ? roundOneDecimal(annualPaidPct - minTargetPct) : 0,
    bestMonth,
    lowestMonth,
  };
}

export function computeBreakdownByField(
  policies: Policy[],
  field: 'forma' | 'clave',
  maxMonthIndex: number,
  denominatorMode: AnalyticsDenominatorMode
): DimensionBreakdown[] {
  const groups = new Map<string, Policy[]>();

  policies.forEach((p) => {
    const rawKey = (p[field] || '').trim() || 'Sin especificar';
    const arr = groups.get(rawKey) || [];
    arr.push(p);
    groups.set(rawKey, arr);
  });

  const results: DimensionBreakdown[] = [];

  groups.forEach((groupPolicies, label) => {
    let paid = 0;
    let unpaid = 0;
    let denominator = 0;

    const inForce = groupPolicies.filter((p) => p.estatus === 'En Vigor').length;

    MONTH_LIST.forEach((m, idx) => {
      if (idx > maxMonthIndex) return;
      let mPaid = 0;
      let mUnpaid = 0;

      groupPolicies.forEach((p) => {
        const cat = classifyMonthCell(p[m.key] as string);
        if (cat === 'paid') mPaid++;
        else if (
          cat === 'pending' ||
          cat === 'warned' ||
          cat === 'noAnswer' ||
          cat === 'stoppedPaying'
        ) {
          mUnpaid++;
        }
      });

      const mBillable = mPaid + mUnpaid;
      if (mBillable === 0) return;

      paid += mPaid;
      unpaid += mUnpaid;
      if (denominatorMode === 'in_force') denominator += inForce;
      else if (denominatorMode === 'all') denominator += groupPolicies.length;
      else denominator += mBillable;
    });

    if (denominator > 0 || paid > 0 || unpaid > 0) {
      results.push({
        label,
        paid,
        unpaid,
        denominator,
        paidPct: denominator > 0 ? roundOneDecimal((paid / denominator) * 100) : 0,
        unpaidPct: denominator > 0 ? roundOneDecimal((unpaid / denominator) * 100) : 0,
      });
    }
  });

  return results.sort((a, b) => b.paid + b.unpaid - (a.paid + a.unpaid));
}

export function filterPoliciesByMonthCategory(
  policies: Policy[],
  monthKey: MonthKey,
  category: 'paid' | 'unpaid'
): Policy[] {
  return policies.filter((p) => {
    const cat = classifyMonthCell(p[monthKey] as string);
    if (category === 'paid') return cat === 'paid';
    return (
      cat === 'pending' ||
      cat === 'warned' ||
      cat === 'noAnswer' ||
      cat === 'stoppedPaying'
    );
  });
}
