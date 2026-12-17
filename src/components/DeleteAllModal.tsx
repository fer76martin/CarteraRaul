import React, { useState, useEffect } from 'react';
import { AlertOctagon, Trash2, X, ShieldAlert, AlertTriangle } from 'lucide-react';

interface DeleteAllModalProps {
  isOpen: boolean;
  totalPolicies: number;
  onClose: () => void;
  onConfirmDeleteAll: () => void;
}

export const DeleteAllModal: React.FC<DeleteAllModalProps> = ({
  isOpen,
  totalPolicies,
  onClose,
  onConfirmDeleteAll,
}) => {
  const [step, setStep] = useState<1 | 2>(1);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFirstStep = () => {
    setStep(2);
  };

  const handleFinalConfirm = () => {
    onConfirmDeleteAll();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-rose-950 text-white px-5 py-4 flex items-center justify-between border-b border-rose-900">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-rose-400" />
            <h3 className="font-bold text-sm sm:text-base">
              {step === 1
                ? 'Vaciar Cartera: Eliminar Todos los Registros'
                : '⚠️ Segunda Confirmación Obligatoria'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-rose-300 hover:text-white p-1 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {step === 1 ? (
            <div className="space-y-3">
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3">
                <AlertOctagon className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                <div className="text-xs text-rose-900 leading-relaxed">
                  <strong className="block text-sm font-bold text-rose-950 mb-1">
                    ¿Deseas eliminar todos los registros de la cartera?
                  </strong>
                  Se borrarán de forma masiva las <strong>{totalPolicies} pólizas</strong> activas,
                  incluyendo toda la cobranza mensual y sus bitácoras históricas.
                </div>
              </div>

              <p className="text-xs text-slate-600">
                Si solo deseas respaldar la información antes de limpiar la base de datos, puedes
                hacer clic en <strong>Cancelar</strong> y presionar el botón <strong>"Exportar CSV"</strong>.
              </p>

              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Se requerirá una segunda confirmación para proceder con el vaciado total.</span>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-4 bg-rose-100 border-2 border-rose-400 rounded-xl space-y-2 text-rose-950">
                <div className="flex items-center gap-2 font-black text-sm text-rose-900">
                  <AlertTriangle className="w-5 h-5 text-rose-700" />
                  <span>Paso 2 de 2: Confirmación Definitiva</span>
                </div>
                <p className="text-xs leading-relaxed font-medium">
                  Estás a punto de borrar <strong>definitivamente y sin posibilidad de recuperación</strong>{' '}
                  todos los {totalPolicies} registros de tu cartera de clientes.
                </p>
                <p className="text-xs text-rose-800 italic">
                  La cartera quedará completamente en blanco (0 pólizas).
                </p>
              </div>
            </div>
          )}

          {/* Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancelar
            </button>

            {step === 1 ? (
              <button
                type="button"
                onClick={handleFirstStep}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold rounded-md shadow-xs transition-colors cursor-pointer"
              >
                Continuar a confirmación final
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinalConfirm}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-rose-900 hover:bg-black text-white text-xs font-bold rounded-md shadow-sm transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4 text-rose-300" />
                Sí, Vaciar Cartera Definitivamente
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
