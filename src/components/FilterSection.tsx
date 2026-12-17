import React from 'react';
import { Search, X, Filter } from 'lucide-react';
import { OPCIONES_PLAN, OPCIONES_FORMA, OPCIONES_ESTATUS, MONTH_LIST } from '../types/policy';

interface FilterSectionProps {
  searchText: string;
  onSearchTextChange: (val: string) => void;
  selectedClave: string;
  onClaveChange: (val: string) => void;
  availableClaves: string[];
  selectedPlan: string;
  onPlanChange: (val: string) => void;
  selectedForma: string;
  onFormaChange: (val: string) => void;
  selectedEstatus: string;
  onEstatusChange: (val: string) => void;
  selectedMesRenovacion: string;
  onMesRenovacionChange: (val: string) => void;
  onResetFilters: () => void;
  totalFiltered: number;
  totalAll: number;
}

export const FilterSection: React.FC<FilterSectionProps> = ({
  searchText,
  onSearchTextChange,
  selectedClave,
  onClaveChange,
  availableClaves,
  selectedPlan,
  onPlanChange,
  selectedForma,
  onFormaChange,
  selectedEstatus,
  onEstatusChange,
  selectedMesRenovacion,
  onMesRenovacionChange,
  onResetFilters,
  totalFiltered,
  totalAll,
}) => {
  const hasActiveFilters =
    Boolean(searchText) ||
    Boolean(selectedClave) ||
    Boolean(selectedPlan) ||
    Boolean(selectedForma) ||
    Boolean(selectedEstatus) ||
    Boolean(selectedMesRenovacion);

  return (
    <div className="bg-slate-100/90 border border-slate-200 rounded-xl p-4 sm:p-5 mb-5 shadow-2xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-3 border-b border-slate-200 gap-2">
        <div className="flex items-center gap-2 text-slate-800 font-bold text-sm sm:text-base">
          <Filter className="w-4 h-4 text-blue-900" />
          <span>Filtros y Búsqueda de Cartera</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
          <span>
            Mostrando <strong className="text-blue-900">{totalFiltered}</strong> de {totalAll} pólizas
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-800 font-semibold ml-2 underline cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        {/* Search Input */}
        <div className="flex flex-col">
          <label className="text-[11px] font-bold text-slate-600 uppercase mb-1">
            Buscar (Nombre / Póliza)
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => onSearchTextChange(e.target.value)}
              placeholder="Ej. GM0000 o Juan"
              className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-900 focus:border-transparent transition-all"
            />
          </div>
        </div>

        {/* Clave de Asesor Filter (Nuevo requerimiento) */}
        <div className="flex flex-col">
          <label className="text-[11px] font-bold text-slate-600 uppercase mb-1">
            Clave de Asesor
          </label>
          <select
            value={selectedClave}
            onChange={(e) => onClaveChange(e.target.value)}
            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs sm:text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900 cursor-pointer font-mono"
          >
            <option value="">Todas las claves</option>
            {availableClaves.map((clave) => (
              <option key={clave} value={clave}>
                {clave}
              </option>
            ))}
          </select>
        </div>

        {/* Plan Filter */}
        <div className="flex flex-col">
          <label className="text-[11px] font-bold text-slate-600 uppercase mb-1">
            Nombre del Plan
          </label>
          <select
            value={selectedPlan}
            onChange={(e) => onPlanChange(e.target.value)}
            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs sm:text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900 cursor-pointer"
          >
            <option value="">Todos los planes</option>
            {OPCIONES_PLAN.map((plan) => (
              <option key={plan} value={plan}>
                {plan}
              </option>
            ))}
          </select>
        </div>

        {/* Payment Form Filter */}
        <div className="flex flex-col">
          <label className="text-[11px] font-bold text-slate-600 uppercase mb-1">
            Forma de Pago
          </label>
          <select
            value={selectedForma}
            onChange={(e) => onFormaChange(e.target.value)}
            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs sm:text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900 cursor-pointer"
          >
            <option value="">Todas las formas</option>
            {OPCIONES_FORMA.map((forma) => (
              <option key={forma} value={forma}>
                {forma}
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div className="flex flex-col">
          <label className="text-[11px] font-bold text-slate-600 uppercase mb-1">
            Estatus
          </label>
          <select
            value={selectedEstatus}
            onChange={(e) => onEstatusChange(e.target.value)}
            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs sm:text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900 cursor-pointer"
          >
            <option value="">Todos los estatus</option>
            {OPCIONES_ESTATUS.map((estatus) => (
              <option key={estatus} value={estatus}>
                {estatus}
              </option>
            ))}
          </select>
        </div>

        {/* Renewal Month Filter */}
        <div className="flex flex-col">
          <label className="text-[11px] font-bold text-slate-600 uppercase mb-1">
            Renovación (Mes)
          </label>
          <div className="flex items-center gap-1">
            <select
              value={selectedMesRenovacion}
              onChange={(e) => onMesRenovacionChange(e.target.value)}
              className="flex-1 px-2 py-1.5 bg-white border border-slate-300 rounded-md text-xs sm:text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900 cursor-pointer"
            >
              <option value="">Todos...</option>
              {MONTH_LIST.map((m) => (
                <option key={m.number} value={m.number}>
                  {m.number} - {m.label}
                </option>
              ))}
            </select>
            {selectedMesRenovacion && (
              <button
                type="button"
                onClick={() => onMesRenovacionChange('')}
                className="px-2 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-md transition-colors"
                title="Limpiar mes"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
