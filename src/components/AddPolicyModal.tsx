import React, { useState, useEffect } from 'react';
import { X, ShieldPlus, Check, Phone } from 'lucide-react';
import {
  Policy,
  OPCIONES_PLAN,
  OPCIONES_METODO,
  OPCIONES_FORMA,
  OPCIONES_ESTATUS,
  COUNTRY_PREFIXES,
} from '../types/policy';

interface AddPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSavePolicy: (policyData: Omit<Policy, 'id'>, editId?: number) => void;
  initialPolicy?: Policy | null;
}

export const AddPolicyModal: React.FC<AddPolicyModalProps> = ({
  isOpen,
  onClose,
  onSavePolicy,
  initialPolicy,
}) => {
  const isEditing = Boolean(initialPolicy);

  const [clave, setClave] = useState('');
  const [poliza, setPoliza] = useState('');
  const [contratante, setContratante] = useState('');
  const [asegurado, setAsegurado] = useState('');
  const [telefono, setTelefono] = useState('');
  const [prefijoTelefono, setPrefijoTelefono] = useState('+52');
  const [isCustomPrefix, setIsCustomPrefix] = useState(false);
  const [customPrefix, setCustomPrefix] = useState('');
  const [plan, setPlan] = useState('');
  const [metodo, setMetodo] = useState('Cargo automático');
  const [forma, setForma] = useState('Mensual');
  const [estatus, setEstatus] = useState('En Vigor');
  const [fecha, setFecha] = useState('');
  const [fechaCobro, setFechaCobro] = useState('');
  const [comentarios, setComentarios] = useState('');

  useEffect(() => {
    if (initialPolicy) {
      setClave(initialPolicy.clave);
      setPoliza(initialPolicy.poliza);
      setContratante(initialPolicy.contratante);
      setAsegurado(initialPolicy.asegurado);
      setTelefono(initialPolicy.telefono || '');
      const rawPrefijo = initialPolicy.prefijoTelefono || '+52';
      const exists = COUNTRY_PREFIXES.some((cp) => cp.code === rawPrefijo);
      if (exists) {
        setPrefijoTelefono(rawPrefijo);
        setIsCustomPrefix(false);
        setCustomPrefix('');
      } else {
        setIsCustomPrefix(true);
        setCustomPrefix(rawPrefijo);
      }
      setPlan(initialPolicy.plan);
      setMetodo(initialPolicy.metodo);
      setForma(initialPolicy.forma);
      setEstatus(initialPolicy.estatus);
      setFecha(initialPolicy.fecha);
      setFechaCobro(initialPolicy.fechaCobro || '');
      setComentarios(initialPolicy.comentarios || '');
    } else {
      setClave('79333');
      setPoliza('');
      setContratante('');
      setAsegurado('');
      setTelefono('');
      setPrefijoTelefono('+52');
      setIsCustomPrefix(false);
      setCustomPrefix('');
      setPlan('');
      setMetodo('Cargo automático');
      setForma('Mensual');
      setEstatus('En Vigor');
      setFecha(new Date().toISOString().split('T')[0]);
      setFechaCobro('');
      setComentarios('');
    }
  }, [initialPolicy, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // If new policy has initial comment, populate bitácora
    const initialBitacora =
      initialPolicy?.bitacora ||
      (comentarios.trim()
        ? [
            {
              id: `${Date.now()}-init`,
              fecha: `${fecha || new Date().toISOString().split('T')[0]} 10:00`,
              texto: comentarios.trim(),
            },
          ]
        : []);

    const policyData: Omit<Policy, 'id'> = {
      clave: clave.trim(),
      poliza: poliza.trim(),
      contratante: contratante.trim(),
      asegurado: asegurado.trim() || contratante.trim(),
      telefono: telefono.trim(),
      prefijoTelefono: isCustomPrefix ? (customPrefix.trim() || '+52') : prefijoTelefono,
      plan: plan.trim(),
      metodo,
      forma,
      estatus,
      fecha,
      fechaCobro: fechaCobro.trim(),
      comentarios: comentarios.trim(),
      bitacora: initialBitacora,
      // Default new policy months to "" (sin selección)
      ene: initialPolicy?.ene ?? '',
      feb: initialPolicy?.feb ?? '',
      mar: initialPolicy?.mar ?? '',
      abr: initialPolicy?.abr ?? '',
      may: initialPolicy?.may ?? '',
      jun: initialPolicy?.jun ?? '',
      jul: initialPolicy?.jul ?? '',
      ago: initialPolicy?.ago ?? '',
      sep: initialPolicy?.sep ?? '',
      oct: initialPolicy?.oct ?? '',
      nov: initialPolicy?.nov ?? '',
      dic: initialPolicy?.dic ?? '',
    };

    onSavePolicy(policyData, initialPolicy?.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden my-8">
        {/* Modal Header */}
        <div className="bg-[#002b49] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldPlus className="w-5 h-5 text-sky-300" />
            <h2 className="text-lg font-bold">
              {isEditing ? 'Editar Datos de Póliza' : 'Agregar Nueva Póliza a Cartera'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Clave Asesor */}
            <div className="flex flex-col">
              <label className="text-xs font-bold text-slate-600 uppercase mb-1">
                Clave de Asesor *
              </label>
              <input
                type="text"
                required
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                placeholder="Ej. 79333"
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900 font-mono"
              />
            </div>

            {/* Número Póliza */}
            <div className="flex flex-col">
              <label className="text-xs font-bold text-slate-600 uppercase mb-1">
                Número de Póliza *
              </label>
              <input
                type="text"
                required
                value={poliza}
                onChange={(e) => setPoliza(e.target.value)}
                placeholder="Ej. GM0000533904"
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900 font-mono font-bold"
              />
            </div>

            {/* Contratante */}
            <div className="flex flex-col sm:col-span-2">
              <label className="text-xs font-bold text-slate-600 uppercase mb-1">
                Contratante *
              </label>
              <input
                type="text"
                required
                value={contratante}
                onChange={(e) => setContratante(e.target.value)}
                placeholder="Nombre completo del contratante"
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900 uppercase font-medium"
              />
            </div>

            {/* Asegurada Principal */}
            <div className="flex flex-col sm:col-span-2">
              <label className="text-xs font-bold text-slate-600 uppercase mb-1">
                Persona Asegurada Principal *
              </label>
              <input
                type="text"
                required
                value={asegurado}
                onChange={(e) => setAsegurado(e.target.value)}
                placeholder="Nombre del asegurado titular (si es el mismo, repetir)"
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900 uppercase font-medium"
              />
            </div>

            {/* Teléfono con selector/modificador de prefijo de país */}
            <div className="flex flex-col sm:col-span-2">
              <label className="text-xs font-bold text-slate-600 uppercase mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-blue-900" />
                  Teléfono de Contacto
                </span>
                <span className="text-[11px] font-normal text-slate-400 lowercase">(opcional)</span>
              </label>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                {/* Selector de Prefijo de País */}
                <div className="w-full sm:w-60 shrink-0">
                  <select
                    value={isCustomPrefix ? 'custom' : prefijoTelefono}
                    onChange={(e) => {
                      if (e.target.value === 'custom') {
                        setIsCustomPrefix(true);
                        if (!customPrefix) setCustomPrefix('+');
                      } else {
                        setIsCustomPrefix(false);
                        setPrefijoTelefono(e.target.value);
                      }
                    }}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-md text-sm text-slate-800 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-900 cursor-pointer font-medium"
                    title="Modificar prefijo internacional de país"
                  >
                    {COUNTRY_PREFIXES.map((cp) => (
                      <option key={cp.code} value={cp.code}>
                        {cp.flag} {cp.code} ({cp.country})
                      </option>
                    ))}
                    <option value="custom">✏️ Otro prefijo internacional...</option>
                  </select>
                </div>

                {/* Si seleccionó Otro, campo para escribir prefijo libremente */}
                {isCustomPrefix && (
                  <div className="w-full sm:w-28 shrink-0">
                    <input
                      type="text"
                      value={customPrefix}
                      onChange={(e) => setCustomPrefix(e.target.value)}
                      placeholder="+00"
                      className="w-full px-2.5 py-2 border border-blue-400 rounded-md text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900 font-mono"
                      title="Prefijo internacional personalizado (ej. +81)"
                    />
                  </div>
                )}

                {/* Campo de Número Telefónico */}
                <div className="flex-1">
                  <input
                    type="tel"
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    placeholder="Ej. 33 1234 5678"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900 font-mono"
                  />
                </div>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Puedes cambiar el prefijo de país para clientes con número internacional (+52 México, +1 EE.UU., +34 España, etc.).
              </p>
            </div>

            {/* Plan */}
            <div className="flex flex-col">
              <label className="text-xs font-bold text-slate-600 uppercase mb-1">
                Nombre del Plan *
              </label>
              <select
                required
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900 cursor-pointer"
              >
                <option value="">Selecciona un plan...</option>
                {OPCIONES_PLAN.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {/* Método de Pago */}
            <div className="flex flex-col">
              <label className="text-xs font-bold text-slate-600 uppercase mb-1">
                Método de Pago *
              </label>
              <select
                required
                value={metodo}
                onChange={(e) => setMetodo(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900 cursor-pointer"
              >
                {OPCIONES_METODO.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            {/* Forma de Pago */}
            <div className="flex flex-col">
              <label className="text-xs font-bold text-slate-600 uppercase mb-1">
                Forma de Pago *
              </label>
              <select
                required
                value={forma}
                onChange={(e) => setForma(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900 cursor-pointer"
              >
                {OPCIONES_FORMA.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            {/* Estatus */}
            <div className="flex flex-col">
              <label className="text-xs font-bold text-slate-600 uppercase mb-1">
                Estatus *
              </label>
              <select
                required
                value={estatus}
                onChange={(e) => setEstatus(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900 font-semibold cursor-pointer"
              >
                {OPCIONES_ESTATUS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {/* Fecha de Emisión */}
            <div className="flex flex-col">
              <label className="text-xs font-bold text-slate-600 uppercase mb-1">
                Fecha de Emisión *
              </label>
              <input
                type="date"
                required
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900"
              />
            </div>

            {/* Día de Cobro */}
            <div className="flex flex-col">
              <label className="text-xs font-bold text-slate-600 uppercase mb-1">
                Día de Cobro (1 - 31)
              </label>
              <input
                type="number"
                min="1"
                max="31"
                value={fechaCobro}
                onChange={(e) => setFechaCobro(e.target.value)}
                placeholder="Ej. 15"
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900 font-mono"
              />
            </div>

            {/* Comentario Inicial */}
            <div className="flex flex-col sm:col-span-2">
              <label className="text-xs font-bold text-slate-600 uppercase mb-1">
                Comentario o Nota Inicial para Bitácora
              </label>
              <input
                type="text"
                value={comentarios}
                onChange={(e) => setComentarios(e.target.value)}
                placeholder="Nota inicial (se registrará automáticamente en la bitácora histórica)"
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900"
              />
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold rounded-md bg-[#003366] hover:bg-[#002244] text-white shadow-xs transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{isEditing ? 'Guardar Cambios' : 'Agregar a Cartera'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
