import React from 'react';
import { X, FileCode, AlertCircle, ArrowRight, RefreshCw, PlusCircle } from 'lucide-react';
import { Policy } from '../types/policy';

interface ImportJSONModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileName: string;
  importedPolicies: Policy[];
  existingCount: number;
  onConfirmImport: (policies: Policy[], mode: 'replace' | 'append') => void;
}

export const ImportJSONModal: React.FC<ImportJSONModalProps> = ({
  isOpen,
  onClose,
  fileName,
  importedPolicies,
  existingCount,
  onConfirmImport,
}) => {
  if (!isOpen) return null;

  const previewList = importedPolicies.slice(0, 4);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-indigo-900 via-blue-900 to-[#002b49] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/10 rounded-lg">
              <FileCode className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold leading-tight">
                Importar Base de Datos (.JSON)
              </h2>
              <p className="text-xs text-indigo-200">
                Archivo: <span className="font-semibold text-white">{fileName}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-indigo-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4">
          <div className="flex items-center justify-between p-3.5 bg-indigo-50 border border-indigo-100 rounded-xl text-indigo-950">
            <div>
              <span className="text-xs font-semibold text-indigo-700 block">
                Pólizas detectadas en el JSON
              </span>
              <span className="text-2xl font-black text-indigo-950">
                {importedPolicies.length} registros
              </span>
            </div>
            {existingCount > 0 && (
              <div className="text-right">
                <span className="text-xs font-semibold text-slate-500 block">
                  Cartera actual en nube
                </span>
                <span className="text-lg font-bold text-slate-700">
                  {existingCount} pólizas
                </span>
              </div>
            )}
          </div>

          {/* Preview of first records */}
          <div>
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <span>Vista previa de pólizas encontradas</span>
              <span className="text-[10px] font-normal text-slate-400">
                (primeros {previewList.length} de {importedPolicies.length})
              </span>
            </h3>
            <div className="border border-slate-200 rounded-lg overflow-hidden divide-y divide-slate-100 text-xs">
              {previewList.map((p, idx) => (
                <div key={idx} className="p-2.5 bg-slate-50/50 hover:bg-white flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">
                      {p.poliza || 'S/N'} &bull; {p.contratante}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {p.plan || 'Plan General'} &bull; Clave: {p.clave || 'S/C'} &bull; {p.forma}
                    </div>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-900">
                    {p.estatus || 'En Vigor'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Instructions and selection */}
          {existingCount > 0 ? (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold mb-0.5">¿Cómo deseas importar estos datos?</p>
                <p className="text-amber-800 text-[11.5px]">
                  Puedes <strong>reemplazar</strong> toda la cartera existente con este archivo o <strong>agregar</strong> los nuevos registros sumándolos a las pólizas que ya tienes.
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              La cartera está actualmente vacía. Los datos del archivo JSON se sincronizarán directamente en la nube.
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            Cancelar
          </button>

          {existingCount > 0 && (
            <button
              type="button"
              onClick={() => onConfirmImport(importedPolicies, 'append')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-blue-900 hover:bg-blue-950 text-white shadow-xs transition-colors cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Agregar a Cartera ({existingCount} + {importedPolicies.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onConfirmImport(importedPolicies, 'replace')}
            className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg transition-colors shadow-xs cursor-pointer ${
              existingCount > 0
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            }`}
          >
            <RefreshCw className="w-4 h-4" />
            <span>
              {existingCount > 0
                ? 'Reemplazar Cartera Completa'
                : 'Importar y Guardar en la Nube'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
