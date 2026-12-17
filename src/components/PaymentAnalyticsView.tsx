import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
  BarChart3,
  TrendingUp,
  MessageCircle,
  MessageSquare,
  ChevronRight,
  Target,
  FileSpreadsheet,
} from 'lucide-react';
import { Policy, MonthKey } from '../types/policy';
import {
  AnalyticsDenominatorMode,
  MonthlyPaymentStat,
  computeAnnualPaymentAnalytics,
  computeBreakdownByField,
  filterPoliciesByMonthCategory,
} from '../utils/paymentAnalytics';

const TARGET_STORAGE_KEY = 'mmc_min_payment_target_pct';

interface PaymentAnalyticsViewProps {
  policies: Policy[];
  currentMonthKey: MonthKey;
  availableClaves: string[];
  onBackToCartera: () => void;
  onOpenBitacora: (policy: Policy) => void;
  onOpenWhatsApp: (policy: Policy) => void;
  onInspectMonthInCartera?: (monthKey: MonthKey) => void;
}

export const PaymentAnalyticsView: React.FC<PaymentAnalyticsViewProps> = ({
  policies,
  currentMonthKey,
  availableClaves,
  onBackToCartera,
  onOpenBitacora,
  onOpenWhatsApp,
}) => {
  // Parámetro mínimo mensual (%) persistido en el navegador
  const [minTargetPct, setMinTargetPct] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(TARGET_STORAGE_KEY);
      const parsed = saved ? Number(saved) : 85;
      return !Number.isNaN(parsed) && parsed >= 10 && parsed <= 100 ? parsed : 85;
    } catch {
      return 85;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(TARGET_STORAGE_KEY, String(minTargetPct));
    } catch {
      // ignore storage errors
    }
  }, [minTargetPct]);

  // Filtros analíticos independientes de la pantalla de edición
  const [selectedClave, setSelectedClave] = useState<string>('');
  const [selectedForma, setSelectedForma] = useState<string>('');
  const [onlyInForce, setOnlyInForce] = useState<boolean>(false);
  const [denominatorMode, setDenominatorMode] =
    useState<AnalyticsDenominatorMode>('billable');
  const [horizonMode, setHorizonMode] = useState<'up_to_current' | 'full_year'>(
    'full_year'
  );

  // Controles de visualización
  const [scopeTab, setScopeTab] = useState<'both' | 'monthly' | 'annual'>('both');
  const [chartMetricMode, setChartMetricMode] = useState<'percent' | 'count'>(
    'percent'
  );
  const [hoveredMonthKey, setHoveredMonthKey] = useState<MonthKey | null>(null);
  const [hoveredYtdKey, setHoveredYtdKey] = useState<MonthKey | null>(null);
  const [selectedMonthKey, setSelectedMonthKey] =
    useState<MonthKey>(currentMonthKey);
  const [drillCategory, setDrillCategory] = useState<'unpaid' | 'paid'>('unpaid');

  const currentMonthIdx = useMemo(() => {
    const idx = new Date().getMonth();
    return idx >= 0 && idx <= 11 ? idx : 11;
  }, []);

  const maxMonthIndex = horizonMode === 'up_to_current' ? currentMonthIdx : 11;

  // Filtrar pólizas para el análisis
  const filteredPolicies = useMemo(() => {
    return policies.filter((p) => {
      if (onlyInForce && p.estatus !== 'En Vigor') return false;
      if (selectedClave && p.clave !== selectedClave) return false;
      if (
        selectedForma &&
        (p.forma || '').toLowerCase() !== selectedForma.toLowerCase()
      ) {
        return false;
      }
      return true;
    });
  }, [policies, onlyInForce, selectedClave, selectedForma]);

  const summary = useMemo(() => {
    return computeAnnualPaymentAnalytics(filteredPolicies, {
      minTargetPct,
      denominatorMode,
      maxMonthIndex,
    });
  }, [filteredPolicies, minTargetPct, denominatorMode, maxMonthIndex]);

  const visibleMonths = useMemo(() => {
    return summary.months.slice(0, maxMonthIndex + 1);
  }, [summary.months, maxMonthIndex]);

  const formaBreakdown = useMemo(() => {
    return computeBreakdownByField(
      filteredPolicies,
      'forma',
      maxMonthIndex,
      denominatorMode
    );
  }, [filteredPolicies, maxMonthIndex, denominatorMode]);

  const claveBreakdown = useMemo(() => {
    return computeBreakdownByField(
      filteredPolicies,
      'clave',
      maxMonthIndex,
      denominatorMode
    );
  }, [filteredPolicies, maxMonthIndex, denominatorMode]);

  const hoveredMonth = useMemo(() => {
    if (!hoveredMonthKey) return null;
    return visibleMonths.find((m) => m.key === hoveredMonthKey) || null;
  }, [visibleMonths, hoveredMonthKey]);

  const hoveredYtdMonth = useMemo(() => {
    if (!hoveredYtdKey) return null;
    return visibleMonths.find((m) => m.key === hoveredYtdKey) || null;
  }, [visibleMonths, hoveredYtdKey]);

  const selectedMonthStat: MonthlyPaymentStat = useMemo(() => {
    return (
      visibleMonths.find((m) => m.key === selectedMonthKey) ||
      visibleMonths[visibleMonths.length - 1] ||
      summary.months[0]
    );
  }, [visibleMonths, selectedMonthKey, summary.months]);

  const drillPolicies = useMemo(() => {
    return filterPoliciesByMonthCategory(
      filteredPolicies,
      selectedMonthStat.key,
      drillCategory
    );
  }, [filteredPolicies, selectedMonthStat.key, drillCategory]);

  // Geometría para gráfica SVG Mensual
  const monthlyChartSvg = useMemo(() => {
    const width = 820;
    const height = 310;
    const padLeft = 48;
    const padRight = 24;
    const padTop = 26;
    const padBottom = 44;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const maxCount = Math.max(
      1,
      ...visibleMonths.map((m) => Math.max(m.paid, m.unpaidTotal, m.denominator))
    );
    const niceMaxCount = Math.ceil(maxCount / 5) * 5 || 5;

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      plotW,
      plotH,
      niceMaxCount,
    };
  }, [visibleMonths]);

  // Geometría para gráfica SVG Acumulada del Año (YTD)
  const ytdChartSvg = useMemo(() => {
    const width = 680;
    const height = 270;
    const padLeft = 46;
    const padRight = 24;
    const padTop = 24;
    const padBottom = 38;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const points = visibleMonths.map((m, i) => {
      const x =
        visibleMonths.length > 1
          ? padLeft + (i / (visibleMonths.length - 1)) * plotW
          : padLeft + plotW / 2;
      const pct = m.ytdDenominator > 0 ? m.ytdPaidPct : 0;
      const y = padTop + plotH - (Math.min(100, Math.max(0, pct)) / 100) * plotH;
      return {
        ...m,
        x,
        y,
        hasData: m.ytdDenominator > 0,
      };
    });

    const activePts = points.filter((p) => p.hasData);
    const linePath = activePts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const areaPath =
      activePts.length > 0
        ? `${linePath} L ${activePts[activePts.length - 1].x.toFixed(1)} ${(
            padTop + plotH
          ).toFixed(1)} L ${activePts[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
        : '';

    const targetY = padTop + plotH - (minTargetPct / 100) * plotH;

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      plotW,
      plotH,
      points,
      activePts,
      linePath,
      areaPath,
      targetY,
    };
  }, [visibleMonths, minTargetPct]);

  // Geometría Donut Acumulado Anual
  const donutMetrics = useMemo(() => {
    const radius = 58;
    const circumference = 2 * Math.PI * radius;
    const paidRatio = Math.min(1, Math.max(0, summary.annualPaidPct / 100));
    const unpaidRatio = Math.min(
      1 - paidRatio,
      Math.max(0, summary.annualUnpaidPct / 100)
    );
    return {
      radius,
      circumference,
      paidDash: circumference * paidRatio,
      unpaidDash: circumference * unpaidRatio,
    };
  }, [summary.annualPaidPct, summary.annualUnpaidPct]);

  const hasData = policies.length > 0;

  return (
    <div className="space-y-6">
      {/* Encabezado del Módulo Independiente */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
            <span>Módulo de Indicadores</span>
            <span aria-hidden="true">/</span>
            <span>Control de Cobranza y Cumplimiento</span>
          </div>
          <h2 className="text-2xl font-bold text-[#002b49] tracking-tight">
            Control Mensual y Acumulado de Pagos
          </h2>
          <p className="text-sm text-slate-600 mt-0.5 max-w-2xl">
            Visualización de pólizas pagadas frente a pendientes o no pagadas para medir el
            cumplimiento contra tu parámetro mínimo mensual.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {/* Selector de enfoque visual */}
          <div
            className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg border border-slate-200"
            role="tablist"
            aria-label="Modo de visualización"
          >
            <button
              type="button"
              onClick={() => setScopeTab('both')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                scopeTab === 'both'
                  ? 'bg-white text-[#002b49] shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mes y Acumulado
            </button>
            <button
              type="button"
              onClick={() => setScopeTab('monthly')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                scopeTab === 'monthly'
                  ? 'bg-white text-[#002b49] shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Por Mes
            </button>
            <button
              type="button"
              onClick={() => setScopeTab('annual')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                scopeTab === 'annual'
                  ? 'bg-white text-[#002b49] shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Acumulado del Año
            </button>
          </div>

          <button
            type="button"
            onClick={onBackToCartera}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver a Cartera Operativa</span>
          </button>
        </div>
      </div>

      {/* Estado vacío si aún no hay pólizas */}
      {!hasData ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <FileSpreadsheet className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">
            Aún no hay pólizas registradas para graficar
          </h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Agrega o importa pólizas en la Cartera Operativa para visualizar el porcentaje
            mensual y acumulado de cobranza.
          </p>
          <button
            type="button"
            onClick={onBackToCartera}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#003366] hover:bg-[#002244] text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Ir a Cartera Operativa</span>
          </button>
        </div>
      ) : (
        <>
          {/* Barra de Parámetro Mínimo y Filtros */}
          <section className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Control de Parámetro Mínimo Mensual */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#002b49]">
                <Target className="w-4 h-4 text-[#003366]" />
                <span>Parámetro mínimo mensual:</span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={50}
                  max={100}
                  step={1}
                  value={minTargetPct}
                  onChange={(e) => setMinTargetPct(Number(e.target.value))}
                  aria-label="Porcentaje parámetro mínimo mensual"
                  className="w-28 accent-[#003366] cursor-pointer"
                />
                <div className="inline-flex items-center border border-slate-300 rounded-lg bg-slate-50 overflow-hidden">
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={minTargetPct}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        setMinTargetPct(Math.max(10, Math.min(100, val)));
                      }
                    }}
                    className="w-12 py-1 px-1.5 text-center text-xs font-mono font-bold tabular-nums text-slate-900 bg-transparent focus:outline-hidden"
                  />
                  <span className="pr-2 text-xs font-bold text-slate-500">%</span>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {[75, 80, 85, 90, 95].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setMinTargetPct(preset)}
                    className={`px-2 py-1 text-[11px] font-mono tabular-nums font-semibold rounded-md border transition-colors cursor-pointer ${
                      minTargetPct === preset
                        ? 'bg-[#003366] text-white border-[#003366]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {preset}%
                  </button>
                ))}
              </div>
            </div>

            {/* Filtros de análisis */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="flex items-center gap-1.5 text-slate-500 mr-1">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="font-medium">Filtros:</span>
              </div>

              <select
                value={selectedClave}
                onChange={(e) => setSelectedClave(e.target.value)}
                aria-label="Filtrar por clave de asesor"
                className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 font-medium cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-[#003366]"
              >
                <option value="">Todas las claves</option>
                {availableClaves.map((c) => (
                  <option key={c} value={c}>
                    Clave {c}
                  </option>
                ))}
              </select>

              <select
                value={selectedForma}
                onChange={(e) => setSelectedForma(e.target.value)}
                aria-label="Filtrar por forma de pago"
                className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 font-medium cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-[#003366]"
              >
                <option value="">Todas las formas</option>
                <option value="Mensual">Mensual</option>
                <option value="Trimestral">Trimestral</option>
                <option value="Semestral">Semestral</option>
                <option value="Anual">Anual</option>
              </select>

              <select
                value={denominatorMode}
                onChange={(e) =>
                  setDenominatorMode(e.target.value as AnalyticsDenominatorMode)
                }
                aria-label="Base de cálculo para porcentajes"
                title="Define qué pólizas integran el 100% de cada mes"
                className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 font-medium cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-[#003366]"
              >
                <option value="billable">Base: Con cobro del mes (Pag. + Pend.)</option>
                <option value="in_force">Base: Cartera En Vigor</option>
                <option value="all">Base: Toda la cartera ({filteredPolicies.length})</option>
              </select>

              <button
                type="button"
                onClick={() => setOnlyInForce((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  onlyInForce
                    ? 'bg-[#003366] text-white border-[#003366]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {onlyInForce ? 'Solo En Vigor' : 'Incluir Anuladas'}
              </button>

              <button
                type="button"
                onClick={() =>
                  setHorizonMode((h) =>
                    h === 'full_year' ? 'up_to_current' : 'full_year'
                  )
                }
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {horizonMode === 'full_year' ? 'Ene – Dic' : 'Hasta mes actual'}
              </button>
            </div>
          </section>

          {/* Franja de 4 KPIs Ejecutivos (Sin tarjetas anidadas ni píldoras decorativas) */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* KPI 1: Cumplimiento Anual */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Cumplimiento acumulado del año</span>
                <span className="font-mono tabular-nums">
                  Meta {minTargetPct}%
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2.5">
                <span className="text-3xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                  {summary.annualPaidPct.toFixed(1)}%
                </span>
                {summary.totalDenominator > 0 && (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold font-mono tabular-nums ${
                      summary.meetsAnnualTarget ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {summary.meetsAnnualTarget ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    )}
                    {summary.deltaAnnualTargetPct >= 0 ? '+' : ''}
                    {summary.deltaAnnualTargetPct.toFixed(1)}% vs meta
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {summary.meetsAnnualTarget
                  ? 'Por encima del parámetro mínimo anual'
                  : 'Por debajo del parámetro mínimo requerido'}
              </p>
            </div>

            {/* KPI 2: Pagadas acumuladas */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Cobros pagados (Año)</span>
                <span className="text-emerald-700 font-semibold">Aplicados</span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold tracking-tight text-emerald-700 font-mono tabular-nums">
                  {summary.totalPaid}
                </span>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  de {summary.totalDenominator} evaluados
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-500 font-mono tabular-nums">
                {summary.annualPaidPct.toFixed(1)}% pagado ·{' '}
                {filteredPolicies.length} pólizas en filtro
              </p>
            </div>

            {/* KPI 3: No pagadas / Pendientes */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>No pagadas / pendientes (Año)</span>
                <span className="text-rose-700 font-semibold font-mono tabular-nums">
                  {summary.annualUnpaidPct.toFixed(1)}%
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold tracking-tight text-rose-700 font-mono tabular-nums">
                  {summary.totalUnpaid}
                </span>
                <span className="text-xs text-slate-500">sin pago aplicado</span>
              </div>
              <p className="mt-2 text-xs text-slate-500 font-mono tabular-nums truncate">
                {summary.totalPending} pend. · {summary.totalWarned} avis. ·{' '}
                {summary.totalNoAnswer} no cont. · {summary.totalStoppedPaying} baja
              </p>
            </div>

            {/* KPI 4: Meses en meta */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Meses sobre parámetro mínimo</span>
                <span className="font-mono tabular-nums">≥ {minTargetPct}%</span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold tracking-tight text-[#002b49] font-mono tabular-nums">
                  {summary.monthsMeetingTarget}
                </span>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  de {summary.evaluatedMonthsCount} meses con cobro
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-500 truncate">
                {summary.bestMonth ? (
                  <>
                    Mejor: <strong className="text-slate-700">{summary.bestMonth.label}</strong>{' '}
                    <span className="font-mono tabular-nums">
                      ({summary.bestMonth.paidPct.toFixed(1)}%)
                    </span>
                    {summary.lowestMonth && (
                      <>
                        {' · '}Menor:{' '}
                        <strong className="text-slate-700">{summary.lowestMonth.label}</strong>{' '}
                        <span className="font-mono tabular-nums">
                          ({summary.lowestMonth.paidPct.toFixed(1)}%)
                        </span>
                      </>
                    )}
                  </>
                ) : (
                  'Sin meses evaluados todavía'
                )}
              </p>
            </div>
          </section>

          {/* GRÁFICA 1: COMPARATIVA MES POR MES (PORCENTAJE Y CANTIDAD) */}
          {(scopeTab === 'both' || scopeTab === 'monthly') && (
            <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-[#003366]" />
                    <span>Comportamiento Mensual: Pagadas vs. No Pagadas</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Haz clic en cualquier mes para ver el detalle de pólizas pendientes. Línea
                    punteada: parámetro mínimo ({minTargetPct}%).
                  </p>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  {/* Leyenda clara */}
                  <div className="flex items-center gap-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                      Pagadas (en meta)
                    </span>
                    {chartMetricMode === 'percent' && (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" />
                        Bajo meta
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-xs bg-rose-600 inline-block" />
                      No pagadas / Pendientes
                    </span>
                  </div>

                  {/* Toggle % vs # */}
                  <div className="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setChartMetricMode('percent')}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        chartMetricMode === 'percent'
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Porcentaje (%)
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartMetricMode('count')}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        chartMetricMode === 'count'
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Cantidad (#)
                    </button>
                  </div>
                </div>
              </div>

              {/* Barra informativa fija al pasar el mouse o mes seleccionado */}
              <div className="mb-3 min-h-[34px] px-3 py-2 bg-slate-50 border border-slate-200/80 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
                {(() => {
                  const focus = hoveredMonth || selectedMonthStat;
                  return (
                    <>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[#002b49]">
                          {focus.fullLabel}
                        </span>
                        <span className="text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono tabular-nums text-emerald-700 font-semibold">
                          Pagadas: {focus.paid} ({focus.paidPct.toFixed(1)}%)
                        </span>
                        <span className="text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono tabular-nums text-rose-700 font-semibold">
                          No pagadas: {focus.unpaidTotal} ({focus.unpaidPct.toFixed(1)}%)
                        </span>
                        <span className="text-slate-400 hidden md:inline" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-500 font-mono tabular-nums hidden md:inline">
                          {focus.pending} pend. / {focus.warned} avis. / {focus.noAnswer} no
                          cont. / {focus.stoppedPaying} baja
                        </span>
                      </div>
                      <div className="font-mono tabular-nums font-semibold">
                        {!focus.hasActivity ? (
                          <span className="text-slate-400">Sin cobros registrados</span>
                        ) : focus.meetsTarget ? (
                          <span className="text-emerald-700">
                            ✓ Cumple meta (+{focus.deltaTargetPct.toFixed(1)}%)
                          </span>
                        ) : (
                          <span className="text-rose-700">
                            ! Bajo meta ({focus.deltaTargetPct.toFixed(1)}%)
                          </span>
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* SVG Gráfica Mensual */}
              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${monthlyChartSvg.width} ${monthlyChartSvg.height}`}
                  className="w-full min-w-[640px] h-auto select-none"
                  role="img"
                  aria-label="Gráfica mensual de pólizas pagadas y no pagadas"
                >
                  {/* Líneas de cuadrícula Y */}
                  {(chartMetricMode === 'percent'
                    ? [0, 25, 50, 75, 100]
                    : [0, 0.25, 0.5, 0.75, 1].map((r) =>
                        Math.round(monthlyChartSvg.niceMaxCount * r)
                      )
                  ).map((tick, idx) => {
                    const ratio =
                      chartMetricMode === 'percent'
                        ? tick / 100
                        : tick / monthlyChartSvg.niceMaxCount;
                    const y =
                      monthlyChartSvg.padTop +
                      monthlyChartSvg.plotH -
                      ratio * monthlyChartSvg.plotH;
                    return (
                      <g key={`grid-${idx}`}>
                        <line
                          x1={monthlyChartSvg.padLeft}
                          y1={y}
                          x2={monthlyChartSvg.width - monthlyChartSvg.padRight}
                          y2={y}
                          stroke="#e2e8f0"
                          strokeWidth={1}
                        />
                        <text
                          x={monthlyChartSvg.padLeft - 8}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-slate-500 text-[11px] font-mono"
                        >
                          {chartMetricMode === 'percent' ? `${tick}%` : tick}
                        </text>
                      </g>
                    );
                  })}

                  {/* Barras por cada mes */}
                  {visibleMonths.map((m, idx) => {
                    const slotW = monthlyChartSvg.plotW / visibleMonths.length;
                    const centerX = monthlyChartSvg.padLeft + idx * slotW + slotW / 2;
                    const isSelected = m.key === selectedMonthStat.key;
                    const isHovered = m.key === hoveredMonthKey;

                    const paidColor =
                      chartMetricMode === 'percent'
                        ? m.meetsTarget
                          ? '#16a34a'
                          : '#d97706'
                        : '#16a34a';

                    if (chartMetricMode === 'percent') {
                      const barW = Math.min(34, slotW * 0.56);
                      const x = centerX - barW / 2;
                      const paidH =
                        (Math.min(100, m.paidPct) / 100) * monthlyChartSvg.plotH;
                      const unpaidH =
                        (Math.min(100 - m.paidPct, m.unpaidPct) / 100) *
                        monthlyChartSvg.plotH;
                      const paidY =
                        monthlyChartSvg.padTop + monthlyChartSvg.plotH - paidH;
                      const unpaidY = paidY - unpaidH;

                      return (
                        <g
                          key={m.key}
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredMonthKey(m.key)}
                          onMouseLeave={() => setHoveredMonthKey(null)}
                          onClick={() => setSelectedMonthKey(m.key)}
                        >
                          {/* Fondo de selección / hover */}
                          {(isSelected || isHovered) && (
                            <rect
                              x={centerX - slotW * 0.44}
                              y={monthlyChartSvg.padTop - 6}
                              width={slotW * 0.88}
                              height={monthlyChartSvg.plotH + 38}
                              rx={6}
                              fill={isSelected ? '#eff6ff' : '#f8fafc'}
                            />
                          )}

                          {/* Carril base 100% */}
                          <rect
                            x={x}
                            y={monthlyChartSvg.padTop}
                            width={barW}
                            height={monthlyChartSvg.plotH}
                            rx={4}
                            fill="#f1f5f9"
                          />

                          {/* Segmento No Pagadas (arriba de Pagadas) */}
                          {unpaidH > 0 && (
                            <rect
                              x={x}
                              y={unpaidY}
                              width={barW}
                              height={unpaidH}
                              rx={paidH > 0 ? 0 : 4}
                              fill="#e11d48"
                              opacity={0.85}
                            />
                          )}

                          {/* Segmento Pagadas */}
                          {paidH > 0 && (
                            <rect
                              x={x}
                              y={paidY}
                              width={barW}
                              height={paidH}
                              rx={unpaidH > 0 ? 0 : 4}
                              fill={paidColor}
                            />
                          )}

                          {/* Etiqueta de % arriba */}
                          {m.hasActivity && (
                            <text
                              x={centerX}
                              y={Math.max(14, (unpaidH > 0 ? unpaidY : paidY) - 6)}
                              textAnchor="middle"
                              className={`text-[10.5px] font-mono font-bold ${
                                m.meetsTarget ? 'fill-emerald-800' : 'fill-rose-800'
                              }`}
                            >
                              {Math.round(m.paidPct)}%
                            </text>
                          )}

                          {/* Etiqueta del mes + estado */}
                          <text
                            x={centerX}
                            y={monthlyChartSvg.padTop + monthlyChartSvg.plotH + 18}
                            textAnchor="middle"
                            className={`text-[11.5px] font-semibold ${
                              isSelected ? 'fill-[#003366]' : 'fill-slate-700'
                            }`}
                          >
                            {m.label}
                          </text>
                          <text
                            x={centerX}
                            y={monthlyChartSvg.padTop + monthlyChartSvg.plotH + 31}
                            textAnchor="middle"
                            className={`text-[10px] font-mono ${
                              !m.hasActivity
                                ? 'fill-slate-300'
                                : m.meetsTarget
                                ? 'fill-emerald-700'
                                : 'fill-rose-600'
                            }`}
                          >
                            {!m.hasActivity ? '—' : m.meetsTarget ? '✓ Meta' : '! Bajo'}
                          </text>
                        </g>
                      );
                    } else {
                      // Modo Cantidad (#): barras agrupadas Pagadas vs No Pagadas
                      const pairGap = 3;
                      const singleW = Math.min(16, (slotW * 0.62 - pairGap) / 2);
                      const paidH =
                        (m.paid / monthlyChartSvg.niceMaxCount) *
                        monthlyChartSvg.plotH;
                      const unpaidH =
                        (m.unpaidTotal / monthlyChartSvg.niceMaxCount) *
                        monthlyChartSvg.plotH;
                      const paidX = centerX - singleW - pairGap / 2;
                      const unpaidX = centerX + pairGap / 2;
                      const baseY =
                        monthlyChartSvg.padTop + monthlyChartSvg.plotH;

                      return (
                        <g
                          key={m.key}
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredMonthKey(m.key)}
                          onMouseLeave={() => setHoveredMonthKey(null)}
                          onClick={() => setSelectedMonthKey(m.key)}
                        >
                          {(isSelected || isHovered) && (
                            <rect
                              x={centerX - slotW * 0.44}
                              y={monthlyChartSvg.padTop - 6}
                              width={slotW * 0.88}
                              height={monthlyChartSvg.plotH + 38}
                              rx={6}
                              fill={isSelected ? '#eff6ff' : '#f8fafc'}
                            />
                          )}

                          {/* Barra Pagadas */}
                          <rect
                            x={paidX}
                            y={baseY - paidH}
                            width={singleW}
                            height={Math.max(paidH, m.paid > 0 ? 2 : 0)}
                            rx={3}
                            fill="#16a34a"
                          />
                          {m.paid > 0 && (
                            <text
                              x={paidX + singleW / 2}
                              y={baseY - paidH - 5}
                              textAnchor="middle"
                              className="fill-emerald-800 text-[10px] font-mono font-bold"
                            >
                              {m.paid}
                            </text>
                          )}

                          {/* Barra No Pagadas */}
                          <rect
                            x={unpaidX}
                            y={baseY - unpaidH}
                            width={singleW}
                            height={Math.max(unpaidH, m.unpaidTotal > 0 ? 2 : 0)}
                            rx={3}
                            fill="#e11d48"
                          />
                          {m.unpaidTotal > 0 && (
                            <text
                              x={unpaidX + singleW / 2}
                              y={baseY - unpaidH - 5}
                              textAnchor="middle"
                              className="fill-rose-700 text-[10px] font-mono font-bold"
                            >
                              {m.unpaidTotal}
                            </text>
                          )}

                          <text
                            x={centerX}
                            y={baseY + 18}
                            textAnchor="middle"
                            className={`text-[11.5px] font-semibold ${
                              isSelected ? 'fill-[#003366]' : 'fill-slate-700'
                            }`}
                          >
                            {m.label}
                          </text>
                          <text
                            x={centerX}
                            y={baseY + 31}
                            textAnchor="middle"
                            className="fill-slate-500 text-[10px] font-mono"
                          >
                            {m.hasActivity ? `${Math.round(m.paidPct)}%` : '—'}
                          </text>
                        </g>
                      );
                    }
                  })}

                  {/* Línea punteada de Parámetro Mínimo Mensual en modo Porcentaje */}
                  {chartMetricMode === 'percent' && (
                    <g>
                      {(() => {
                        const targetY =
                          monthlyChartSvg.padTop +
                          monthlyChartSvg.plotH -
                          (minTargetPct / 100) * monthlyChartSvg.plotH;
                        return (
                          <>
                            <line
                              x1={monthlyChartSvg.padLeft}
                              y1={targetY}
                              x2={monthlyChartSvg.width - monthlyChartSvg.padRight}
                              y2={targetY}
                              stroke="#002b49"
                              strokeWidth={2}
                              strokeDasharray="6 4"
                            />
                            <rect
                              x={monthlyChartSvg.width - monthlyChartSvg.padRight - 96}
                              y={targetY - 18}
                              width={94}
                              height={16}
                              rx={4}
                              fill="#002b49"
                            />
                            <text
                              x={monthlyChartSvg.width - monthlyChartSvg.padRight - 49}
                              y={targetY - 6.5}
                              textAnchor="middle"
                              className="fill-white text-[10px] font-mono font-bold"
                            >
                              Mínimo: {minTargetPct}%
                            </text>
                          </>
                        );
                      })()}
                    </g>
                  )}
                </svg>
              </div>
            </section>
          )}

          {/* GRÁFICA 2: ACUMULADO DEL AÑO (TENDENCIA YTD + DONUT + DESGLOSE) */}
          {(scopeTab === 'both' || scopeTab === 'annual') && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* Izquierda: Evolución Acumulada del Año (YTD %) */}
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
                <div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-[#003366]" />
                        <span>Evolución Acumulada del Año (% Pagado)</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Porcentaje acumulado mes con mes desde enero respecto al parámetro
                        mínimo del {minTargetPct}%.
                      </p>
                    </div>
                  </div>

                  {/* Barra de detalle YTD */}
                  <div className="mb-3 px-3 py-2 bg-slate-50 border border-slate-200/80 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
                    {(() => {
                      const focus =
                        hoveredYtdMonth ||
                        [...visibleMonths].reverse().find((m) => m.ytdDenominator > 0) ||
                        visibleMonths[0];
                      return (
                        <>
                          <span className="font-semibold text-slate-700">
                            Acumulado a <strong className="text-[#002b49]">{focus.fullLabel}</strong>:
                          </span>
                          <div className="flex items-center gap-3 font-mono tabular-nums">
                            <span className="text-emerald-700 font-semibold">
                              {focus.ytdPaid} pagadas ({focus.ytdPaidPct.toFixed(1)}%)
                            </span>
                            <span className="text-slate-300">|</span>
                            <span className="text-rose-700 font-semibold">
                              {focus.ytdUnpaid} no pagadas ({focus.ytdUnpaidPct.toFixed(1)}%)
                            </span>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>

                <div className="w-full overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${ytdChartSvg.width} ${ytdChartSvg.height}`}
                    className="w-full min-w-[500px] h-auto select-none"
                    role="img"
                    aria-label="Tendencia acumulada anual de cumplimiento de pagos"
                  >
                    <defs>
                      <linearGradient id="ytdAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#003366" stopOpacity="0.20" />
                        <stop offset="100%" stopColor="#003366" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>

                    {[0, 25, 50, 75, 100].map((tick) => {
                      const y =
                        ytdChartSvg.padTop +
                        ytdChartSvg.plotH -
                        (tick / 100) * ytdChartSvg.plotH;
                      return (
                        <g key={`ytd-grid-${tick}`}>
                          <line
                            x1={ytdChartSvg.padLeft}
                            y1={y}
                            x2={ytdChartSvg.width - ytdChartSvg.padRight}
                            y2={y}
                            stroke="#e2e8f0"
                            strokeWidth={1}
                          />
                          <text
                            x={ytdChartSvg.padLeft - 8}
                            y={y + 4}
                            textAnchor="end"
                            className="fill-slate-500 text-[11px] font-mono"
                          >
                            {tick}%
                          </text>
                        </g>
                      );
                    })}

                    {/* Línea de parámetro mínimo */}
                    <line
                      x1={ytdChartSvg.padLeft}
                      y1={ytdChartSvg.targetY}
                      x2={ytdChartSvg.width - ytdChartSvg.padRight}
                      y2={ytdChartSvg.targetY}
                      stroke="#d97706"
                      strokeWidth={1.75}
                      strokeDasharray="5 4"
                    />
                    <text
                      x={ytdChartSvg.width - ytdChartSvg.padRight}
                      y={ytdChartSvg.targetY - 6}
                      textAnchor="end"
                      className="fill-amber-700 text-[10.5px] font-mono font-bold"
                    >
                      Meta {minTargetPct}%
                    </text>

                    {/* Área y Línea Acumulada */}
                    {ytdChartSvg.areaPath && (
                      <path d={ytdChartSvg.areaPath} fill="url(#ytdAreaGrad)" />
                    )}
                    {ytdChartSvg.linePath && (
                      <path
                        d={ytdChartSvg.linePath}
                        fill="none"
                        stroke="#003366"
                        strokeWidth={2.5}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                      />
                    )}

                    {/* Puntos interactivos por mes */}
                    {ytdChartSvg.points.map((pt) => {
                      const isPointActive = pt.key === hoveredYtdKey;
                      const ptColor =
                        pt.ytdPaidPct >= minTargetPct ? '#16a34a' : '#dc2626';
                      return (
                        <g
                          key={`ytd-pt-${pt.key}`}
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredYtdKey(pt.key)}
                          onMouseLeave={() => setHoveredYtdKey(null)}
                          onClick={() => setSelectedMonthKey(pt.key)}
                        >
                          <rect
                            x={pt.x - 18}
                            y={ytdChartSvg.padTop}
                            width={36}
                            height={ytdChartSvg.plotH + 28}
                            fill="transparent"
                          />
                          {pt.hasData && (
                            <>
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={isPointActive ? 6 : 4}
                                fill={ptColor}
                                stroke="#ffffff"
                                strokeWidth={2}
                              />
                              <text
                                x={pt.x}
                                y={pt.y - 10}
                                textAnchor="middle"
                                className="fill-slate-800 text-[10px] font-mono font-bold"
                              >
                                {Math.round(pt.ytdPaidPct)}%
                              </text>
                            </>
                          )}
                          <text
                            x={pt.x}
                            y={ytdChartSvg.padTop + ytdChartSvg.plotH + 18}
                            textAnchor="middle"
                            className="fill-slate-600 text-[11px] font-medium"
                          >
                            {pt.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>

              {/* Derecha: Donut Acumulado + Desglose por Forma de Pago */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Distribución Acumulada del Año
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Proporción total de cobros pagados frente a los no pagados.
                  </p>

                  <div className="mt-4 flex flex-col sm:flex-row items-center gap-5">
                    {/* Donut SVG */}
                    <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
                      <svg
                        viewBox="0 0 144 144"
                        className="w-36 h-36 -rotate-90"
                        role="img"
                        aria-label={`Distribución anual: ${summary.annualPaidPct.toFixed(
                          1
                        )}% pagadas`}
                      >
                        <circle
                          cx="72"
                          cy="72"
                          r={donutMetrics.radius}
                          fill="none"
                          stroke="#f1f5f9"
                          strokeWidth="18"
                        />
                        {donutMetrics.unpaidDash > 0 && (
                          <circle
                            cx="72"
                            cy="72"
                            r={donutMetrics.radius}
                            fill="none"
                            stroke="#e11d48"
                            strokeWidth="18"
                            strokeDasharray={`${donutMetrics.unpaidDash} ${donutMetrics.circumference}`}
                            strokeDashoffset={-donutMetrics.paidDash}
                          />
                        )}
                        {donutMetrics.paidDash > 0 && (
                          <circle
                            cx="72"
                            cy="72"
                            r={donutMetrics.radius}
                            fill="none"
                            stroke="#16a34a"
                            strokeWidth="18"
                            strokeDasharray={`${donutMetrics.paidDash} ${donutMetrics.circumference}`}
                          />
                        )}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                        <span className="text-xl font-bold text-slate-900 font-mono tabular-nums">
                          {summary.annualPaidPct.toFixed(1)}%
                        </span>
                        <span className="text-[11px] text-slate-500 font-medium">
                          Pagado
                        </span>
                      </div>
                    </div>

                    {/* Desglose numérico limpio */}
                    <div className="flex-1 w-full space-y-2 text-xs">
                      <div className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="flex items-center gap-2 font-semibold text-slate-800">
                          <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                          Pagadas
                        </span>
                        <span className="font-mono tabular-nums font-bold text-emerald-700">
                          {summary.totalPaid} ({summary.annualPaidPct.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="flex items-center gap-2 font-semibold text-slate-800">
                          <span className="w-2.5 h-2.5 rounded-xs bg-rose-600 inline-block" />
                          Total no pagadas
                        </span>
                        <span className="font-mono tabular-nums font-bold text-rose-700">
                          {summary.totalUnpaid} ({summary.annualUnpaidPct.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 text-[11.5px] text-slate-600 font-mono tabular-nums">
                        <div className="flex justify-between">
                          <span>Pendiente:</span>
                          <strong className="text-slate-800">{summary.totalPending}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Avisado:</span>
                          <strong className="text-slate-800">{summary.totalWarned}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>No contesta:</span>
                          <strong className="text-slate-800">{summary.totalNoAnswer}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>No seguirá:</span>
                          <strong className="text-slate-800">
                            {summary.totalStoppedPaying}
                          </strong>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Desglose por Forma de Pago */}
                <div className="pt-4 border-t border-slate-200">
                  <div className="flex items-center justify-between mb-2.5">
                    <h4 className="text-xs font-bold text-slate-800">
                      Cumplimiento acumulado por Forma de Pago
                    </h4>
                    <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                      Meta {minTargetPct}%
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {formaBreakdown.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        Sin movimientos registrados en el periodo.
                      </p>
                    ) : (
                      formaBreakdown.map((item) => {
                        const ok = item.paidPct >= minTargetPct;
                        return (
                          <div key={item.label} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-slate-700">
                                {item.label}
                              </span>
                              <span className="font-mono tabular-nums text-slate-600">
                                <strong
                                  className={ok ? 'text-emerald-700' : 'text-rose-700'}
                                >
                                  {item.paidPct.toFixed(1)}%
                                </strong>{' '}
                                · {item.paid}/{item.denominator}
                              </span>
                            </div>
                            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden flex">
                              <div
                                className={ok ? 'bg-emerald-600' : 'bg-amber-500'}
                                style={{ width: `${Math.min(100, item.paidPct)}%` }}
                              />
                              <div
                                className="bg-rose-500/80"
                                style={{ width: `${Math.min(100, item.unpaidPct)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* TABLA COMPARATIVA MENSUAL Y ACUMULADA + DETALLE POR ASESOR */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            {/* Tabla 12 Meses + Acumulado Anual */}
            <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Resumen Numérico Mensual y Acumulado
                  </h3>
                  <p className="text-xs text-slate-500">
                    Selecciona cualquier fila para inspeccionar sus pólizas pendientes o
                    pagadas abajo.
                  </p>
                </div>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  Parámetro mínimo: {minTargetPct}%
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <th className="py-2.5 px-3 font-semibold">Mes</th>
                      <th className="py-2.5 px-2.5 font-semibold text-right">Evaluables</th>
                      <th className="py-2.5 px-2.5 font-semibold text-right text-emerald-800">
                        Pagadas
                      </th>
                      <th className="py-2.5 px-2.5 font-semibold text-right">Pend.</th>
                      <th className="py-2.5 px-2.5 font-semibold text-right">Avis.</th>
                      <th className="py-2.5 px-2.5 font-semibold text-right">No cont.</th>
                      <th className="py-2.5 px-2.5 font-semibold text-right">Baja</th>
                      <th className="py-2.5 px-2.5 font-semibold text-right text-rose-800">
                        No Pag.
                      </th>
                      <th className="py-2.5 px-2.5 font-semibold text-right">% Pagado</th>
                      <th className="py-2.5 px-2.5 font-semibold text-right">% No Pag.</th>
                      <th className="py-2.5 px-2.5 font-semibold text-right">Acum. Año</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Parámetro</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {visibleMonths.map((m) => {
                      const isSelected = m.key === selectedMonthStat.key;
                      return (
                        <tr
                          key={m.key}
                          onClick={() => setSelectedMonthKey(m.key)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-2.5 px-3 font-sans font-semibold text-slate-900 flex items-center gap-1.5">
                            <ChevronRight
                              className={`w-3.5 h-3.5 transition-transform ${
                                isSelected
                                  ? 'text-[#003366] rotate-90'
                                  : 'text-slate-300'
                              }`}
                            />
                            <span>{m.fullLabel}</span>
                          </td>
                          <td className="py-2.5 px-2.5 text-right text-slate-700">
                            {m.denominator}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-bold text-emerald-700">
                            {m.paid}
                          </td>
                          <td className="py-2.5 px-2.5 text-right text-slate-600">
                            {m.pending}
                          </td>
                          <td className="py-2.5 px-2.5 text-right text-slate-600">
                            {m.warned}
                          </td>
                          <td className="py-2.5 px-2.5 text-right text-slate-600">
                            {m.noAnswer}
                          </td>
                          <td className="py-2.5 px-2.5 text-right text-slate-600">
                            {m.stoppedPaying}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-bold text-rose-700">
                            {m.unpaidTotal}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-bold text-slate-900">
                            {m.hasActivity ? `${m.paidPct.toFixed(1)}%` : '—'}
                          </td>
                          <td className="py-2.5 px-2.5 text-right text-rose-700">
                            {m.hasActivity ? `${m.unpaidPct.toFixed(1)}%` : '—'}
                          </td>
                          <td className="py-2.5 px-2.5 text-right text-slate-700">
                            {m.ytdDenominator > 0 ? `${m.ytdPaidPct.toFixed(1)}%` : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-sans">
                            {!m.hasActivity ? (
                              <span className="text-slate-400">Sin cobros</span>
                            ) : m.meetsTarget ? (
                              <span className="text-emerald-700 font-semibold">
                                Cumple (+{m.deltaTargetPct.toFixed(1)}%)
                              </span>
                            ) : (
                              <span className="text-rose-700 font-semibold">
                                Bajo meta ({m.deltaTargetPct.toFixed(1)}%)
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100/90 border-t-2 border-slate-300 font-mono tabular-nums font-bold text-slate-900">
                      <td className="py-3 px-3 font-sans">Acumulado del Año</td>
                      <td className="py-3 px-2.5 text-right">
                        {summary.totalDenominator}
                      </td>
                      <td className="py-3 px-2.5 text-right text-emerald-800">
                        {summary.totalPaid}
                      </td>
                      <td className="py-3 px-2.5 text-right">{summary.totalPending}</td>
                      <td className="py-3 px-2.5 text-right">{summary.totalWarned}</td>
                      <td className="py-3 px-2.5 text-right">{summary.totalNoAnswer}</td>
                      <td className="py-3 px-2.5 text-right">
                        {summary.totalStoppedPaying}
                      </td>
                      <td className="py-3 px-2.5 text-right text-rose-800">
                        {summary.totalUnpaid}
                      </td>
                      <td className="py-3 px-2.5 text-right">
                        {summary.annualPaidPct.toFixed(1)}%
                      </td>
                      <td className="py-3 px-2.5 text-right text-rose-800">
                        {summary.annualUnpaidPct.toFixed(1)}%
                      </td>
                      <td className="py-3 px-2.5 text-right">
                        {summary.annualPaidPct.toFixed(1)}%
                      </td>
                      <td className="py-3 px-3 text-right font-sans">
                        {summary.totalDenominator === 0 ? (
                          <span className="text-slate-400">—</span>
                        ) : summary.meetsAnnualTarget ? (
                          <span className="text-emerald-800">
                            Cumple (+{summary.deltaAnnualTargetPct.toFixed(1)}%)
                          </span>
                        ) : (
                          <span className="text-rose-800">
                            Bajo meta ({summary.deltaAnnualTargetPct.toFixed(1)}%)
                          </span>
                        )}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Desglose por Clave de Asesor */}
            <div className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-base font-bold text-slate-900">
                Cumplimiento por Clave de Asesor
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 mb-4">
                Porcentaje acumulado de pólizas pagadas frente al mínimo ({minTargetPct}%).
              </p>

              <div className="space-y-3">
                {claveBreakdown.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    Sin datos evaluables por clave.
                  </p>
                ) : (
                  claveBreakdown.map((item) => {
                    const ok = item.paidPct >= minTargetPct;
                    return (
                      <div key={item.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800">
                            Clave {item.label}
                          </span>
                          <span className="font-mono tabular-nums text-slate-600">
                            <strong
                              className={ok ? 'text-emerald-700' : 'text-rose-700'}
                            >
                              {item.paidPct.toFixed(1)}%
                            </strong>{' '}
                            · {item.paid} pag. / {item.unpaid} no pag.
                          </span>
                        </div>
                        <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex relative">
                          <div
                            className={ok ? 'bg-emerald-600' : 'bg-amber-500'}
                            style={{ width: `${Math.min(100, item.paidPct)}%` }}
                          />
                          <div
                            className="bg-rose-500/85"
                            style={{ width: `${Math.min(100, item.unpaidPct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </section>

          {/* EXPLORADOR DEL MES SELECCIONADO (LISTA DE PÓLIZAS PENDIENTES O PAGADAS) */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Detalle de Pólizas en {selectedMonthStat.fullLabel}
                </h3>
                <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                  Pagadas: {selectedMonthStat.paid} ({selectedMonthStat.paidPct.toFixed(1)}
                  %) · No pagadas: {selectedMonthStat.unpaidTotal} (
                  {selectedMonthStat.unpaidPct.toFixed(1)}%) · Subsecuentes/Sin selección:{' '}
                  {selectedMonthStat.subsequent + selectedMonthStat.blank}
                </p>
              </div>

              <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setDrillCategory('unpaid')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    drillCategory === 'unpaid'
                      ? 'bg-white text-rose-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  No pagadas / Pendientes ({selectedMonthStat.unpaidTotal})
                </button>
                <button
                  type="button"
                  onClick={() => setDrillCategory('paid')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    drillCategory === 'paid'
                      ? 'bg-white text-emerald-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pagadas ({selectedMonthStat.paid})
                </button>
              </div>
            </div>

            {drillPolicies.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                {drillCategory === 'unpaid'
                  ? `No hay pólizas pendientes ni sin pago registradas en ${selectedMonthStat.fullLabel}.`
                  : `No hay pólizas marcadas como pagadas en ${selectedMonthStat.fullLabel}.`}
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[380px]">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600 z-10">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Póliza</th>
                      <th className="py-2.5 px-3 font-semibold">Contratante</th>
                      <th className="py-2.5 px-3 font-semibold">Plan</th>
                      <th className="py-2.5 px-3 font-semibold">Forma</th>
                      <th className="py-2.5 px-3 font-semibold text-center">Día cobro</th>
                      <th className="py-2.5 px-3 font-semibold">
                        Estatus en {selectedMonthStat.label}
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Seguimiento
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {drillPolicies.map((p) => {
                      const monthStatus = (p[selectedMonthStat.key] as string) || '';
                      const hasPhone =
                        (p.telefono || '').replace(/\D/g, '').length >= 7;
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/80">
                          <td className="py-2.5 px-3 font-mono font-bold text-[#003366]">
                            {p.poliza}
                          </td>
                          <td className="py-2.5 px-3 font-medium text-slate-900 max-w-[230px] truncate">
                            {p.contratante}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">{p.plan}</td>
                          <td className="py-2.5 px-3 text-slate-600">{p.forma}</td>
                          <td className="py-2.5 px-3 text-center font-mono tabular-nums text-slate-700">
                            {p.fechaCobro || '—'}
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`font-semibold ${
                                monthStatus === 'Pagado'
                                  ? 'text-emerald-700'
                                  : monthStatus === 'No seguirá pagando'
                                  ? 'text-rose-700'
                                  : monthStatus === 'Avisado'
                                  ? 'text-purple-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {monthStatus}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {hasPhone && (
                                <button
                                  type="button"
                                  onClick={() => onOpenWhatsApp(p)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold transition-colors cursor-pointer"
                                  title="Enviar recordatorio por WhatsApp"
                                >
                                  <MessageCircle className="w-3 h-3" />
                                  <span>WhatsApp</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onOpenBitacora(p)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold transition-colors cursor-pointer"
                                title="Abrir bitácora de comentarios"
                              >
                                <MessageSquare className="w-3 h-3" />
                                <span>Bitácora</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
