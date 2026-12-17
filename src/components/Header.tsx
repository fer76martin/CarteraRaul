import React, { useRef } from 'react';
import {
  Upload,
  Download,
  Plus,
  CalendarSync,
  Trash2,
  CloudCheck,
  FileCode,
  KeyRound,
  LogOut,
  Crown,
  User as UserIcon,
  RefreshCw,
  BarChart3,
  Table2,
} from 'lucide-react';
import { LogoMMC } from './LogoMMC';
import { PWAInstallButton } from './PWAInstallButton';
import { AppUser } from '../types/user';

export type AppModule = 'cartera' | 'analytics';

interface HeaderProps {
  activeModule: AppModule;
  onChangeModule: (mod: AppModule) => void;
  loggedInUser: AppUser;
  onOpenUserManagement: () => void;
  onLogout: () => void;
  isCloudConnected: boolean;
  hasPendingWrites?: boolean;
  isSyncing?: boolean;
  onForceSync?: () => void;
  onOpenAddModal: () => void;
  onImportCSV: (file: File) => void;
  onImportJSON: (file: File) => void;
  onExportCSV: () => void;
  onExportJSON: () => void;
  onOpenResetMonthsModal: () => void;
  onOpenDeleteAllModal: () => void;
  totalPolicies: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeModule,
  onChangeModule,
  loggedInUser,
  onOpenUserManagement,
  onLogout,
  isCloudConnected,
  hasPendingWrites = false,
  isSyncing = false,
  onForceSync,
  onOpenAddModal,
  onImportCSV,
  onImportJSON,
  onExportCSV,
  onExportJSON,
  onOpenResetMonthsModal,
  onOpenDeleteAllModal,
  totalPolicies,
}) => {
  const csvInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const handleCSVChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportCSV(file);
      e.target.value = '';
    }
  };

  const handleJSONChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJSON(file);
      e.target.value = '';
    }
  };

  const isMaster = loggedInUser.role === 'master';

  return (
    <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 shadow-xs sticky top-0 z-30">
      <div className="max-w-7xl mx-auto flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        {/* Brand Area: Logo + App Title + Cloud Indicator */}
        <div className="flex items-center flex-wrap gap-4">
          <div className="py-1 px-1 bg-white rounded-lg">
            <LogoMMC className="h-10 sm:h-12 w-auto" allowCustomUpload={true} />
          </div>

          <div className="border-l border-slate-300 pl-4 py-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-[#002b49] tracking-tight leading-tight">
                Cartera de Clientes
              </h1>

              {/* Clickable Cloud Sync Status Badge */}
              <button
                type="button"
                onClick={onForceSync}
                disabled={isSyncing}
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                  hasPendingWrites || isSyncing
                    ? 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100'
                    : isCloudConnected
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                }`}
                title="Haz clic para actualizar y comprobar sincronización directa desde la nube"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    hasPendingWrites || isSyncing
                      ? 'bg-blue-500 animate-ping'
                      : isCloudConnected
                      ? 'bg-emerald-500 animate-pulse'
                      : 'bg-amber-500'
                  }`}
                />
                {isSyncing ? (
                  <RefreshCw className="w-3.5 h-3.5 text-blue-600 animate-spin" />
                ) : (
                  <CloudCheck
                    className={`w-3.5 h-3.5 ${
                      isCloudConnected ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  />
                )}
                <span>
                  {isSyncing
                    ? 'Actualizando...'
                    : hasPendingWrites
                    ? 'Sincronizando...'
                    : isCloudConnected
                    ? 'En vivo (Nube)'
                    : 'Sin conexión'}
                </span>
              </button>
            </div>

            <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
              Control de Pólizas, Cobranza y Renovaciones en Tiempo Real &bull;{' '}
              <span className="text-blue-900 font-bold">{totalPolicies} pólizas</span>
            </p>
          </div>
        </div>

        {/* Action Buttons & Top Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Selector de Módulo (Cartera Operativa vs Control de Cobranza) */}
          <nav
            aria-label="Módulos de la aplicación"
            className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg"
          >
            <button
              type="button"
              onClick={() => onChangeModule('cartera')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === 'cartera'
                  ? 'bg-[#003366] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Cartera Operativa</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeModule('analytics')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === 'analytics'
                  ? 'bg-[#003366] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Gráficas de Cobranza</span>
            </button>
          </nav>

          {/* Authenticated User Badge */}
          <div
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold shadow-2xs ${
              isMaster
                ? 'bg-amber-50 border-amber-300 text-amber-950'
                : 'bg-blue-50 border-blue-200 text-blue-950'
            }`}
            title={`Sesión iniciada como ${loggedInUser.displayName} (@${loggedInUser.username})`}
          >
            {isMaster ? (
              <Crown className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            ) : (
              <UserIcon className="w-3.5 h-3.5 text-blue-800 shrink-0" />
            )}
            <span className="truncate max-w-[140px] sm:max-w-[170px]">
              {loggedInUser.displayName}
            </span>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded font-extrabold uppercase ${
                isMaster
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-blue-200/70 text-blue-900'
              }`}
            >
              {isMaster ? 'Maestro' : 'Asesor'}
            </span>
          </div>

          {/* Master-Only: User & Password Management Button */}
          {isMaster && (
            <button
              type="button"
              onClick={onOpenUserManagement}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-bold rounded-md bg-slate-900 hover:bg-slate-800 text-amber-300 shadow-xs transition-colors cursor-pointer border border-slate-700"
              title="Dar de alta, editar, eliminar usuarios y consultar contraseñas"
            >
              <KeyRound className="w-4 h-4 text-amber-400" />
              <span>Usuarios y Claves</span>
            </button>
          )}

          {/* Logout Button */}
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 transition-colors cursor-pointer"
            title="Cerrar sesión actual"
          >
            <LogOut className="w-3.5 h-3.5 text-slate-600" />
            <span>Salir</span>
          </button>

          {/* Hidden File Inputs */}
          <input
            type="file"
            ref={csvInputRef}
            accept=".csv"
            className="hidden"
            onChange={handleCSVChange}
          />
          <input
            type="file"
            ref={jsonInputRef}
            accept=".json,application/json"
            className="hidden"
            onChange={handleJSONChange}
          />

          {/* Button: Install as Windows Desktop App */}
          <PWAInstallButton />

          {/* Controles operativos exclusivos del módulo Cartera */}
          {activeModule === 'cartera' && (
            <>
              {/* Reset Months for Next Year (Double Confirmation) */}
              <button
                type="button"
                onClick={onOpenResetMonthsModal}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-xs transition-colors cursor-pointer border border-amber-600"
                title="Reiniciar todos los meses a 'sin selección' para nuevo ciclo anual"
              >
                <CalendarSync className="w-4 h-4 text-slate-950" />
                <span>Reiniciar Meses (Nuevo Año)</span>
              </button>

              {/* Import JSON Button (Solicitado explícitamente) */}
              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors cursor-pointer"
                title="Importar base de datos desde un archivo .json"
              >
                <FileCode className="w-4 h-4" />
                <span>Importar JSON</span>
              </button>

              {/* Import CSV */}
              <button
                type="button"
                onClick={() => csvInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors cursor-pointer"
                title="Importar archivo CSV de pólizas a la base de datos compartida"
              >
                <Upload className="w-4 h-4" />
                <span>Importar CSV</span>
              </button>

              {/* Export CSV / JSON */}
              <div className="inline-flex rounded-md shadow-xs">
                <button
                  type="button"
                  onClick={onExportCSV}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-l-md bg-slate-700 hover:bg-slate-800 text-white transition-colors cursor-pointer"
                  title="Exportar cartera actual a archivo CSV para Excel"
                >
                  <Download className="w-4 h-4" />
                  <span>Exportar CSV</span>
                </button>
                <button
                  type="button"
                  onClick={onExportJSON}
                  className="inline-flex items-center px-2 py-2 text-xs font-semibold rounded-r-md bg-slate-800 hover:bg-slate-900 text-slate-300 hover:text-white border-l border-slate-600 transition-colors cursor-pointer"
                  title="Descargar copia de seguridad en formato JSON"
                >
                  JSON
                </button>
              </div>

              {/* Add Policy */}
              <button
                type="button"
                onClick={onOpenAddModal}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md bg-[#003366] hover:bg-[#002244] text-white shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Nueva Póliza</span>
              </button>

              {/* Delete All Records (Double Confirmation) */}
              <button
                type="button"
                onClick={onOpenDeleteAllModal}
                className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors cursor-pointer"
                title="Eliminar todos los registros del archivo en la nube (con doble confirmación)"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                <span>Vaciar Cartera</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
