import React, { useState, useEffect } from 'react';
import { CalendarSync, AlertTriangle, X, CheckCheck } from 'lucide-react';

interface ResetMonthsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmReset: () => void;
  totalPolicies: number;
}

export const ResetMonthsModal: React.FC<ResetMonthsModalProps> = ({
  isOpen,
  onClose,
  onConfirmReset,
  totalPolicies,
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
    onConfirmReset();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-blue-950 text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarSync className="w-5 h-5 text-sky-400" />
            <h3 className="font-bold text-sm sm:text-base">
              {step === 1 ? 'Reiniciar Meses para Nuevo Ciclo Anual' : '⚠️ Segunda Confirmación Requerida'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-blue-300 hover:text-white p-1 rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {step === 1 ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-800">
                Esta acción colocará los <strong>12 meses (Ene a Dic)</strong> de todas las{' '}
                <strong className="text-blue-900 font-bold">{totalPolicies} pólizas</strong> en estado{' '}
                <span className="inline-block px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold border border-slate-200">
                  sin selección (en blanco)
                </span>
                .
              </p>
              <p className="text-xs text-slate-600">
                Está diseñada para preparar la cartera para un nuevo año de seguimiento de cobranza,
                conservando todos los datos de pólizas, contratantes y bitácora de comentarios intactos.
              </p>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2.5 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Se requerirá una <strong>segunda confirmación</strong> antes de aplicar el reinicio
                  de meses.
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-3.5 bg-rose-50 border border-rose-300 rounded-lg flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-rose-950">
                    Paso 2 de 2: Confirmación Definitiva
                  </h4>
                  <p className="text-xs text-rose-800 mt-1 leading-relaxed">
                    ¿Estás totalmente seguro de reiniciar a <strong>sin selección</strong> las celdas
                    de enero a diciembre de las <strong>{totalPolicies} pólizas</strong> actuales?
                    Los estados previos del año quedarán en blanco.
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-500 italic">
                (Nota: Recuerda que puedes descargar un respaldo con el botón "Exportar CSV" antes si
                deseas archivar el año anterior).
              </p>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </button>

            {step === 1 ? (
              <button
                type="button"
                onClick={handleFirstStep}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold rounded-md shadow-xs transition-colors cursor-pointer"
              >
                Continuar a confirmación
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinalConfirm}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-950 hover:bg-blue-900 text-sky-300 border border-sky-400 text-xs font-bold rounded-md shadow-xs transition-colors cursor-pointer"
              >
                <CheckCheck className="w-4 h-4 text-sky-400" />
                Sí, Reiniciar Meses Definitivamente
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
