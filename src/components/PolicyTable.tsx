import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Policy,
  MonthKey,
  MONTH_LIST,
  OPCIONES_METODO,
  OPCIONES_FORMA,
  OPCIONES_ESTATUS,
  OPCIONES_MES_ESTADO,
  COUNTRY_PREFIXES,
} from '../types/policy';
import { getMonthColorStyles } from '../utils/policyHelpers';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Trash2,
  Edit3,
  Copy,
  MessageSquare,
  MessageSquarePlus,
  ChevronLeft,
  ChevronRight,
  MoveHorizontal,
  Minimize2,
  Maximize2,
  Phone,
  MessageCircle,
} from 'lucide-react';

interface EditablePhoneCellProps {
  policy: Policy;
  onUpdatePolicy: (id: number, field: keyof Policy, value: string) => void;
  onOpenWhatsApp?: (policy: Policy) => void;
}

const EditablePhoneCell: React.FC<EditablePhoneCellProps> = ({
  policy,
  onUpdatePolicy,
  onOpenWhatsApp,
}) => {
  const [phoneVal, setPhoneVal] = useState(policy.telefono || '');
  const [isEditingCustomPrefix, setIsEditingCustomPrefix] = useState(false);
  const [customPrefixInput, setCustomPrefixInput] = useState('');
  const debounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setPhoneVal(policy.telefono || '');
  }, [policy.telefono]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const commitPhone = (rawVal: string) => {
    if (debounceTimerRef.current !== null) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const trimmed = rawVal.trim();
    if (trimmed !== (policy.telefono || '')) {
      onUpdatePolicy(policy.id, 'telefono', trimmed);
    }
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setPhoneVal(val);
    if (debounceTimerRef.current !== null) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      const trimmed = val.trim();
      if (trimmed !== (policy.telefono || '')) {
        onUpdatePolicy(policy.id, 'telefono', trimmed);
      }
    }, 650);
  };

  const currentPrefix = policy.prefijoTelefono || '+52';
  const isKnownPrefix = COUNTRY_PREFIXES.some((cp) => cp.code === currentPrefix);

  const handlePhoneBlur = () => {
    commitPhone(phoneVal);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      (e.target as HTMLInputElement).blur();
    }
  };

  const handlePrefixChange = (val: string) => {
    if (val === 'custom') {
      setIsEditingCustomPrefix(true);
      setCustomPrefixInput(currentPrefix.startsWith('+') ? currentPrefix : '+');
    } else {
      setIsEditingCustomPrefix(false);
      onUpdatePolicy(policy.id, 'prefijoTelefono', val);
    }
  };

  const handleCustomPrefixBlur = () => {
    let clean = customPrefixInput.trim();
    if (clean && !clean.startsWith('+')) {
      clean = `+${clean}`;
    }
    if (clean && clean !== currentPrefix) {
      onUpdatePolicy(policy.id, 'prefijoTelefono', clean);
    }
    setIsEditingCustomPrefix(false);
  };

  const rawPrefixDigits = currentPrefix.replace(/\D/g, '');
  const rawPhoneDigits = (policy.telefono || '').replace(/\D/g, '');
  const fullDigits = `${rawPrefixDigits}${rawPhoneDigits}`;
  const hasValidPhone = rawPhoneDigits.length >= 7;

  return (
    <div className="flex items-center gap-1 min-w-[210px]">
      {/* Selector o modificador de prefijo de país */}
      {isEditingCustomPrefix ? (
        <input
          type="text"
          value={customPrefixInput}
          onChange={(e) => setCustomPrefixInput(e.target.value)}
          onBlur={handleCustomPrefixBlur}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          }}
          placeholder="+00"
          autoFocus
          className="w-16 text-[11px] py-1 px-1 bg-amber-50 border border-amber-400 rounded text-slate-900 font-mono text-center focus:ring-1 focus:ring-blue-900 shadow-2xs"
          title="Escribe el prefijo y sal del campo para guardar (ej. +81)"
        />
      ) : (
        <select
          value={isKnownPrefix ? currentPrefix : 'custom'}
          onChange={(e) => handlePrefixChange(e.target.value)}
          className="text-[11px] py-1 px-1 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded text-slate-800 cursor-pointer font-medium focus:ring-1 focus:ring-blue-900 shrink-0 max-w-[85px] truncate"
          title={`Prefijo país: ${currentPrefix}. Haz clic para modificar país.`}
        >
          {COUNTRY_PREFIXES.map((cp) => (
            <option key={cp.code} value={cp.code}>
              {cp.flag} {cp.code}
            </option>
          ))}
          {!isKnownPrefix && <option value={currentPrefix}>🌐 {currentPrefix}</option>}
          <option value="custom">✏️ Otro...</option>
        </select>
      )}

      {/* Input de teléfono editable */}
      <input
        type="tel"
        value={phoneVal}
        onChange={handlePhoneChange}
        onBlur={handlePhoneBlur}
        onKeyDown={handleKeyDown}
        placeholder="Sin teléfono"
        className="flex-1 text-[11px] py-1 px-1.5 bg-white border border-slate-200 hover:border-slate-300 focus:border-blue-700 rounded text-slate-800 placeholder-slate-400 font-mono transition-colors focus:ring-1 focus:ring-blue-900"
        title="Teléfono del cliente (haz clic para editar directamente)"
      />

      {/* Botones rápidos de WhatsApp y Llamada si cuenta con teléfono */}
      {hasValidPhone && (
        <div className="flex items-center gap-0.5 shrink-0">
          {onOpenWhatsApp ? (
            <button
              type="button"
              onClick={() => onOpenWhatsApp(policy)}
              className="p-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 transition-colors cursor-pointer"
              title={`Preparar recordatorio de WhatsApp para ${currentPrefix} ${policy.telefono}`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
            </button>
          ) : (
            <a
              href={`whatsapp://send?phone=${fullDigits}`}
              className="p-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 transition-colors cursor-pointer"
              title={`Abrir WhatsApp con ${currentPrefix} ${policy.telefono}`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
            </a>
          )}
          <a
            href={`tel:+${fullDigits}`}
            className="p-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-300 transition-colors cursor-pointer"
            title={`Llamar a ${currentPrefix} ${policy.telefono}`}
          >
            <Phone className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
    </div>
  );
};

const EditableDayCell: React.FC<{
  policy: Policy;
  onUpdatePolicy: (id: number, field: keyof Policy, value: string) => void;
}> = ({ policy, onUpdatePolicy }) => {
  const [dayVal, setDayVal] = useState(policy.fechaCobro || '');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setDayVal(policy.fechaCobro || '');
  }, [policy.fechaCobro]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    };
  }, []);

  const commitDay = (val: string) => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const clean = val.trim();
    if (clean !== (policy.fechaCobro || '')) {
      onUpdatePolicy(policy.id, 'fechaCobro', clean);
    }
  };

  return (
    <input
      type="number"
      min="1"
      max="31"
      value={dayVal}
      onChange={(e) => {
        const val = e.target.value;
        setDayVal(val);
        if (timerRef.current !== null) clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          const clean = val.trim();
          if (clean !== (policy.fechaCobro || '')) {
            onUpdatePolicy(policy.id, 'fechaCobro', clean);
          }
        }, 550);
      }}
      onBlur={() => commitDay(dayVal)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
      }}
      placeholder="--"
      className="w-12 text-center py-0.5 px-1 bg-white border border-slate-200 rounded text-[11px] text-slate-800 font-bold focus:ring-1 focus:ring-blue-900"
    />
  );
};

interface PolicyTableProps {
  policies: Policy[];
  sortColumn: keyof Policy | null;
  sortDirection: 'asc' | 'desc';
  onSort: (column: keyof Policy) => void;
  onUpdatePolicy: (id: number, field: keyof Policy, value: string) => void;
  onStartDeletePolicy: (policy: Policy) => void;
  onEditPolicy: (policy: Policy) => void;
  onDuplicatePolicy: (policy: Policy) => void;
  onOpenBitacora: (policy: Policy) => void;
  onOpenWhatsApp?: (policy: Policy) => void;
  activeRenewalMonth?: string;
  filterKey?: string;
}

export const PolicyTable: React.FC<PolicyTableProps> = ({
  policies,
  sortColumn,
  sortDirection,
  onSort,
  onUpdatePolicy,
  onStartDeletePolicy,
  onEditPolicy,
  onDuplicatePolicy,
  onOpenBitacora,
  onOpenWhatsApp,
  activeRenewalMonth,
  filterKey,
}) => {
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const bottomScrollRef = useRef<HTMLDivElement>(null);
  const topScrollRef = useRef<HTMLDivElement>(null);
  const tableWrapperRef = useRef<HTMLDivElement>(null);

  const [scrollWidth, setScrollWidth] = useState(0);
  const [clientWidth, setClientWidth] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [isTableInView, setIsTableInView] = useState(true);
  const [isBarMinimized, setIsBarMinimized] = useState(false);
  // Paginación para agilidad con carteras grandes
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterKey, pageSize]);

  const totalPages = Math.max(1, Math.ceil(policies.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedPolicies = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return policies.slice(start, start + pageSize);
  }, [policies, safePage, pageSize]);

  const handleGoToPage = (page: number) => {
    const clamped = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(clamped);
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // References for robust scroll coordination without cancellation loops
  const animationFrameRef = useRef<number | null>(null);
  const isAnimatingRef = useRef(false);
  const activeScrollerRef = useRef<'table' | 'bottom' | 'top' | null>(null);
  const syncTimeoutRef = useRef<number | null>(null);

  // Measure table dimensions
  const updateMetrics = useCallback(() => {
    if (tableContainerRef.current) {
      const sw = tableContainerRef.current.scrollWidth;
      const cw = tableContainerRef.current.clientWidth;
      const sl = tableContainerRef.current.scrollLeft;
      setScrollWidth(sw);
      setClientWidth(cw);
      setScrollLeft(sl);
    }
  }, []);

  useEffect(() => {
    updateMetrics();
    window.addEventListener('resize', updateMetrics);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setIsTableInView(entry.isIntersecting);
        });
      },
      { threshold: 0.05 }
    );

    if (tableWrapperRef.current) {
      observer.observe(tableWrapperRef.current);
    }

    return () => {
      window.removeEventListener('resize', updateMetrics);
      observer.disconnect();
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (syncTimeoutRef.current !== null) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, [updateMetrics, policies]);

  // Reliable custom smooth scrolling with easeInOutCubic that cannot be interrupted by scroll event echos
  const smoothScrollTo = useCallback((targetLeft: number, duration = 320) => {
    const container = tableContainerRef.current;
    if (!container) return;

    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    const clampedTarget = Math.max(0, Math.min(targetLeft, maxScroll));
    const startLeft = container.scrollLeft;
    const distance = clampedTarget - startLeft;

    if (Math.abs(distance) < 2) {
      container.scrollLeft = clampedTarget;
      if (bottomScrollRef.current) bottomScrollRef.current.scrollLeft = clampedTarget;
      if (topScrollRef.current) topScrollRef.current.scrollLeft = clampedTarget;
      setScrollLeft(clampedTarget);
      return;
    }

    isAnimatingRef.current = true;
    let startTime: number | null = null;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // easeInOutCubic
      const ease =
        progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;

      const current = Math.round(startLeft + distance * ease);

      if (tableContainerRef.current) tableContainerRef.current.scrollLeft = current;
      if (bottomScrollRef.current) bottomScrollRef.current.scrollLeft = current;
      if (topScrollRef.current) topScrollRef.current.scrollLeft = current;
      setScrollLeft(current);

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        animationFrameRef.current = null;
        // Small cooldown so browser event loop dispatches any pending scroll events without triggering feedback
        setTimeout(() => {
          isAnimatingRef.current = false;
        }, 50);
      }
    };

    animationFrameRef.current = requestAnimationFrame(animate);
  }, []);

  // Jump to specific columns dynamically taking into account the sticky columns width (~395px)
  const scrollToTarget = useCallback(
    (target: 'start' | 'datos' | 'ene' | 'jul' | 'end' | string) => {
      const container = tableContainerRef.current;
      if (!container) return;

      if (target === 'start') {
        smoothScrollTo(0);
        return;
      }

      if (target === 'end') {
        smoothScrollTo(container.scrollWidth);
        return;
      }

      let elementId = target;
      if (target === 'datos') elementId = 'th-asegurado';
      else if (target === 'telefono') elementId = 'th-telefono';
      else if (
        target === 'ene' ||
        target === 'sem1' ||
        target === '1er' ||
        target === 'ene-jun' ||
        target === 'dia' ||
        target === 'fechacobro' ||
        target === 'th-mes-ene'
      ) {
        // Al seleccionar Ene - Jun, visualizar desde "Día" (th-fechaCobro) inmediatamente tras las columnas fijas
        elementId = 'th-fechaCobro';
      } else if (target === 'jul' || target === 'sem2' || target === '2do' || target === 'julio') {
        elementId = 'th-mes-jul';
      } else if (target === 'dic' || target === 'diciembre') {
        elementId = 'th-mes-dic';
      } else if (target === 'bitacora') {
        elementId = 'th-bitacora';
      } else if (target.startsWith('0') || target.startsWith('1')) {
        const found = MONTH_LIST.find((m) => m.number === target || m.key === target);
        if (found) {
          elementId = found.key === 'ene' ? 'th-fechaCobro' : `th-mes-${found.key}`;
        }
      } else if (!elementId.startsWith('th-')) {
        const found = MONTH_LIST.find((m) => m.key === target || m.label.toLowerCase() === target.toLowerCase());
        if (found) {
          elementId = found.key === 'ene' ? 'th-fechaCobro' : `th-mes-${found.key}`;
        }
      }

      const targetEl = document.getElementById(elementId);
      if (targetEl) {
        const containerRect = container.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();
        const contratanteTh = document.getElementById('th-contratante');
        const stickyRight = contratanteTh
          ? contratanteTh.getBoundingClientRect().right
          : containerRect.left + 395;

        // Visual difference: targetEl's current left relative to stickyRight
        const diff = targetRect.left - stickyRight;
        const neededScrollLeft = Math.max(0, container.scrollLeft + diff);
        smoothScrollTo(neededScrollLeft);
      } else {
        // Fallback standard offsets if element not yet measured
        if (target === 'datos') smoothScrollTo(180);
        else if (target === 'ene' || target === 'sem1' || target === 'dia') smoothScrollTo(760);
        else if (target === 'jul' || target === 'sem2' || target === 'julio') smoothScrollTo(1480);
        else if (target === 'end') smoothScrollTo(container.scrollWidth);
      }
    },
    [smoothScrollTo]
  );

  // Auto-scroll when an active renewal month is chosen in filters
  useEffect(() => {
    if (activeRenewalMonth) {
      const monthObj = MONTH_LIST.find(
        (m) => m.number === activeRenewalMonth || m.key === activeRenewalMonth
      );
      if (monthObj) {
        const timer = setTimeout(() => {
          scrollToTarget(`th-mes-${monthObj.key}`);
        }, 80);
        return () => clearTimeout(timer);
      }
    }
  }, [activeRenewalMonth, scrollToTarget]);

  // User manual scrolling synchronization (dragging thumbs or trackpad)
  const handleScrollSync = (source: 'table' | 'bottom' | 'top') => {
    if (isAnimatingRef.current) return;
    if (activeScrollerRef.current && activeScrollerRef.current !== source) return;

    activeScrollerRef.current = source;
    const sourceEl =
      source === 'table'
        ? tableContainerRef.current
        : source === 'bottom'
        ? bottomScrollRef.current
        : topScrollRef.current;

    if (!sourceEl) return;
    const sl = sourceEl.scrollLeft;
    setScrollLeft(sl);

    if (source !== 'table' && tableContainerRef.current && Math.abs(tableContainerRef.current.scrollLeft - sl) > 2) {
      tableContainerRef.current.scrollLeft = sl;
    }
    if (source !== 'bottom' && bottomScrollRef.current && Math.abs(bottomScrollRef.current.scrollLeft - sl) > 2) {
      bottomScrollRef.current.scrollLeft = sl;
    }
    if (source !== 'top' && topScrollRef.current && Math.abs(topScrollRef.current.scrollLeft - sl) > 2) {
      topScrollRef.current.scrollLeft = sl;
    }

    if (syncTimeoutRef.current !== null) {
      window.clearTimeout(syncTimeoutRef.current);
    }
    syncTimeoutRef.current = window.setTimeout(() => {
      activeScrollerRef.current = null;
    }, 60);
  };

  const scrollStep = (direction: 'left' | 'right') => {
    if (tableContainerRef.current) {
      const delta = direction === 'left' ? -380 : 380;
      smoothScrollTo(tableContainerRef.current.scrollLeft + delta);
    }
  };

  // Convert vertical mouse wheel on scrollbar track to horizontal scroll
  const handleWheelOnScrollbar = (e: React.WheelEvent) => {
    if (tableContainerRef.current) {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const targetPos = tableContainerRef.current.scrollLeft + delta;
      tableContainerRef.current.scrollLeft = targetPos;
      if (bottomScrollRef.current) bottomScrollRef.current.scrollLeft = targetPos;
      if (topScrollRef.current) topScrollRef.current.scrollLeft = targetPos;
      setScrollLeft(targetPos);
    }
  };

  const hasOverflow = scrollWidth > clientWidth && clientWidth > 0;

  const getCurrentSection = () => {
    const container = tableContainerRef.current;
    if (!container) return { id: 'start', label: 'Datos Básicos (Póliza, Contratante)', color: 'text-sky-700' };

    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    if (maxScroll > 0 && scrollLeft >= maxScroll - 30) {
      return { id: 'end', label: 'Bitácora y Acciones', color: 'text-purple-700' };
    }

    const contratanteTh = document.getElementById('th-contratante');
    const stickyRight = contratanteTh ? contratanteTh.getBoundingClientRect().right : 0;

    const diaTh = document.getElementById('th-fechaCobro');
    const eneTh = document.getElementById('th-mes-ene');
    const julTh = document.getElementById('th-mes-jul');
    const bitacoraTh = document.getElementById('th-bitacora');

    if (bitacoraTh && stickyRight > 0) {
      const bitacoraRect = bitacoraTh.getBoundingClientRect();
      if (bitacoraRect.left <= stickyRight + 80) {
        return { id: 'end', label: 'Bitácora y Acciones', color: 'text-purple-700' };
      }
    }

    if (julTh && stickyRight > 0) {
      const julRect = julTh.getBoundingClientRect();
      if (julRect.left <= stickyRight + 120) {
        return { id: 'jul', label: 'Renovación: Jul - Dic (2do Semestre)', color: 'text-emerald-700' };
      }
    }

    if ((diaTh || eneTh) && stickyRight > 0) {
      const refRect = diaTh ? diaTh.getBoundingClientRect() : eneTh!.getBoundingClientRect();
      if (refRect.left <= stickyRight + 120) {
        return { id: 'ene', label: 'Renovación: Día + Ene - Jun (1er Semestre)', color: 'text-amber-700' };
      }
    }

    if (scrollLeft > 120) {
      return { id: 'datos', label: 'Datos Póliza (Plan, Forma, Estatus)', color: 'text-indigo-700' };
    }

    return { id: 'start', label: 'Datos Básicos (Póliza, Contratante)', color: 'text-sky-700' };
  };

  const renderSortIcon = (column: keyof Policy) => {
    if (sortColumn !== column) {
      return <ArrowUpDown className="w-3 h-3 opacity-40 ml-1 inline-block" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-amber-300 ml-1 inline-block" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-amber-300 ml-1 inline-block" />
    );
  };

  const getEstatusStyle = (estatus: string) => {
    switch (estatus) {
      case 'En Vigor':
        return 'bg-[#d4edda] text-[#155724] font-bold border-emerald-400';
      case 'Anulada':
        return 'bg-[#f8d7da] text-[#721c24] font-bold border-rose-400';
      case 'Prorrogado':
        return 'bg-[#fff3cd] text-[#856404] font-bold border-amber-400';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  return (
    <div ref={tableWrapperRef} className="flex flex-col relative">
      {/* Top synchronized horizontal scrollbar for quick access right above the table */}
      {hasOverflow && (
        <div className="bg-slate-100 border border-b-0 border-slate-200 px-3 py-1.5 rounded-t-xl flex items-center gap-2 select-none">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#003366] shrink-0">
            <MoveHorizontal className="w-3.5 h-3.5 text-blue-700" />
            <span className="hidden sm:inline">Desplazamiento horizontal:</span>
          </div>
          <button
            type="button"
            onClick={() => scrollStep('left')}
            className="p-1 hover:bg-slate-200 rounded text-slate-600 transition-colors cursor-pointer shrink-0"
            title="Desplazar a la izquierda"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <div
            ref={topScrollRef}
            onScroll={() => handleScrollSync('top')}
            className="flex-1 overflow-x-auto custom-table-scrollbar h-4"
          >
            <div style={{ width: `${scrollWidth}px`, height: '4px' }} />
          </div>
          <button
            type="button"
            onClick={() => scrollStep('right')}
            className="p-1 hover:bg-slate-200 rounded text-slate-600 transition-colors cursor-pointer shrink-0"
            title="Desplazar a la derecha"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Table Card */}
      <div className={`bg-white border border-slate-200 ${hasOverflow ? 'rounded-b-xl border-t-0' : 'rounded-xl'} shadow-xs overflow-hidden flex flex-col`}>
        <div
          ref={tableContainerRef}
          onScroll={() => handleScrollSync('table')}
          className="overflow-x-auto max-h-[75vh] relative custom-table-scrollbar"
        >
        <table className="w-full text-left text-xs border-separate border-spacing-0 whitespace-nowrap">
          <thead className="sticky top-0 z-20 bg-[#003366] text-white select-none shadow-xs">
            <tr>
              {/* Sticky Column 1: Clave Asesor */}
              <th
                id="th-clave"
                onClick={() => onSort('clave')}
                className="sticky left-0 z-30 bg-[#003366] py-3 px-3 cursor-pointer hover:bg-[#004080] border-b border-r border-[#002244] w-20 min-w-[75px]"
                title="Ordenar por Clave de Asesor"
              >
                <div className="flex items-center justify-between">
                  <span>Clave</span>
                  {renderSortIcon('clave')}
                </div>
              </th>

              {/* Sticky Column 2: Número Póliza */}
              <th
                id="th-poliza"
                onClick={() => onSort('poliza')}
                className="sticky left-[75px] z-30 bg-[#003366] py-3 px-3 cursor-pointer hover:bg-[#004080] border-b border-r border-[#002244] w-36 min-w-[130px]"
                title="Ordenar por Número de Póliza"
              >
                <div className="flex items-center justify-between">
                  <span>Núm. Póliza</span>
                  {renderSortIcon('poliza')}
                </div>
              </th>

              {/* Sticky Column 3: Contratante */}
              <th
                id="th-contratante"
                onClick={() => onSort('contratante')}
                className="sticky left-[205px] z-30 bg-[#003366] py-3 px-4 cursor-pointer hover:bg-[#004080] border-b border-r border-[#002244] w-56 min-w-[190px] shadow-[4px_0_6px_-2px_rgba(0,0,0,0.3)]"
                title="Ordenar por Contratante"
              >
                <div className="flex items-center justify-between">
                  <span>Contratante</span>
                  {renderSortIcon('contratante')}
                </div>
              </th>

              {/* Normal Header Columns */}
              <th
                id="th-asegurado"
                onClick={() => onSort('asegurado')}
                className="py-3 px-3.5 cursor-pointer hover:bg-[#004080] border-b border-r border-[#002244] min-w-[170px]"
              >
                <div className="flex items-center justify-between">
                  <span>Asegurada Principal</span>
                  {renderSortIcon('asegurado')}
                </div>
              </th>

              {/* Teléfono de Contacto */}
              <th
                id="th-telefono"
                onClick={() => onSort('telefono')}
                className="py-3 px-3.5 cursor-pointer hover:bg-[#004080] border-b border-r border-[#002244] min-w-[210px]"
                title="Teléfono de contacto con prefijo de país modificable"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-sky-300" />
                    <span>Teléfono</span>
                  </div>
                  {renderSortIcon('telefono')}
                </div>
              </th>

              <th
                id="th-plan"
                onClick={() => onSort('plan')}
                className="py-3 px-3.5 cursor-pointer hover:bg-[#004080] border-b border-r border-[#002244] min-w-[160px]"
              >
                <div className="flex items-center justify-between">
                  <span>Nombre del Plan</span>
                  {renderSortIcon('plan')}
                </div>
              </th>

              <th id="th-metodo" className="py-3 px-3 border-b border-r border-[#002244] min-w-[130px]">
                Método Pago
              </th>

              <th id="th-forma" className="py-3 px-3 border-b border-r border-[#002244] min-w-[105px]">
                Forma Pago
              </th>

              <th
                id="th-estatus"
                onClick={() => onSort('estatus')}
                className="py-3 px-3 cursor-pointer hover:bg-[#004080] border-b border-r border-[#002244] min-w-[125px]"
              >
                <div className="flex items-center justify-between">
                  <span>Estatus</span>
                  {renderSortIcon('estatus')}
                </div>
              </th>

              <th
                id="th-fecha"
                onClick={() => onSort('fecha')}
                className="py-3 px-3 cursor-pointer hover:bg-[#004080] border-b border-r border-[#002244] min-w-[105px]"
              >
                <div className="flex items-center justify-between">
                  <span>Emisión</span>
                  {renderSortIcon('fecha')}
                </div>
              </th>

              <th
                id="th-fechaCobro"
                onClick={() => onSort('fechaCobro')}
                className="py-3 px-2 cursor-pointer hover:bg-[#004080] border-b border-r border-[#002244] w-16 text-center"
                title="Día del mes en que se efectúa el cobro"
              >
                <div className="flex items-center justify-center">
                  <span>Día</span>
                  {renderSortIcon('fechaCobro')}
                </div>
              </th>

              {/* Month Columns: Ene to Dic */}
              {MONTH_LIST.map((m) => {
                const isSelectedRenewalMonth =
                  activeRenewalMonth === m.number || activeRenewalMonth === m.key;
                return (
                  <th
                    key={m.key}
                    id={`th-mes-${m.key}`}
                    onClick={() => onSort(m.key)}
                    className={`py-3 px-1.5 cursor-pointer border-b border-r border-[#002244] text-center w-24 min-w-[92px] transition-colors ${
                      isSelectedRenewalMonth
                        ? 'bg-amber-500 text-slate-950 font-black'
                        : 'hover:bg-[#004080]'
                    }`}
                    title={`Estado en ${m.label}`}
                  >
                    <div className="flex items-center justify-center">
                      <span>{m.label}</span>
                      {renderSortIcon(m.key)}
                    </div>
                  </th>
                );
              })}

              {/* Bitácora de Comentarios Column */}
              <th id="th-bitacora" className="py-3 px-3 border-b border-r border-[#002244] text-center min-w-[150px]">
                Bitácora Comentarios
              </th>

              {/* Registro de Quién Capturó */}
              <th id="th-registro" className="py-3 px-3 border-b border-r border-[#002244] text-center min-w-[130px]">
                Último Registro
              </th>

              <th id="th-acciones" className="py-3 px-3 border-b border-r border-[#002244] text-center w-28 min-w-[100px]">
                Acciones
              </th>

              {/* Trailing space buffer so any month in 2nd semester (Julio a Diciembre) can align right next to sticky columns on any monitor */}
              <th className="min-w-[420px] bg-[#003366] border-b border-[#002244]" aria-hidden="true" />
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200">
            {policies.length === 0 ? (
              <tr>
                <td colSpan={27} className="py-12 text-center text-slate-500 bg-slate-50">
                  <div className="max-w-md mx-auto">
                    <p className="text-base font-semibold text-slate-700 mb-1">
                      No se encontraron pólizas
                    </p>
                    <p className="text-xs text-slate-500">
                      Prueba modificando tus filtros de búsqueda o agrega una nueva póliza con el botón superior.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedPolicies.map((p, idx) => {
                const isEven = idx % 2 === 0;
                const rowBg = isEven ? 'bg-white' : 'bg-slate-50/50';

                // Number of comments in bitacora
                const commentCount =
                  (p.bitacora && p.bitacora.length) || (p.comentarios?.trim() ? 1 : 0);
                const latestComment =
                  (p.bitacora && p.bitacora[0]?.texto) || p.comentarios || 'Sin comentarios aún';

                return (
                  <tr key={p.id} className={`${rowBg} hover:bg-blue-50/40 transition-colors`}>
                    {/* Sticky Column 1: Clave */}
                    <td
                      className={`sticky left-0 z-10 ${
                        isEven ? 'bg-white' : 'bg-slate-50'
                      } px-3 py-2 font-mono font-medium text-slate-700 border-r border-slate-200 border-b`}
                    >
                      {p.clave}
                    </td>

                    {/* Sticky Column 2: Poliza */}
                    <td
                      className={`sticky left-[75px] z-10 ${
                        isEven ? 'bg-white' : 'bg-slate-50'
                      } px-3 py-2 font-mono font-bold text-blue-900 border-r border-slate-200 border-b`}
                    >
                      {p.poliza}
                    </td>

                    {/* Sticky Column 3: Contratante */}
                    <td
                      className={`sticky left-[205px] z-10 ${
                        isEven ? 'bg-white' : 'bg-slate-50'
                      } px-4 py-2 font-semibold text-slate-900 border-r border-slate-200 border-b truncate max-w-[210px] shadow-[4px_0_6px_-2px_rgba(0,0,0,0.1)]`}
                      title={p.contratante}
                    >
                      {p.contratante}
                    </td>

                    {/* Asegurado */}
                    <td
                      className="px-3.5 py-2 text-slate-700 border-r border-slate-200 border-b truncate max-w-[200px]"
                      title={p.asegurado}
                    >
                      {p.asegurado}
                    </td>

                    {/* Teléfono con modificador de prefijo de país */}
                    <td className="px-2.5 py-1.5 border-r border-slate-200 border-b">
                      <EditablePhoneCell
                        policy={p}
                        onUpdatePolicy={onUpdatePolicy}
                        onOpenWhatsApp={onOpenWhatsApp}
                      />
                    </td>

                    {/* Plan */}
                    <td className="px-3.5 py-2 text-slate-800 font-medium border-r border-slate-200 border-b">
                      {p.plan}
                    </td>

                    {/* Método de Pago */}
                    <td className="px-2 py-1.5 border-r border-slate-200 border-b">
                      <select
                        value={p.metodo}
                        onChange={(e) => onUpdatePolicy(p.id, 'metodo', e.target.value)}
                        className="w-full text-[11px] py-1 px-1.5 bg-white border border-slate-200 rounded text-slate-800 cursor-pointer focus:ring-1 focus:ring-blue-900"
                      >
                        {OPCIONES_METODO.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Forma de Pago */}
                    <td className="px-2 py-1.5 border-r border-slate-200 border-b">
                      <select
                        value={p.forma}
                        onChange={(e) => onUpdatePolicy(p.id, 'forma', e.target.value)}
                        className="w-full text-[11px] py-1 px-1.5 bg-white border border-slate-200 rounded text-slate-800 cursor-pointer focus:ring-1 focus:ring-blue-900"
                      >
                        {OPCIONES_FORMA.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Estatus */}
                    <td className="px-2 py-1.5 border-r border-slate-200 border-b">
                      <select
                        value={p.estatus}
                        onChange={(e) => onUpdatePolicy(p.id, 'estatus', e.target.value)}
                        className={`w-full text-[11px] py-1 px-1.5 rounded border ${getEstatusStyle(
                          p.estatus
                        )} cursor-pointer transition-colors`}
                      >
                        {OPCIONES_ESTATUS.map((st) => (
                          <option key={st} value={st} className="bg-white text-slate-800 font-normal">
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Fecha de Emisión */}
                    <td className="px-3 py-2 text-slate-600 font-mono text-[11px] border-r border-slate-200 border-b">
                      {p.fecha || '-'}
                    </td>

                    {/* Día de Cobro */}
                    <td className="px-1.5 py-1.5 border-r border-slate-200 border-b text-center">
                      <EditableDayCell policy={p} onUpdatePolicy={onUpdatePolicy} />
                    </td>

                    {/* 12 Month Selects */}
                    {MONTH_LIST.map((m) => {
                      const monthVal = (p[m.key] as string) || '';
                      const styleObj = getMonthColorStyles(monthVal);

                      return (
                        <td
                          key={m.key}
                          style={{
                            backgroundColor: styleObj.backgroundColor,
                          }}
                          className="px-1 py-1 border-r border-slate-200 border-b text-center transition-colors"
                        >
                          <select
                            value={monthVal}
                            onChange={(e) => onUpdatePolicy(p.id, m.key, e.target.value)}
                            style={{
                              backgroundColor: styleObj.backgroundColor,
                              color: styleObj.color,
                              borderColor: styleObj.borderColor,
                              fontWeight: styleObj.fontWeight || 'normal',
                            }}
                            className="w-full text-[10.5px] py-0.5 px-1 rounded border cursor-pointer transition-colors focus:ring-1 focus:ring-blue-900 text-center"
                          >
                            {OPCIONES_MES_ESTADO.map((opt) => {
                              // Specific styling for option list
                              let optionStyle: React.CSSProperties = {
                                backgroundColor: '#ffffff',
                                color: '#000000',
                              };
                              if (opt.value === 'No contesta') {
                                optionStyle = { backgroundColor: '#b85d19', color: '#ffffff' };
                              } else if (opt.value === 'Subsecuente') {
                                // Opción Subsecuente: sólo fondo con azul rey, sin texto
                                optionStyle = { backgroundColor: '#061a3d', color: '#061a3d' };
                              } else if (opt.value === 'Pagado') {
                                optionStyle = { backgroundColor: '#d4edda', color: '#155724' };
                              } else if (opt.value === 'Pendiente') {
                                optionStyle = { backgroundColor: '#fff3cd', color: '#856404' };
                              } else if (opt.value === 'Avisado') {
                                optionStyle = { backgroundColor: '#dcb3ea', color: '#000000' };
                              } else if (opt.value === 'No seguirá pagando') {
                                optionStyle = { backgroundColor: '#dc3545', color: '#ffffff' };
                              } else if (opt.value === '') {
                                optionStyle = { backgroundColor: '#ffffff', color: '#777777' };
                              }

                              return (
                                <option
                                  key={opt.value}
                                  value={opt.value}
                                  style={optionStyle}
                                  title={opt.value === 'Subsecuente' ? 'Subsecuente (Solo fondo azul)' : opt.label}
                                >
                                  {opt.value === 'Subsecuente'
                                    ? '\u00A0'
                                    : (opt.label || '—')}
                                </option>
                              );
                            })}
                          </select>
                        </td>
                      );
                    })}

                    {/* Bitácora de Comentarios (Boton con ventana emergente) */}
                    <td className="px-2 py-1.5 border-r border-slate-200 border-b text-center">
                      <button
                        type="button"
                        onClick={() => onOpenBitacora(p)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all shadow-2xs cursor-pointer ${
                          commentCount > 0
                            ? 'bg-blue-50 text-blue-900 hover:bg-blue-100 border border-blue-200'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                        }`}
                        title={`Bitácora: ${latestComment}`}
                      >
                        {commentCount > 0 ? (
                          <>
                            <MessageSquare className="w-3.5 h-3.5 text-blue-700" />
                            <span>Bitácora ({commentCount})</span>
                          </>
                        ) : (
                          <>
                            <MessageSquarePlus className="w-3.5 h-3.5 text-slate-500" />
                            <span>+ Bitácora</span>
                          </>
                        )}
                      </button>
                    </td>

                    {/* Último Registro / Quién Capturó */}
                    <td className="px-2 py-1.5 border-r border-slate-200 border-b text-center">
                      <div className="flex flex-col items-center justify-center text-[10.5px]">
                        <span className="font-semibold text-slate-700 truncate max-w-[120px]" title={p.updatedBy || 'Sin registrar'}>
                          {p.updatedBy || 'Inicial'}
                        </span>
                        {p.updatedAt && (
                          <span className="text-slate-400 font-mono text-[9.5px]">
                            {p.updatedAt}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Acciones */}
                    <td className="px-2 py-1.5 border-b border-slate-200 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditPolicy(p)}
                          className="p-1 text-slate-500 hover:text-blue-900 hover:bg-blue-50 rounded transition-colors cursor-pointer"
                          title="Editar póliza completa"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicatePolicy(p)}
                          className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                          title="Duplicar registro"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onStartDeletePolicy(p)}
                          className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                          title="Eliminar póliza (requiere doble confirmación)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                    {/* Trailing spacer cell matching header */}
                    <td className="min-w-[420px] bg-transparent border-b border-slate-100" aria-hidden="true" />
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
{/* Barra de Paginación */}
      {policies.length > 0 && (
        <div className="bg-white border-t border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-3 flex-wrap">
            <span>
              Mostrando{' '}
              <strong className="text-slate-900">
                {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, policies.length)}
              </strong>{' '}
              de <strong className="text-slate-900">{policies.length}</strong> pólizas
            </span>
            <label className="inline-flex items-center gap-1.5">
              <span>Ver:</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="py-1 px-2 bg-slate-50 border border-slate-300 rounded text-xs font-semibold text-slate-800 cursor-pointer focus:ring-1 focus:ring-blue-900"
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </label>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleGoToPage(safePage - 1)}
              disabled={safePage <= 1}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Anterior</span>
            </button>
            <span className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 font-bold text-[#003366]">
              Página {safePage} de {totalPages}
            </span>
            <button
              type="button"
              onClick={() => handleGoToPage(safePage + 1)}
              disabled={safePage >= totalPages}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <span>Siguiente</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
      {/* Table Footer Status / Legend with all new color codes */}
      <div className="bg-slate-50 border-t border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-bold text-slate-800">Leyenda de Estados:</span>

          {/* Sin selección */}
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-white text-slate-600 font-medium border border-slate-300">
            En blanco (sin selección)
          </span>

          {/* Pagado */}
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-[#d4edda] text-[#155724] font-semibold border border-emerald-300">
            Pagado
          </span>

          {/* Pendiente */}
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-[#fff3cd] text-[#856404] font-semibold border border-amber-300">
            Pendiente
          </span>

          {/* Avisado */}
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-[#dcb3ea] text-black font-semibold border border-purple-300">
            Avisado
          </span>

          {/* No contesta (Color Cobre) */}
          <span
            style={{ backgroundColor: '#b85d19' }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-white font-semibold shadow-2xs"
          >
            No contesta (Cobre)
          </span>

          {/* Subsecuente (Solo fondo azul sin texto) */}
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-50 border border-slate-200">
            <span
              style={{ backgroundColor: '#061a3d' }}
              className="w-5 h-3.5 inline-block rounded border border-[#061a3d] shadow-2xs"
            />
            <span className="text-slate-700 font-semibold">Subsecuente (Solo fondo azul)</span>
          </span>

          {/* No seguirá pagando */}
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-[#dc3545] text-white font-semibold">
            No seguirá pagando
          </span>
        </div>

        <div className="text-slate-500 text-[11px]">
          Haz clic en <strong>Bitácora</strong> para registrar, consultar o editar comentarios históricos.
        </div>
      </div>
    </div>

      {/* Persistent Horizontal Scrollbar at bottom of viewport */}
      {hasOverflow && isTableInView && (
        !isBarMinimized ? (
          <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t-2 border-[#003366] shadow-[0_-8px_30px_rgba(0,0,0,0.2)] transition-all px-3 py-2 sm:px-6 select-none animate-in fade-in slide-in-from-bottom-2">
            <div className="max-w-7xl mx-auto flex flex-col gap-1.5">
              {/* Quick section jumps & indicator */}
              <div className="flex items-center justify-between gap-2 text-xs flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-bold text-[#003366] flex items-center gap-1 shrink-0 mr-1">
                    <MoveHorizontal className="w-4 h-4 text-blue-600 animate-pulse" />
                    <span className="hidden sm:inline">Desplazar a:</span>
                  </span>

                  <button
                    type="button"
                    onClick={() => scrollToTarget('start')}
                    className={`px-2.5 py-1 rounded-md font-semibold text-xs transition-all cursor-pointer border shadow-2xs active:scale-95 ${
                      getCurrentSection().id === 'start'
                        ? 'bg-[#003366] text-white border-[#002244] ring-2 ring-blue-400 font-bold'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                    }`}
                    title="Ir a inicio de la tabla: Clave, Núm. Póliza y Contratante"
                  >
                    ⏮ Póliza / Cliente
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToTarget('datos')}
                    className={`px-2.5 py-1 rounded-md font-semibold text-xs transition-all cursor-pointer border shadow-2xs active:scale-95 ${
                      getCurrentSection().id === 'datos'
                        ? 'bg-[#003366] text-white border-[#002244] ring-2 ring-blue-400 font-bold'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                    }`}
                    title="Ir a columnas de Asegurada, Plan, Forma de Pago y Estatus"
                  >
                    📋 Datos Póliza
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToTarget('ene')}
                    className={`px-2.5 py-1 rounded-md font-semibold text-xs transition-all cursor-pointer border shadow-2xs active:scale-95 ${
                      getCurrentSection().id === 'ene'
                        ? 'bg-[#003366] text-white border-[#002244] ring-2 ring-blue-400 font-bold'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                    }`}
                    title="Ir a columna Día y meses de Enero a Junio (Primer Semestre)"
                  >
                    📅 Ene - Jun (1er Sem)
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToTarget('jul')}
                    className={`px-2.5 py-1 rounded-md font-semibold text-xs transition-all cursor-pointer border shadow-2xs active:scale-95 ${
                      getCurrentSection().id === 'jul'
                        ? 'bg-[#003366] text-white border-[#002244] ring-2 ring-blue-400 font-bold'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                    }`}
                    title="Ir a los meses de Julio a Diciembre (Segundo Semestre)"
                  >
                    📅 Jul - Dic (2do Sem)
                  </button>

                  {/* Direct Month Shortcuts: Jul to Dic */}
                  <div className="hidden sm:inline-flex items-center gap-0.5 bg-slate-200/90 p-0.5 rounded-md border border-slate-300">
                    {MONTH_LIST.slice(6).map((m) => {
                      const isCurrentActive =
                        activeRenewalMonth === m.number || activeRenewalMonth === m.key;
                      return (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => scrollToTarget(`th-mes-${m.key}`)}
                          className={`px-1.5 py-0.5 text-[11px] rounded font-semibold transition-all cursor-pointer ${
                            isCurrentActive
                              ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                              : 'text-slate-700 hover:bg-white hover:text-blue-900'
                          }`}
                          title={`Desplazar directamente a columna de ${m.label} (${m.number})`}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => scrollToTarget('end')}
                    className={`px-2.5 py-1 rounded-md font-semibold text-xs transition-all cursor-pointer border shadow-2xs active:scale-95 ${
                      getCurrentSection().id === 'end'
                        ? 'bg-[#003366] text-white border-[#002244] ring-2 ring-blue-400 font-bold'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                    }`}
                    title="Ir al final: Bitácora de comentarios y botones de acción"
                  >
                    📝 Bitácora / Acciones ⏭
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="hidden md:inline-flex items-center text-[11px] font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded border border-slate-200">
                    <span className="w-2 h-2 rounded-full bg-blue-600 inline-block mr-1.5" />
                    {getCurrentSection().label}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsBarMinimized(true)}
                    className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                    title="Minimizar barra inferior"
                  >
                    <Minimize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* The Synchronized Real Scrollbar Track with Stepper Buttons */}
              <div className="flex items-center gap-2 w-full">
                <button
                  type="button"
                  onClick={() => scrollStep('left')}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-[#003366] hover:text-white text-slate-700 border border-slate-300 transition-colors cursor-pointer shrink-0 flex items-center gap-1 text-xs font-semibold shadow-2xs active:scale-95"
                  title="Mover hacia la izquierda"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">Izquierda</span>
                </button>

                <div
                  ref={bottomScrollRef}
                  onScroll={() => handleScrollSync('bottom')}
                  onWheel={handleWheelOnScrollbar}
                  className="flex-1 overflow-x-auto custom-table-scrollbar py-0.5 bg-slate-100 rounded-lg px-1.5 border border-slate-300"
                  title="Arrastra esta barra o usa la rueda del ratón para desplazarte rápidamente"
                >
                  <div style={{ width: `${scrollWidth}px`, height: '12px' }} />
                </div>

                <button
                  type="button"
                  onClick={() => scrollStep('right')}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-[#003366] hover:text-white text-slate-700 border border-slate-300 transition-colors cursor-pointer shrink-0 flex items-center gap-1 text-xs font-semibold shadow-2xs active:scale-95"
                  title="Mover hacia la derecha"
                >
                  <span className="hidden sm:inline">Derecha</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="fixed bottom-4 right-5 z-40 animate-in fade-in">
            <button
              type="button"
              onClick={() => setIsBarMinimized(false)}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-[#003366] hover:bg-[#004080] text-white text-xs font-bold rounded-xl shadow-2xl border-2 border-sky-400 cursor-pointer transition-transform hover:scale-105"
              title="Mostrar barra de desplazamiento horizontal"
            >
              <MoveHorizontal className="w-4 h-4 text-sky-300 animate-pulse" />
              <span>Barra de Desplazamiento</span>
              <Maximize2 className="w-3.5 h-3.5 text-slate-300 ml-1" />
            </button>
          </div>
        )
      )}
    </div>
  );
};
