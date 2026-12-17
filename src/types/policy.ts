export type MonthKey =
  | 'ene'
  | 'feb'
  | 'mar'
  | 'abr'
  | 'may'
  | 'jun'
  | 'jul'
  | 'ago'
  | 'sep'
  | 'oct'
  | 'nov'
  | 'dic';

export type MonthStatus =
  | '' // Sin selección (en blanco)
  | 'Pagado'
  | 'Pendiente'
  | 'Avisado'
  | 'No contesta'
  | 'No seguirá pagando'
  | 'Subsecuente';

export interface CommentEntry {
  id: string;
  fecha: string; // YYYY-MM-DD o YYYY-MM-DD HH:mm
  texto: string;
  autor?: string; // Nombre del usuario/asesor que capturó la nota
  recordatorioFecha?: string; // YYYY-MM-DD
  recordatorioAtendido?: boolean; // true si ya fue atendido
  recordatorioAtendidoPor?: string; // Quién lo atendió
  recordatorioAtendidoFecha?: string; // Cuándo se atendió
}

export interface CountryPrefix {
  code: string;
  country: string;
  flag: string;
}

export const COUNTRY_PREFIXES: CountryPrefix[] = [
  { code: '+52', country: 'México', flag: '🇲🇽' },
  { code: '+1', country: 'EE. UU. / Canadá', flag: '🇺🇸' },
  { code: '+34', country: 'España', flag: '🇪🇸' },
  { code: '+57', country: 'Colombia', flag: '🇨🇴' },
  { code: '+54', country: 'Argentina', flag: '🇦🇷' },
  { code: '+56', country: 'Chile', flag: '🇨🇱' },
  { code: '+51', country: 'Perú', flag: '🇵🇪' },
  { code: '+502', country: 'Guatemala', flag: '🇬🇹' },
  { code: '+503', country: 'El Salvador', flag: '🇸🇻' },
  { code: '+504', country: 'Honduras', flag: '🇭🇳' },
  { code: '+505', country: 'Nicaragua', flag: '🇳🇮' },
  { code: '+506', country: 'Costa Rica', flag: '🇨🇷' },
  { code: '+507', country: 'Panamá', flag: '🇵🇦' },
  { code: '+593', country: 'Ecuador', flag: '🇪🇨' },
  { code: '+58', country: 'Venezuela', flag: '🇻🇪' },
  { code: '+598', country: 'Uruguay', flag: '🇺🇾' },
  { code: '+591', country: 'Bolivia', flag: '🇧🇴' },
  { code: '+55', country: 'Brasil', flag: '🇧🇷' },
  { code: '+44', country: 'Reino Unido', flag: '🇬🇧' },
  { code: '+49', country: 'Alemania', flag: '🇩🇪' },
  { code: '+33', country: 'Francia', flag: '🇫🇷' },
  { code: '+39', country: 'Italia', flag: '🇮🇹' },
];

export interface Policy {
  id: number;
  clave: string;
  poliza: string;
  contratante: string;
  asegurado: string;
  telefono?: string;
  prefijoTelefono?: string;
  plan: string;
  metodo: string;
  forma: string;
  estatus: 'En Vigor' | 'Anulada' | 'Prorrogado' | string;
  fecha: string; // YYYY-MM-DD
  fechaCobro: string; // Day of month 1-31
  comentarios: string;
  bitacora?: CommentEntry[];
  ene: MonthStatus | string;
  feb: MonthStatus | string;
  mar: MonthStatus | string;
  abr: MonthStatus | string;
  may: MonthStatus | string;
  jun: MonthStatus | string;
  jul: MonthStatus | string;
  ago: MonthStatus | string;
  sep: MonthStatus | string;
  oct: MonthStatus | string;
  nov: MonthStatus | string;
  dic: MonthStatus | string;
  updatedBy?: string; // Quién realizó el último cambio
  updatedAt?: string; // Cuándo se realizó el último cambio
}

export const OPCIONES_PLAN = [
  'Alfa medical flex A',
  'Alfa medical flex B',
  'Alfa medical tradicional',
  'Objetivo Vida',
  'Orvi',
  'Segubeca',
  'Vida Mujer',
  'Imagina ser 65',
  'Se adapta',
  'Integro',
];

export const OPCIONES_METODO = ['Cargo automático', 'Modo directo', 'TDD'];

export const OPCIONES_FORMA = ['Anual', 'Semestral', 'Trimestral', 'Mensual'];

export const OPCIONES_ESTATUS = ['En Vigor', 'Anulada', 'Prorrogado'];

export const OPCIONES_MES_ESTADO: { value: MonthStatus; label: string }[] = [
  { value: '', label: '' }, // Sin selección (vacío)
  { value: 'Pagado', label: 'Pagado' },
  { value: 'Pendiente', label: 'Pendiente' },
  { value: 'Avisado', label: 'Avisado' },
  { value: 'No contesta', label: 'No contesta' }, // Cobre
  { value: 'Subsecuente', label: '' }, // Azul rey fondo fuerte (solo fondo, sin texto)
  { value: 'No seguirá pagando', label: 'No seguirá pagando' },
];

export const MONTH_LIST: { key: MonthKey; label: string; number: string }[] = [
  { key: 'ene', label: 'Ene', number: '01' },
  { key: 'feb', label: 'Feb', number: '02' },
  { key: 'mar', label: 'Mar', number: '03' },
  { key: 'abr', label: 'Abr', number: '04' },
  { key: 'may', label: 'May', number: '05' },
  { key: 'jun', label: 'Jun', number: '06' },
  { key: 'jul', label: 'Jul', number: '07' },
  { key: 'ago', label: 'Ago', number: '08' },
  { key: 'sep', label: 'Sep', number: '09' },
  { key: 'oct', label: 'Oct', number: '10' },
  { key: 'nov', label: 'Nov', number: '11' },
  { key: 'dic', label: 'Dic', number: '12' },
];

export const INITIAL_POLICIES: Policy[] = [
  {
    id: 1,
    clave: '79333',
    poliza: 'GM0000533904',
    contratante: 'ABEL ANGEL AMEZCUA ACUÑA',
    asegurado: 'ABEL ANGEL AMEZCUA ACUÑA',
    telefono: '33 1234 5678',
    prefijoTelefono: '+52',
    plan: 'Integro',
    metodo: 'Cargo automático',
    forma: 'Anual',
    estatus: 'Anulada',
    fecha: '2021-08-02',
    fechaCobro: '2',
    comentarios: 'No seguir pagando su poliza',
    bitacora: [
      {
        id: '1-c1',
        fecha: '2021-08-02 10:30',
        texto: 'El cliente confirmó que no desea continuar con el pago de su póliza por cambio de residencia.',
        autor: 'Fernando Martín',
      },
    ],
    ene: 'No seguirá pagando',
    feb: 'No seguirá pagando',
    mar: 'No seguirá pagando',
    abr: 'No seguirá pagando',
    may: 'No seguirá pagando',
    jun: 'No seguirá pagando',
    jul: 'No seguirá pagando',
    ago: 'No seguirá pagando',
    sep: 'No seguirá pagando',
    oct: 'No seguirá pagando',
    nov: 'No seguirá pagando',
    dic: 'No seguirá pagando',
    updatedBy: 'Fernando Martín',
    updatedAt: '2021-08-02 10:30',
  },
  {
    id: 2,
    clave: '79333',
    poliza: 'GM0000384794',
    contratante: 'ABEL ANGEL AMEZCUA ACUÑA',
    asegurado: 'STEPHANY MARIANE GARCIA',
    telefono: '55 9876 5432',
    prefijoTelefono: '+52',
    plan: 'Alfa medical flex B',
    metodo: 'Cargo automático',
    forma: 'Anual',
    estatus: 'En Vigor',
    fecha: '2018-07-19',
    fechaCobro: '19',
    comentarios: 'Cobro verificado y conciliado',
    bitacora: [
      {
        id: '2-c1',
        fecha: '2024-07-19 14:15',
        texto: 'Renovación anual autorizada y cobro programado con cargo automático.',
        autor: 'Fernando Martín',
        recordatorioFecha: '2026-11-11',
        recordatorioAtendido: false,
      },
    ],
    ene: 'Pagado',
    feb: 'Pagado',
    mar: 'Pagado',
    abr: 'Pagado',
    may: 'Pagado',
    jun: 'Pagado',
    jul: 'Pagado',
    ago: 'Pagado',
    sep: 'Pagado',
    oct: 'Pendiente',
    nov: 'Pendiente',
    dic: 'Pendiente',
    updatedBy: 'Fernando Martín',
    updatedAt: '2024-07-19 14:15',
  },
  {
    id: 3,
    clave: '79333',
    poliza: 'VI0002523794',
    contratante: 'ADDA HERMINIA PACHECO',
    asegurado: 'ADDA HERMINIA PACHECO',
    telefono: '81 2345 6789',
    prefijoTelefono: '+52',
    plan: 'Objetivo Vida',
    metodo: 'Modo directo',
    forma: 'Mensual',
    estatus: 'En Vigor',
    fecha: '2020-03-13',
    fechaCobro: '15',
    comentarios: 'Avisado por WhatsApp',
    bitacora: [
      {
        id: '3-c1',
        fecha: '2024-09-10 11:00',
        texto: 'Se envió recordatorio de pago vía WhatsApp. Confirmar respuesta del cliente.',
        autor: 'Fernando Martín',
        recordatorioFecha: '2026-11-05',
        recordatorioAtendido: false,
      },
    ],
    ene: 'Pagado',
    feb: 'Pagado',
    mar: 'Pagado',
    abr: 'Pagado',
    may: 'Pagado',
    jun: 'Pagado',
    jul: 'Pagado',
    ago: 'Pagado',
    sep: 'Avisado',
    oct: 'Pendiente',
    nov: 'Pendiente',
    dic: 'Pendiente',
    updatedBy: 'Fernando Martín',
    updatedAt: '2024-09-10 11:00',
  },
];
