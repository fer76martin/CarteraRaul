import React, { useState, useEffect } from 'react';
import { AlertTriangle, Trash2, X, ShieldAlert } from 'lucide-react';
import { Policy } from '../types/policy';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  policy: Policy | null;
  onClose: () => void;
  onConfirmDelete: (id: number) => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  policy,
  onClose,
  onConfirmDelete,
}) => {
  const [step, setStep] = useState<1 | 2>(1);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
    }
  }, [isOpen]);

  if (!isOpen || !policy) return null;

  const handleFirstStep = () => {
    setStep(2);
  };

  const handleFinalConfirm = () => {
    onConfirmDelete(policy.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-rose-900 text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-300" />
            <h3 className="font-bold text-sm sm:text-base">
              {step === 1 ? 'Eliminar Registro de Póliza' : '⚠️ Segunda Confirmación Requerida'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-rose-200 hover:text-white p-1 rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {step === 1 ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-700">
                ¿Estás seguro de que deseas eliminar la póliza{' '}
                <strong className="text-slate-900 font-mono font-bold">{policy.poliza}</strong>?
              </p>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs space-y-1 text-slate-600">
                <p>
                  <strong className="text-slate-800">Contratante:</strong> {policy.contratante}
                </p>
                <p>
                  <strong className="text-slate-800">Asegurado:</strong> {policy.asegurado}
                </p>
                {policy.telefono && (
                  <p>
                    <strong className="text-slate-800">Teléfono:</strong>{' '}
                    <span className="font-mono text-slate-700">{policy.prefijoTelefono || '+52'} {policy.telefono}</span>
                  </p>
                )}
                <p>
                  <strong className="text-slate-800">Plan:</strong> {policy.plan}
                </p>
                <p>
                  <strong className="text-slate-800">Estatus:</strong> {policy.estatus}
                </p>
              </div>

              <p className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded border border-amber-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                Se te solicitará una segunda confirmación para proceder con el borrado.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-rose-900">
                    Paso 2 de 2: Confirmación Definitiva
                  </h4>
                  <p className="text-xs text-rose-700 mt-1">
                    Esta acción eliminará de forma <strong>irreversible</strong> la póliza{' '}
                    <span className="font-mono font-bold text-rose-950">{policy.poliza}</span> y
                    todo su historial de cobranza y bitácora.
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-500 italic">
                ¿Realmente deseas eliminar este registro permanentemente de la cartera?
              </p>
            </div>
          )}

          {/* Footer buttons */}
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
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-md shadow-xs transition-colors cursor-pointer"
              >
                Continuar a confirmación
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinalConfirm}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold rounded-md shadow-xs transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Confirmar Eliminación Definitiva
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
