import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { MonitorDown, CheckCircle, X, HelpCircle, Laptop } from 'lucide-react';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // If already installed and running standalone, show clean badge
  if (isInstalled) {
    return (
      <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
        <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
        <span>App Instalada</span>
      </div>
    );
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const success = await install();
      if (!success) {
        setShowGuide(true);
      }
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md bg-sky-700 hover:bg-sky-800 text-white shadow-xs transition-colors cursor-pointer"
        title="Instalar Cartera de Clientes como aplicación de escritorio en Windows"
      >
        <img src="/icon.svg" className="w-4 h-4 rounded-xs shrink-0" alt="" />
        <span>Instalar en Windows</span>
      </button>

      {/* Guide Modal for Windows Installation */}
      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden">
            <div className="bg-[#002b49] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img src="/icon.svg" className="w-6 h-6 rounded-md shadow-xs shrink-0" alt="Ícono Dinero CarteraMMC" />
                <h3 className="font-bold text-base">Instalar Cartera de Clientes en Windows</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="text-slate-300 hover:text-white p-1 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-slate-700 text-xs sm:text-sm leading-relaxed">
              <p>
                Puedes instalar esta aplicación directamente en tu computadora con Windows (mediante{' '}
                <strong>Google Chrome</strong> o <strong>Microsoft Edge</strong>). Funcionará como un
                programa nativo independiente con acceso directo en tu Escritorio y Menú Inicio.
              </p>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-blue-900 text-white flex items-center justify-center text-xs font-bold shrink-0">
                    1
                  </span>
                  <div>
                    <strong className="text-slate-900 block font-semibold">
                      Desde la barra de direcciones del navegador:
                    </strong>
                    <span>
                      En la parte superior derecha de la barra de direcciones (donde escribes la URL),
                      haz clic en el ícono de <strong>Instalar CarteraMMC</strong>{' '}
                      <span className="text-slate-400">(ícono de monitor con flecha hacia abajo)</span>.
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-blue-900 text-white flex items-center justify-center text-xs font-bold shrink-0">
                    2
                  </span>
                  <div>
                    <strong className="text-slate-900 block font-semibold">
                      O desde el menú de 3 puntos (⋮):
                    </strong>
                    <span>
                      Haz clic en los <strong>3 puntos ⋮</strong> en la esquina superior derecha de
                      Chrome/Edge &rarr; <strong>Guardar y compartir</strong> (o Transmitir, guardar y compartir) &rarr;{' '}
                      <strong>Instalar esta página como aplicación</strong> o <strong>Instalar CarteraMMC</strong>.
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-emerald-700 text-white flex items-center justify-center text-xs font-bold shrink-0">
                    3
                  </span>
                  <div>
                    <strong className="text-emerald-900 block font-semibold">¡Listo!</strong>
                    <span>
                      Se abrirá automáticamente en su propia ventana sin barras del navegador y se
                      anclará a tu barra de tareas y Escritorio de Windows.
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-500 italic">
                * Todos los datos que captures se guardan de forma local en tu computadora.
              </p>
            </div>

            <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 bg-blue-950 hover:bg-blue-900 text-white text-xs font-bold rounded-md transition-colors"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
