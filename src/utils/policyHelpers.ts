import Papa from 'papaparse';
import { Policy, MonthKey, MonthStatus, MONTH_LIST, CommentEntry } from '../types/policy';

export function getMonthColorStyles(status: string): {
  backgroundColor: string;
  color: string;
  borderColor: string;
  fontWeight?: string;
} {
  switch (status) {
    case 'Pagado':
      return {
        backgroundColor: '#d4edda',
        color: '#155724',
        borderColor: '#a3d9a5',
        fontWeight: '600',
      };
    case 'Pendiente':
      return {
        backgroundColor: '#fff3cd',
        color: '#856404',
        borderColor: '#ffeaa7',
        fontWeight: '600',
      };
    case 'Avisado':
      return {
        backgroundColor: '#dcb3ea',
        color: '#000000',
        borderColor: '#c692dc',
        fontWeight: '600',
      };
    case 'No contesta':
      // Color Cobre (warm copper tone) with white text
      return {
        backgroundColor: '#b85d19',
        color: '#ffffff',
        borderColor: '#984a10',
        fontWeight: '600',
      };
    case 'Subsecuente':
      // Fondo azul rey fuerte sin texto (solo fondo con ese azul)
      return {
        backgroundColor: '#061a3d',
        color: 'transparent',
        borderColor: '#061a3d',
        fontWeight: '700',
      };
    case 'No seguirá pagando':
      return {
        backgroundColor: '#dc3545',
        color: '#ffffff',
        borderColor: '#bd2130',
        fontWeight: '600',
      };
    case '':
    case 'sin seleccion':
    case 'Sin selección':
    default:
      // Sin selección: Blanco sin texto
      return {
        backgroundColor: '#ffffff',
        color: 'transparent',
        borderColor: '#e2e8f0',
        fontWeight: '400',
      };
  }
}

export function parseCSVFile(
  file: File,
  startId: number,
  onSuccess: (newPolicies: Policy[], count: number) => void,
  onError: (error: string) => void
) {
  Papa.parse(file, {
    header: false,
    skipEmptyLines: true,
    complete: (results) => {
      const data = results.data as string[][];
      let currentId = startId;
      const imported: Policy[] = [];

      const normalizeHeader = (text: string) =>
        (text || '')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .trim();

      // Buscar automáticamente la fila de encabezados (salta títulos como "MINA DE ORO")
      let headerRowIndex = 0;
      for (let r = 0; r < Math.min(data.length, 10); r++) {
        const joined = data[r].map(normalizeHeader).join(' ');
        if (
          joined.includes('poliza') &&
          (joined.includes('contratante') || joined.includes('plan') || joined.includes('clave'))
        ) {
          headerRowIndex = r;
          break;
        }
      }

      const headers = (data[headerRowIndex] || []).map(normalizeHeader);
      const findCol = (keywords: string[], fallback: number): number => {
        const idx = headers.findIndex((h) => keywords.some((k) => h === k || h.includes(k)));
        return idx >= 0 ? idx : fallback;
      };

      const colClave = findCol(['clave de asesor', 'clave'], 0);
      const colPoliza = findCol(['numero de poliza', 'poliza'], 1);
      const colContratante = findCol(['contratante'], 2);
      const colAsegurado = findCol(['persona asegurada', 'asegurado'], 3);
      const colTelefono = headers.findIndex((h) => h === 'telefono' || h === 'tel' || h === 'celular');
      const colPlan = findCol(['nombre del plan', 'plan'], colTelefono >= 0 ? 5 : 4);
      const colMetodo = findCol(['metodo de pago', 'metodo'], colTelefono >= 0 ? 6 : 5);
      const colForma = findCol(['forma de pago', 'forma'], colTelefono >= 0 ? 7 : 6);
      const colEstatus = findCol(['estatus', 'estado'], colTelefono >= 0 ? 8 : 7);
      const colFecha = findCol(['fecha de emision', 'emision'], colTelefono >= 0 ? 9 : 8);
      const colDiaCobro = findCol(['dia de cobro', 'fecha de cobro', 'cobro'], colTelefono >= 0 ? 10 : 9);
      const colComentarios = headers.findIndex((h) => h.includes('comentario') || h.includes('bitacora'));

      const monthCols = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'].map(
        (m) => headers.findIndex((h) => h === m || h.startsWith(m + ' '))
      );

      const getMonthVal = (row: string[], index: number): MonthStatus => {
        if (index < 0) return '';
        const val = row[index]?.trim();
        if (
          val &&
          [
            'Pagado',
            'Pendiente',
            'Avisado',
            'No contesta',
            'Subsecuente',
            'No seguirá pagando',
          ].includes(val)
        ) {
          return val as MonthStatus;
        }
        return '';
      };

      for (let i = headerRowIndex + 1; i < data.length; i++) {
        const row = data[i];
        if (!row || row.length < 2) continue;

        const clave = (row[colClave] || '').trim();
        const poliza = (row[colPoliza] || '').trim();
        if (!clave && !poliza) continue;
        if (normalizeHeader(poliza).includes('poliza')) continue;

        let fechaEmision = (row[colFecha] || '').trim();
        if (fechaEmision.includes('/')) {
          const parts = fechaEmision.split('/');
          if (parts.length === 3) {
            if (parts[0].length === 4) {
              fechaEmision = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
            } else {
              fechaEmision = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
            }
          }
        }

        let rawPhone = '';
        let prefijo = '+52';
        if (colTelefono >= 0 && row[colTelefono]) {
          const phoneCell = row[colTelefono].trim();
          if (phoneCell.startsWith('+')) {
            const spaceIdx = phoneCell.indexOf(' ');
            if (spaceIdx > 0) {
              prefijo = phoneCell.substring(0, spaceIdx);
              rawPhone = phoneCell.substring(spaceIdx + 1).trim();
            } else {
              prefijo = phoneCell.substring(0, 3);
              rawPhone = phoneCell.substring(3).trim();
            }
          } else {
            rawPhone = phoneCell;
          }
        }

        const rawComentarios = colComentarios >= 0 ? (row[colComentarios] || '').trim() : '';

        const initialBitacora: CommentEntry[] = rawComentarios
          ? [
              {
                id: `${currentId}-csv`,
                fecha: fechaEmision
                  ? `${fechaEmision} 10:00`
                  : new Date().toISOString().replace('T', ' ').substring(0, 16),
                texto: rawComentarios,
                autor: 'Importado CSV',
              },
            ]
          : [];

        const newPolicy: Policy = {
          id: currentId++,
          clave,
          poliza,
          contratante: (row[colContratante] || '').trim(),
          asegurado: (row[colAsegurado] || '').trim(),
          telefono: rawPhone,
          prefijoTelefono: prefijo,
          plan: (row[colPlan] || '').trim(),
          metodo: (row[colMetodo] || '').trim() || 'Cargo automático',
          forma: (row[colForma] || '').trim() || 'Mensual',
          estatus: (row[colEstatus] || '').trim() || 'En Vigor',
          fecha: fechaEmision,
          fechaCobro: (row[colDiaCobro] || '').trim(),
          comentarios: rawComentarios,
          bitacora: initialBitacora,
          ene: getMonthVal(row, monthCols[0]),
          feb: getMonthVal(row, monthCols[1]),
          mar: getMonthVal(row, monthCols[2]),
          abr: getMonthVal(row, monthCols[3]),
          may: getMonthVal(row, monthCols[4]),
          jun: getMonthVal(row, monthCols[5]),
          jul: getMonthVal(row, monthCols[6]),
          ago: getMonthVal(row, monthCols[7]),
          sep: getMonthVal(row, monthCols[8]),
          oct: getMonthVal(row, monthCols[9]),
          nov: getMonthVal(row, monthCols[10]),
          dic: getMonthVal(row, monthCols[11]),
          updatedBy: 'Importación CSV',
          updatedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
        };

        imported.push(newPolicy);
      }

      if (imported.length === 0) {
        onError('No se encontraron filas válidas en el archivo CSV.');
      } else {
        onSuccess(imported, imported.length);
      }
    },
    error: (err) => {
      onError('Error al procesar el archivo CSV: ' + err.message);
    },
  });
}
/**
 * Parses a JSON backup or database file.
 * Supports array of policies, wrapped objects ({ policies: [...] }, { cartera: [...] }), or ID-indexed maps.
 */
export function parseJSONFile(
  file: File,
  startId: number,
  onSuccess: (newPolicies: Policy[], count: number) => void,
  onError: (error: string) => void
) {
  const reader = new FileReader();

  reader.onload = (e) => {
    try {
      const text = e.target?.result as string;
      const parsed = JSON.parse(text);

      let rawList: any[] = [];
      if (Array.isArray(parsed)) {
        rawList = parsed;
      } else if (parsed && typeof parsed === 'object') {
        if (Array.isArray(parsed.policies)) {
          rawList = parsed.policies;
        } else if (Array.isArray(parsed.cartera)) {
          rawList = parsed.cartera;
        } else if (Array.isArray(parsed.polizas)) {
          rawList = parsed.polizas;
        } else if (Array.isArray(parsed.data)) {
          rawList = parsed.data;
        } else if (Array.isArray(parsed.items)) {
          rawList = parsed.items;
        } else if (Array.isArray(parsed.records)) {
          rawList = parsed.records;
        } else if (Array.isArray(parsed.rows)) {
          rawList = parsed.rows;
        } else if (parsed.__collections__ && parsed.__collections__.policies) {
          rawList = Object.values(parsed.__collections__.policies);
        } else if (parsed.policies && typeof parsed.policies === 'object') {
          rawList = Object.values(parsed.policies);
        } else {
          // If it's a key-value map of docs { "1": { ... }, "2": { ... } }
          rawList = Object.values(parsed);
        }
      }

      if (!Array.isArray(rawList) || rawList.length === 0) {
        onError('El archivo JSON no contiene un arreglo o lista de pólizas válida.');
        return;
      }

      const cleanMonthStatus = (val: any): MonthStatus => {
        if (!val) return '';
        const s = String(val).trim();
        const map: Record<string, MonthStatus> = {
          'pagado': 'Pagado',
          'pago': 'Pagado',
          'pagó': 'Pagado',
          'liquidado': 'Pagado',
          'cubierto': 'Pagado',
          'pendiente': 'Pendiente',
          'pend': 'Pendiente',
          'avisado': 'Avisado',
          'notificado': 'Avisado',
          'no contesta': 'No contesta',
          'sin contestar': 'No contesta',
          'subsecuente': 'Subsecuente',
          'no seguirá pagando': 'No seguirá pagando',
          'no seguira pagando': 'No seguirá pagando',
          'cancelada': 'No seguirá pagando',
          'baja': 'No seguirá pagando',
        };
        return map[s.toLowerCase()] || (s as MonthStatus);
      };

      const getValForMonth = (
        item: any,
        shortKey: MonthKey,
        num: string,
        fullSpanish: string,
        altSpanish?: string
      ): MonthStatus => {
        const candidates = [
          shortKey,
          shortKey.toUpperCase(),
          shortKey.charAt(0).toUpperCase() + shortKey.slice(1),
          fullSpanish,
          fullSpanish.toLowerCase(),
          fullSpanish.toUpperCase(),
          fullSpanish.charAt(0).toUpperCase() + fullSpanish.slice(1),
          num,
          num.replace(/^0+/, ''),
        ];
        if (altSpanish) {
          candidates.push(altSpanish, altSpanish.toLowerCase(), altSpanish.toUpperCase());
        }

        // Direct property check
        for (const k of candidates) {
          if (item[k] !== undefined && item[k] !== null && String(item[k]).trim() !== '') {
            return cleanMonthStatus(item[k]);
          }
        }

        // Nested check in meses/months
        const nested = item.meses || item.months || item.estados || item.renovaciones;
        if (nested && typeof nested === 'object') {
          for (const k of candidates) {
            if (nested[k] !== undefined && nested[k] !== null && String(nested[k]).trim() !== '') {
              return cleanMonthStatus(nested[k]);
            }
          }
        }

        // Case-insensitive key scan
        const targetKeys = new Set(candidates.map((c) => c.toLowerCase()));
        for (const [k, v] of Object.entries(item)) {
          if (targetKeys.has(k.toLowerCase().trim())) {
            if (v !== undefined && v !== null && String(v).trim() !== '') {
              return cleanMonthStatus(v);
            }
          }
        }

        return '';
      };

      let currentId = startId;
      const normalized: Policy[] = [];

      for (const item of rawList) {
        if (!item || typeof item !== 'object') continue;

        const poliza = String(item.poliza || item.numeroPoliza || item.policy || item.noPoliza || '').trim();
        const contratante = String(
          item.contratante || item.cliente || item.nombre || item.contractor || item.titular || ''
        ).trim();

        if (!poliza && !contratante) continue;

        let bitacora: CommentEntry[] = [];
        if (Array.isArray(item.bitacora)) {
          bitacora = item.bitacora.map((b: any, idx: number) => {
            const entry: CommentEntry = {
              id: String(b.id || `${Date.now()}-${idx}`),
              fecha: String(b.fecha || ''),
              texto: String(b.texto || b.comentario || ''),
              autor: String(b.autor || 'Importado JSON'),
            };
            if (b.recordatorioFecha) {
              entry.recordatorioFecha = String(b.recordatorioFecha);
              entry.recordatorioAtendido = Boolean(b.recordatorioAtendido);
              if (b.recordatorioAtendidoPor) {
                entry.recordatorioAtendidoPor = String(b.recordatorioAtendidoPor);
              }
              if (b.recordatorioAtendidoFecha) {
                entry.recordatorioAtendidoFecha = String(b.recordatorioAtendidoFecha);
              }
            }
            return entry;
          });
        } else if (item.comentarios) {
          bitacora = [
            {
              id: `${Date.now()}-json`,
              fecha: item.fecha ? `${item.fecha} 10:00` : '',
              texto: String(item.comentarios),
              autor: item.updatedBy || 'Importado JSON',
            },
          ];
        }

        let rawFecha = String(item.fecha || item.fechaEmision || item.emision || item.date || '').trim();
        if (rawFecha.includes('/')) {
          const parts = rawFecha.split('/');
          if (parts.length === 3) {
            if (parts[0].length === 4) {
              rawFecha = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
            } else {
              rawFecha = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
            }
          }
        }

        const policy: Policy = {
          id: Number(item.id) || currentId++,
          clave: String(item.clave || item.claveAsesor || '79333').trim(),
          poliza: poliza || `POL-${currentId}`,
          contratante: contratante || 'SIN NOMBRE',
          asegurado: String(item.asegurado || item.personaAsegurada || contratante).trim(),
          telefono: String(item.telefono || item.phone || item.celular || item.tel || '').trim(),
          prefijoTelefono: String(item.prefijoTelefono || item.prefijo || item.countryCode || '+52').trim(),
          plan: String(item.plan || item.nombrePlan || 'Plan General').trim(),
          metodo: String(item.metodo || item.metodoPago || 'Cargo automático').trim(),
          forma: String(item.forma || item.formaPago || 'Mensual').trim(),
          estatus: String(item.estatus || 'En Vigor').trim(),
          fecha: rawFecha,
          fechaCobro: String(item.fechaCobro || item.diaCobro || item.dia || '').trim(),
          comentarios: String(item.comentarios || bitacora[0]?.texto || '').trim(),
          bitacora,
          ene: getValForMonth(item, 'ene', '01', 'enero'),
          feb: getValForMonth(item, 'feb', '02', 'febrero'),
          mar: getValForMonth(item, 'mar', '03', 'marzo'),
          abr: getValForMonth(item, 'abr', '04', 'abril'),
          may: getValForMonth(item, 'may', '05', 'mayo'),
          jun: getValForMonth(item, 'jun', '06', 'junio'),
          jul: getValForMonth(item, 'jul', '07', 'julio'),
          ago: getValForMonth(item, 'ago', '08', 'agosto'),
          sep: getValForMonth(item, 'sep', '09', 'septiembre', 'setiembre'),
          oct: getValForMonth(item, 'oct', '10', 'octubre'),
          nov: getValForMonth(item, 'nov', '11', 'noviembre'),
          dic: getValForMonth(item, 'dic', '12', 'diciembre'),
          updatedBy: String(item.updatedBy || 'Importación JSON'),
          updatedAt: String(
            item.updatedAt || new Date().toISOString().replace('T', ' ').substring(0, 16)
          ),
        };

        normalized.push(policy);
      }

      if (normalized.length === 0) {
        onError('No se encontraron registros de pólizas válidos en el archivo JSON.');
      } else {
        onSuccess(normalized, normalized.length);
      }
    } catch (err: any) {
      onError('Error al leer el archivo JSON: ' + (err.message || 'Formato inválido'));
    }
  };

  reader.onerror = () => {
    onError('Error al abrir el archivo.');
  };

  reader.readAsText(file);
}

export function exportPoliciesToCSV(policies: Policy[], filename = 'cartera_de_clientes.csv') {
  const headers = [
    'Clave Asesor',
    'Número Póliza',
    'Contratante',
    'Persona Asegurada Principal',
    'Teléfono',
    'Nombre del Plan',
    'Método de Pago',
    'Forma de Pago',
    'Estatus',
    'Fecha de Emisión',
    'Día de Cobro',
    'Ene',
    'Feb',
    'Mar',
    'Abr',
    'May',
    'Jun',
    'Jul',
    'Ago',
    'Sep',
    'Oct',
    'Nov',
    'Dic',
    'Comentarios y Bitácora',
    'Último Cambio Por',
    'Fecha Último Cambio',
  ];

  const rows = policies.map((p) => {
    let fullComments = p.comentarios || '';
    if (p.bitacora && p.bitacora.length > 0) {
      fullComments = p.bitacora
        .map((b) => `[${b.fecha}] ${b.autor ? `(${b.autor}) ` : ''}${b.texto}`)
        .join(' | ');
    }

    const fullPhone = p.telefono
      ? `${p.prefijoTelefono || '+52'} ${p.telefono}`.trim()
      : '';

    return [
      p.clave,
      p.poliza,
      p.contratante,
      p.asegurado,
      fullPhone,
      p.plan,
      p.metodo,
      p.forma,
      p.estatus,
      p.fecha,
      p.fechaCobro,
      p.ene,
      p.feb,
      p.mar,
      p.abr,
      p.may,
      p.jun,
      p.jul,
      p.ago,
      p.sep,
      p.oct,
      p.nov,
      p.dic,
      fullComments,
      p.updatedBy || '',
      p.updatedAt || '',
    ];
  });

  const csvContent = Papa.unparse({
    fields: headers,
    data: rows,
  });

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportPoliciesToJSON(policies: Policy[], filename = 'cartera_de_clientes.json') {
  const jsonContent = JSON.stringify(policies, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
