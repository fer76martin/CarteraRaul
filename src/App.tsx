/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Policy, MonthKey, CommentEntry } from './types/policy';
import { AppUser } from './types/user';
import { Header, AppModule } from './components/Header';
import { SummaryStats } from './components/SummaryStats';
import { FilterSection } from './components/FilterSection';
import { PolicyTable } from './components/PolicyTable';
import { AddPolicyModal } from './components/AddPolicyModal';
import { BitacoraModal } from './components/BitacoraModal';
import { RemindersAlert } from './components/RemindersAlert';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { ResetMonthsModal } from './components/ResetMonthsModal';
import { DeleteAllModal } from './components/DeleteAllModal';
import { ImportJSONModal } from './components/ImportJSONModal';
import { LoginScreen } from './components/LoginScreen';
import { UserManagementModal } from './components/UserManagementModal';
import { WhatsAppModal } from './components/WhatsAppModal';
import { PaymentAnalyticsView } from './components/PaymentAnalyticsView';
import {
  parseCSVFile,
  exportPoliciesToCSV,
  parseJSONFile,
  exportPoliciesToJSON,
} from './utils/policyHelpers';
import {
  subscribeToPolicies,
  fetchPoliciesFromServer,
  savePolicyToFirestore,
  updatePolicyFieldInFirestore,
  updatePolicyBitacoraInFirestore,
  deletePolicyFromFirestore,
  resetAllMonthsInFirestore,
  deleteAllPoliciesFromFirestore,
  importPoliciesToFirestore,
} from './services/policyService';
import {
  ensureMasterUserExists,
  getUserById,
  subscribeToAppUsers,
} from './services/userService';
import { testFirestoreConnection } from './lib/firebase';
import { CheckCircle2, AlertTriangle, Shield, Wifi, Loader2 } from 'lucide-react';

const AUTH_SESSION_KEY = 'mmc_auth_session_user_id';
const LAST_ACTIVITY_KEY = 'mmc_auth_last_activity';
const INACTIVITY_TIMEOUT_MS = 20 * 60 * 1000; // 20 minutos
const INACTIVITY_WARNING_MS = 19 * 60 * 1000; // Aviso a los 19 minutos

export default function App() {
  // Authentication & Real-time Users State
  const [loggedInUser, setLoggedInUser] = useState<AppUser | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(true);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [appUsers, setAppUsers] = useState<AppUser[]>([]);
  const [isUserManagementOpen, setIsUserManagementOpen] = useState(false);

  const lastActivityRef = useRef<number>(Date.now());
  const inactivityWarnedRef = useRef<boolean>(false);

  const currentUser = loggedInUser?.displayName || 'Asesor';

  // State for real-time Cloud Firestore Policies
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [isCloudConnected, setIsCloudConnected] = useState<boolean>(false);
  const [hasPendingWrites, setHasPendingWrites] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Module Navigation State ('cartera' = datos operativos, 'analytics' = gráficas de cobranza)
  const [activeModule, setActiveModule] = useState<AppModule>('cartera');

  // State for Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<Policy | null>(null);
  const [bitacoraPolicy, setBitacoraPolicy] = useState<Policy | null>(null);
  const [whatsappPolicy, setWhatsappPolicy] = useState<Policy | null>(null);
  const [deletePolicyTarget, setDeletePolicyTarget] = useState<Policy | null>(null);
  const [isResetMonthsOpen, setIsResetMonthsOpen] = useState(false);
  const [isDeleteAllOpen, setIsDeleteAllOpen] = useState(false);

  // State for JSON Import Modal
  const [jsonImportData, setJsonImportData] = useState<{
    isOpen: boolean;
    fileName: string;
    policies: Policy[];
  } | null>(null);
  const [searchText, setSearchText] = useState('');
  const [debouncedSearchText, setDebouncedSearchText] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearchText(searchText);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchText]);

  // Filter States
  const [searchText, setSearchText] = useState('');
  const [selectedClave, setSelectedClave] = useState('');
  const [selectedPlan, setSelectedPlan] = useState('');
  const [selectedForma, setSelectedForma] = useState('');
  const [selectedEstatus, setSelectedEstatus] = useState('');
  const [selectedMesRenovacion, setSelectedMesRenovacion] = useState('');

  // Sorting State
  const [sortColumn, setSortColumn] = useState<keyof Policy | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Feedback Notification Toast
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  const clearAuthStorage = useCallback(() => {
    try {
      localStorage.removeItem(AUTH_SESSION_KEY);
      sessionStorage.removeItem(AUTH_SESSION_KEY);
      localStorage.removeItem(LAST_ACTIVITY_KEY);
      sessionStorage.removeItem(LAST_ACTIVITY_KEY);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const performAutoLogout = useCallback(
    (reason: string) => {
      clearAuthStorage();
      setIsUserManagementOpen(false);
      setIsAddModalOpen(false);
      setBitacoraPolicy(null);
      setWhatsappPolicy(null);
      setDeletePolicyTarget(null);
      setIsResetMonthsOpen(false);
      setIsDeleteAllOpen(false);
      setJsonImportData(null);
      setAuthNotice(reason);
      setLoggedInUser(null);
    },
    [clearAuthStorage]
  );

  // Restore saved session on app boot (validating 20-minute inactivity window)
  useEffect(() => {
    let active = true;

    async function initAuthSession() {
      try {
        await testFirestoreConnection().then((connected) => {
          if (active) setIsCloudConnected(connected);
        });
        await ensureMasterUserExists();

        const savedId =
          localStorage.getItem(AUTH_SESSION_KEY) ||
          sessionStorage.getItem(AUTH_SESSION_KEY);

        const savedLastActivity = Number(
          localStorage.getItem(LAST_ACTIVITY_KEY) ||
            sessionStorage.getItem(LAST_ACTIVITY_KEY) ||
            0
        );

        if (savedId) {
          if (
            savedLastActivity > 0 &&
            Date.now() - savedLastActivity >= INACTIVITY_TIMEOUT_MS
          ) {
            clearAuthStorage();
            if (active) {
              setAuthNotice(
                'Tu sesión se cerró automáticamente después de 20 minutos de inactividad. Inicia sesión nuevamente.'
              );
            }
          } else {
            const user = await getUserById(savedId);
            if (active && user && user.active) {
              const now = Date.now();
              lastActivityRef.current = now;
              try {
                if (localStorage.getItem(AUTH_SESSION_KEY)) {
                  localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
                } else {
                  sessionStorage.setItem(LAST_ACTIVITY_KEY, String(now));
                }
              } catch (e) {
                console.error(e);
              }
              setLoggedInUser(user);
            } else if (active) {
              clearAuthStorage();
            }
          }
        }
      } catch (e) {
        console.error('Error restaurando sesión:', e);
      } finally {
        if (active) setIsCheckingAuth(false);
      }
    }

    initAuthSession();
    return () => {
      active = false;
    };
  }, [clearAuthStorage]);

  // Automatic logout after 20 minutes of user inactivity
  useEffect(() => {
    if (!loggedInUser) return;

    const now = Date.now();
    lastActivityRef.current = now;
    inactivityWarnedRef.current = false;
    let lastStorageWrite = now;

    const persistActivity = (timestamp: number) => {
      try {
        if (localStorage.getItem(AUTH_SESSION_KEY)) {
          localStorage.setItem(LAST_ACTIVITY_KEY, String(timestamp));
        } else {
          sessionStorage.setItem(LAST_ACTIVITY_KEY, String(timestamp));
        }
      } catch (e) {
        console.error(e);
      }
    };

    persistActivity(now);

    const handleUserActivity = () => {
      const current = Date.now();
      if (current - lastActivityRef.current >= 1000) {
        lastActivityRef.current = current;
        inactivityWarnedRef.current = false;
        if (current - lastStorageWrite >= 5000) {
          lastStorageWrite = current;
          persistActivity(current);
        }
      }
    };

    const checkInactivity = () => {
      const current = Date.now();
      const storedActivity = Number(
        localStorage.getItem(LAST_ACTIVITY_KEY) ||
          sessionStorage.getItem(LAST_ACTIVITY_KEY) ||
          0
      );
      const effectiveLastActivity = Math.max(lastActivityRef.current, storedActivity);
      const elapsed = current - effectiveLastActivity;

      if (elapsed >= INACTIVITY_TIMEOUT_MS) {
        performAutoLogout(
          'Tu sesión se cerró automáticamente después de 20 minutos de inactividad.'
        );
      } else if (elapsed >= INACTIVITY_WARNING_MS && !inactivityWarnedRef.current) {
        inactivityWarnedRef.current = true;
        showToast(
          'Por seguridad, tu sesión se cerrará en 1 minuto por inactividad.',
          'error'
        );
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkInactivity();
      }
    };

    const activityEvents: (keyof WindowEventMap)[] = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
      'click',
      'wheel',
    ];

    activityEvents.forEach((evt) => {
      window.addEventListener(evt, handleUserActivity, { passive: true });
    });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const intervalId = window.setInterval(checkInactivity, 10000);

    return () => {
      activityEvents.forEach((evt) => {
        window.removeEventListener(evt, handleUserActivity);
      });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.clearInterval(intervalId);
    };
  }, [loggedInUser?.id, performAutoLogout, showToast]);

  // Real-time Firestore Subscriptions (only active when authenticated)
  useEffect(() => {
    if (!loggedInUser) {
      setPolicies([]);
      setAppUsers([]);
      return;
    }

    const unsubscribePolicies = subscribeToPolicies(
      (realtimePolicies, meta) => {
        setPolicies(realtimePolicies);
        setHasPendingWrites(Boolean(meta?.hasPendingWrites));
        setIsCloudConnected(!meta?.fromCache || Boolean(meta?.hasPendingWrites));
      },
      (error) => {
        console.error('Error en sincronización en tiempo real:', error);
        setIsCloudConnected(false);
        setHasPendingWrites(false);
      }
    );

    const unsubscribeUsers = subscribeToAppUsers(
      (realtimeUsers) => {
        setAppUsers(realtimeUsers);
        if (realtimeUsers.length > 0) {
          const updatedSelf = realtimeUsers.find((u) => u.id === loggedInUser.id);
          if (!updatedSelf || !updatedSelf.active) {
            performAutoLogout(
              'Tu sesión fue cerrada porque tu cuenta fue suspendida o eliminada por el Usuario Maestro.'
            );
          } else if (
            updatedSelf.displayName !== loggedInUser.displayName ||
            updatedSelf.role !== loggedInUser.role ||
            updatedSelf.username !== loggedInUser.username ||
            updatedSelf.password !== loggedInUser.password
          ) {
            setLoggedInUser(updatedSelf);
          }
        }
      },
      (error) => {
        console.error('Error leyendo usuarios en tiempo real:', error);
      }
    );

    return () => {
      unsubscribePolicies();
      unsubscribeUsers();
    };
  }, [loggedInUser?.id, performAutoLogout]);

  const handleLoginSuccess = (user: AppUser, remember: boolean) => {
    const now = Date.now();
    lastActivityRef.current = now;
    inactivityWarnedRef.current = false;
    setAuthNotice(null);
    setLoggedInUser(user);
    try {
      if (remember) {
        localStorage.setItem(AUTH_SESSION_KEY, user.id);
        localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
        sessionStorage.removeItem(AUTH_SESSION_KEY);
        sessionStorage.removeItem(LAST_ACTIVITY_KEY);
      } else {
        sessionStorage.setItem(AUTH_SESSION_KEY, user.id);
        sessionStorage.setItem(LAST_ACTIVITY_KEY, String(now));
        localStorage.removeItem(AUTH_SESSION_KEY);
        localStorage.removeItem(LAST_ACTIVITY_KEY);
      }
    } catch (e) {
      console.error(e);
    }
    showToast(`Bienvenido, ${user.displayName}`, 'success');
  };

  const handleLogout = () => {
    clearAuthStorage();
    setIsUserManagementOpen(false);
    setLoggedInUser(null);
    setAuthNotice(null);
  };

  // Available unique Claves de Asesor
  const availableClaves = useMemo(() => {
    const set = new Set<string>();
    policies.forEach((p) => {
      if (p.clave && p.clave.trim()) {
        set.add(p.clave.trim());
      }
    });
    return Array.from(set).sort();
  }, [policies]);

  // Current month key for stats
  const currentMonthKey = useMemo<MonthKey>(() => {
    const monthKeys: MonthKey[] = [
      'ene',
      'feb',
      'mar',
      'abr',
      'may',
      'jun',
      'jul',
      'ago',
      'sep',
      'oct',
      'nov',
      'dic',
    ];
    const currentMonthIdx = new Date().getMonth();
    return monthKeys[currentMonthIdx] || 'ene';
  }, []);

  // Filtered Policies
  const filteredPolicies = useMemo(() => {
    const search = debouncedSearchText.toLowerCase().trim();
    const claveFilter = selectedClave.trim();
    const planFilter = selectedPlan.toLowerCase().trim();
    const formaFilter = selectedForma.toLowerCase().trim();
    const estatusFilter = selectedEstatus.toLowerCase().trim();

    return policies.filter((p) => {
      if (claveFilter && p.clave !== claveFilter) {
        return false;
      }
      if (planFilter && !p.plan.toLowerCase().includes(planFilter)) {
        return false;
      }
      if (formaFilter && p.forma.toLowerCase() !== formaFilter) {
        return false;
      }
      if (estatusFilter && p.estatus.toLowerCase() !== estatusFilter) {
        return false;
      }
      if (selectedMesRenovacion) {
        const rawDate = (p.fecha || '').trim();
        let month = '';
        if (rawDate.includes('-')) {
          const parts = rawDate.split('-');
          if (parts[0].length === 4 && parts.length > 1) {
            month = parts[1].padStart(2, '0');
          } else if (parts.length >= 3 && parts[2].length === 4) {
            month = parts[1].padStart(2, '0');
          }
        } else if (rawDate.includes('/')) {
          const parts = rawDate.split('/');
          if (parts[0].length === 4 && parts.length > 1) {
            month = parts[1].padStart(2, '0');
          } else if (parts.length >= 3 && parts[2].length === 4) {
            month = parts[1].padStart(2, '0');
          }
        }
        if (month !== selectedMesRenovacion) {
          return false;
        }
      }
      if (search) {
        const matchesContractor = (p.contratante || '').toLowerCase().includes(search);
        const matchesInsured = (p.asegurado || '').toLowerCase().includes(search);
        const fullPhone = `${p.prefijoTelefono || ''}${p.telefono || ''}`;
        const matchesPhone =
          fullPhone.toLowerCase().includes(search) ||
          (p.telefono || '').toLowerCase().includes(search);
        const matchesPolicy = (p.poliza || '').toLowerCase().includes(search);
        const matchesAdvisor = (p.clave || '').toLowerCase().includes(search);
        const matchesComments = (p.comentarios || '').toLowerCase().includes(search);
        const matchesAuthor = (p.updatedBy || '').toLowerCase().includes(search);
        const matchesBitacora = p.bitacora?.some(
          (b) =>
            b.texto.toLowerCase().includes(search) || (b.autor && b.autor.toLowerCase().includes(search))
        );

        if (
          !matchesContractor &&
          !matchesInsured &&
          !matchesPhone &&
          !matchesPolicy &&
          !matchesAdvisor &&
          !matchesComments &&
          !matchesAuthor &&
          !matchesBitacora
        ) {
          return false;
        }
      }

      return true;
    });
  }, [
    policies,
    debouncedSearchText,
    selectedClave,
    selectedPlan,
    selectedForma,
    selectedEstatus,
    selectedMesRenovacion,
  ]);

  // Sorted Policies
  const sortedPolicies = useMemo(() => {
    if (!sortColumn) return filteredPolicies;

    return [...filteredPolicies].sort((a, b) => {
      let valA = a[sortColumn] ?? '';
      let valB = b[sortColumn] ?? '';

      if (sortColumn === 'fechaCobro') {
        const numA = parseInt(String(valA), 10) || 0;
        const numB = parseInt(String(valB), 10) || 0;
        return sortDirection === 'asc' ? numA - numB : numB - numA;
      }

      valA = String(valA).toLowerCase();
      valB = String(valB).toLowerCase();

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredPolicies, sortColumn, sortDirection]);

  // Handlers for real-time Firestore operations
  const handleSort = (column: keyof Policy) => {
    if (sortColumn === column) {
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else {
        setSortColumn(null);
        setSortDirection('asc');
      }
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const handleForceSync = async () => {
    setIsSyncing(true);
    try {
      const serverPolicies = await fetchPoliciesFromServer();
      setPolicies(serverPolicies);
      setIsCloudConnected(true);
      setHasPendingWrites(false);
      showToast(
        `Sincronización confirmada con la nube (${serverPolicies.length} pólizas)`,
        'success'
      );
    } catch (e) {
      console.error(e);
      setIsCloudConnected(false);
      showToast('No se pudo conectar con la nube. Verifica tu internet.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleUpdatePolicy = async (id: number, field: keyof Policy, value: string) => {
    // Optimistic local state update
    setPolicies((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          return { ...p, [field]: value, updatedBy: currentUser };
        }
        return p;
      })
    );

    // Synchronize to Firestore in real time for all users
    try {
      await updatePolicyFieldInFirestore(id, field, value, currentUser);
    } catch (e) {
      console.error(e);
      showToast('Error guardando en la nube. Reintentando sincronizar...', 'error');
      fetchPoliciesFromServer()
        .then((serverPols) => setPolicies(serverPols))
        .catch(() => setIsCloudConnected(false));
    }
  };

  const handleStartDelete = (policy: Policy) => {
    setDeletePolicyTarget(policy);
  };

  const handleConfirmDelete = async (id: number) => {
    const target = policies.find((p) => p.id === id);
    setPolicies((prev) => prev.filter((p) => p.id !== id));
    try {
      await deletePolicyFromFirestore(id);
      showToast(
        `Póliza ${target?.poliza || ''} eliminada de la base de datos compartida`,
        'success'
      );
    } catch (e) {
      console.error(e);
      showToast('Error al eliminar en la nube', 'error');
    }
  };

  const handleConfirmDeleteAll = async () => {
    try {
      setPolicies([]);
      await deleteAllPoliciesFromFirestore();
      showToast('Se han eliminado todos los registros de la base de datos en la nube', 'success');
    } catch (e) {
      console.error(e);
      showToast('Error al vaciar registros en la nube', 'error');
    }
  };

  const handleConfirmResetMonths = async () => {
    try {
      await resetAllMonthsInFirestore(policies, currentUser);
      showToast(
        `¡Nuevo ciclo anual! Meses reiniciados en tiempo real para todo el equipo.`,
        'success'
      );
    } catch (e) {
      console.error(e);
      showToast('Error al reiniciar meses en la nube', 'error');
    }
  };

  const handleUpdateBitacora = async (policyId: number, comments: CommentEntry[]) => {
    try {
      await updatePolicyBitacoraInFirestore(policyId, comments, currentUser);
      showToast('Bitácora actualizada y sincronizada en vivo', 'success');
      if (bitacoraPolicy && bitacoraPolicy.id === policyId) {
        setBitacoraPolicy((prev) =>
          prev ? { ...prev, bitacora: comments, comentarios: comments[0]?.texto || '' } : null
        );
      }
    } catch (e) {
      console.error(e);
      showToast('Error al guardar bitácora en la nube', 'error');
    }
  };

  const handleLogWhatsAppSent = async (policy: Policy, messageSummary: string) => {
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const existingBitacora =
      policy.bitacora && policy.bitacora.length > 0
        ? policy.bitacora
        : policy.comentarios
        ? [
            {
              id: `${policy.id}-initial`,
              fecha: policy.fecha || nowStr.substring(0, 10),
              texto: policy.comentarios,
              autor: policy.updatedBy || currentUser,
            },
          ]
        : [];

    const newEntry: CommentEntry = {
      id: `${Date.now()}-wa`,
      fecha: nowStr,
      texto: messageSummary,
      autor: currentUser,
    };

    await handleUpdateBitacora(policy.id, [newEntry, ...existingBitacora]);
  };

  const handleToggleReminderAtendido = async (policyId: number, commentId: string) => {
    const targetPolicy = policies.find((p) => p.id === policyId);
    if (!targetPolicy) return;

    const currentBitacora =
      targetPolicy.bitacora && targetPolicy.bitacora.length > 0
        ? targetPolicy.bitacora
        : targetPolicy.comentarios
        ? [
            {
              id: `${targetPolicy.id}-initial`,
              fecha: targetPolicy.fecha || new Date().toISOString().substring(0, 10),
              texto: targetPolicy.comentarios,
              autor: targetPolicy.updatedBy || currentUser,
            },
          ]
        : [];

    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const updatedBitacora = currentBitacora.map((c) => {
      if (c.id === commentId) {
        const nextAtendido = !c.recordatorioAtendido;
        const nextEntry: CommentEntry = {
          id: c.id,
          fecha: c.fecha,
          texto: c.texto,
          ...(c.autor ? { autor: c.autor } : {}),
          ...(c.recordatorioFecha ? { recordatorioFecha: c.recordatorioFecha } : {}),
          recordatorioAtendido: nextAtendido,
        };
        if (nextAtendido) {
          nextEntry.recordatorioAtendidoPor = currentUser;
          nextEntry.recordatorioAtendidoFecha = nowStr;
        }
        return nextEntry;
      }
      return c;
    });

    try {
      await updatePolicyBitacoraInFirestore(policyId, updatedBitacora, currentUser);
      showToast('Recordatorio actualizado en la nube', 'success');
      if (bitacoraPolicy && bitacoraPolicy.id === policyId) {
        setBitacoraPolicy((prev) =>
          prev ? { ...prev, bitacora: updatedBitacora } : null
        );
      }
    } catch (e) {
      console.error(e);
      showToast('Error al actualizar recordatorio', 'error');
    }
  };

  const handleDuplicatePolicy = async (policy: Policy) => {
    const maxId = policies.reduce((max, p) => (p.id > max ? p.id : max), 0);
    const newId = maxId + 1;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);

    const newPolicy: Omit<Policy, 'id'> = {
      ...policy,
      poliza: `${policy.poliza}-C`,
      comentarios: policy.comentarios ? `${policy.comentarios} (Duplicado)` : 'Duplicado',
      bitacora: [
        {
          id: `${Date.now()}-dup`,
          fecha: now,
          texto: `Registro duplicado a partir de póliza ${policy.poliza}`,
          autor: currentUser,
        },
        ...(policy.bitacora || []),
      ],
      updatedBy: currentUser,
      updatedAt: now,
    };

    try {
      await savePolicyToFirestore(newPolicy, newId, currentUser);
      showToast(`Póliza duplicada en la nube con número ${policy.poliza}-C`, 'success');
    } catch (e) {
      console.error(e);
      showToast('Error al duplicar póliza', 'error');
    }
  };

  const handleSavePolicy = async (policyData: Omit<Policy, 'id'>, editId?: number) => {
    const targetId =
      editId || policies.reduce((max, p) => (p.id > max ? p.id : max), 0) + 1;

    try {
      await savePolicyToFirestore(policyData, targetId, currentUser);
      showToast(
        editId
          ? 'Póliza actualizada en la nube'
          : 'Nueva póliza agregada a la base de datos compartida',
        'success'
      );
    } catch (e) {
      console.error(e);
      showToast('Error al guardar en el servidor', 'error');
    }
  };

  const handleImportCSV = (file: File) => {
    const maxId = policies.reduce((max, p) => (p.id > max ? p.id : max), 0);
    parseCSVFile(
      file,
      maxId + 1,
      async (newPolicies, count) => {
        try {
          await importPoliciesToFirestore(newPolicies, currentUser);
          showToast(
            `¡Se sincronizaron ${count} pólizas importadas en la nube para todos los usuarios!`,
            'success'
          );
        } catch (e) {
          console.error(e);
          showToast('Error importando pólizas a la base de datos', 'error');
        }
      },
      (error) => {
        showToast(error, 'error');
      }
    );
  };

  const handleImportJSON = (file: File) => {
    const maxId = policies.reduce((max, p) => (p.id > max ? p.id : max), 0);
    parseJSONFile(
      file,
      maxId + 1,
      (parsedPolicies) => {
        if (policies.length === 0) {
          executeImportJSON(parsedPolicies, 'replace', file.name);
        } else {
          setJsonImportData({
            isOpen: true,
            fileName: file.name,
            policies: parsedPolicies,
          });
        }
      },
      (error) => {
        showToast(error, 'error');
      }
    );
  };

  const executeImportJSON = async (
    newPolicies: Policy[],
    mode: 'replace' | 'append',
    _fileName?: string
  ) => {
    try {
      let finalPoliciesToSave: Policy[] = [];

      if (mode === 'replace') {
        await deleteAllPoliciesFromFirestore();
        finalPoliciesToSave = newPolicies;
      } else {
        const maxCurrentId = policies.reduce((max, p) => (p.id > max ? p.id : max), 0);
        let nextId = maxCurrentId + 1;
        finalPoliciesToSave = newPolicies.map((p) => ({
          ...p,
          id: nextId++,
        }));
      }

      await importPoliciesToFirestore(finalPoliciesToSave, currentUser);
      setJsonImportData(null);
      showToast(
        `¡Se sincronizaron ${finalPoliciesToSave.length} pólizas desde JSON en la base de datos compartida!`,
        'success'
      );
    } catch (e) {
      console.error(e);
      showToast('Error al importar archivo JSON a la nube', 'error');
    }
  };

  const handleExportCSV = () => {
    if (policies.length === 0) {
      showToast('No hay pólizas para exportar', 'error');
      return;
    }
    const filename = `cartera_de_clientes_${new Date().toISOString().split('T')[0]}.csv`;
    exportPoliciesToCSV(sortedPolicies.length > 0 ? sortedPolicies : policies, filename);
    showToast(`Cartera exportada (${sortedPolicies.length} registros)`, 'success');
  };

  const handleExportJSON = () => {
    if (policies.length === 0) {
      showToast('No hay pólizas para exportar', 'error');
      return;
    }
    const filename = `cartera_de_clientes_${new Date().toISOString().split('T')[0]}.json`;
    exportPoliciesToJSON(sortedPolicies.length > 0 ? sortedPolicies : policies, filename);
    showToast(`Copia de seguridad JSON descargada (${sortedPolicies.length} registros)`, 'success');
  };

  const handleResetFilters = () => {
    setDebouncedSearchText('');
    setSelectedClave('');
    setSelectedPlan('');
    setSelectedForma('');
    setSelectedEstatus('');
    setSelectedMesRenovacion('');
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#f4f7f6] flex flex-col items-center justify-center p-4 font-sans">
        <Loader2 className="w-8 h-8 text-[#003366] animate-spin mb-3" />
        <p className="text-sm font-semibold text-slate-600">
          Verificando sesión de acceso...
        </p>
      </div>
    );
  }

  if (!loggedInUser) {
    return (
      <LoginScreen
        onLoginSuccess={handleLoginSuccess}
        externalNotice={authNotice}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7f6] text-slate-800 flex flex-col font-sans">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-lg shadow-xl text-sm font-semibold transition-all duration-300 animate-in fade-in slide-in-from-bottom-3 ${
            toast.type === 'success'
              ? 'bg-emerald-950 text-emerald-100 border border-emerald-600'
              : 'bg-rose-950 text-rose-100 border border-rose-600'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Main Top Header with Logo, Cloud Sync, and Authenticated User Controls */}
      <Header
        activeModule={activeModule}
        onChangeModule={setActiveModule}
        loggedInUser={loggedInUser}
        onOpenUserManagement={() => setIsUserManagementOpen(true)}
        onLogout={handleLogout}
        isCloudConnected={isCloudConnected}
        hasPendingWrites={hasPendingWrites}
        isSyncing={isSyncing}
        onForceSync={handleForceSync}
        onOpenAddModal={() => {
          setEditingPolicy(null);
          setIsAddModalOpen(true);
        }}
        onImportCSV={handleImportCSV}
        onImportJSON={handleImportJSON}
        onExportCSV={handleExportCSV}
        onExportJSON={handleExportJSON}
        onOpenResetMonthsModal={() => setIsResetMonthsOpen(true)}
        onOpenDeleteAllModal={() => setIsDeleteAllOpen(true)}
        totalPolicies={policies.length}
      />

      {/* Main Content Area: Módulo separado según selección */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 pb-24 sm:pb-28">
        {activeModule === 'analytics' ? (
          <PaymentAnalyticsView
            policies={policies}
            currentMonthKey={currentMonthKey}
            availableClaves={availableClaves}
            onBackToCartera={() => setActiveModule('cartera')}
            onOpenBitacora={(p) => setBitacoraPolicy(p)}
            onOpenWhatsApp={(p) => setWhatsappPolicy(p)}
          />
        ) : (
          <>
            {/* KPI / Summary Cards */}
            <SummaryStats
              policies={policies}
              currentMonthKey={currentMonthKey}
              onOpenReminders={() => {
                const el = document.getElementById('seccion-recordatorios');
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }}
            />

            {/* Alerta de Recordatorios de Bitácora (Del día y no atendidos) */}
            <RemindersAlert
              policies={policies}
              currentUser={currentUser}
              onOpenBitacora={(p) => setBitacoraPolicy(p)}
              onToggleReminderAtendido={handleToggleReminderAtendido}
              onOpenWhatsApp={(p) => setWhatsappPolicy(p)}
            />

            {/* Filters and Search Bar */}
            <FilterSection
              searchText={searchText}
              onSearchTextChange={setSearchText}
              selectedClave={selectedClave}
              onClaveChange={setSelectedClave}
              availableClaves={availableClaves}
              selectedPlan={selectedPlan}
              onPlanChange={setSelectedPlan}
              selectedForma={selectedForma}
              onFormaChange={setSelectedForma}
              selectedEstatus={selectedEstatus}
              onEstatusChange={setSelectedEstatus}
              selectedMesRenovacion={selectedMesRenovacion}
              onMesRenovacionChange={setSelectedMesRenovacion}
              onResetFilters={handleResetFilters}
              totalFiltered={sortedPolicies.length}
              totalAll={policies.length}
            />

            {/* Policies Interactive Table */}
            <PolicyTable
              policies={sortedPolicies}
              sortColumn={sortColumn}
              sortDirection={sortDirection}
              onSort={handleSort}
              onUpdatePolicy={handleUpdatePolicy}
              onStartDeletePolicy={handleStartDelete}
              onEditPolicy={(p) => {
                setEditingPolicy(p);
                setIsAddModalOpen(true);
              }}
              onDuplicatePolicy={handleDuplicatePolicy}
              onOpenBitacora={(p) => setBitacoraPolicy(p)}
              onOpenWhatsApp={(p) => setWhatsappPolicy(p)}
              activeRenewalMonth={selectedMesRenovacion}
              filterKey={`${debouncedSearchText}|${selectedClave}|${selectedPlan}|${selectedForma}|${selectedEstatus}|${selectedMesRenovacion}|${sortColumn || ''}|${sortDirection}`}
            />
          </>
        )}
      </main>

      {/* Footer with Copyright Notice & Live Status */}
      <footer className="bg-white border-t border-slate-200 py-4 px-6 text-center text-xs text-slate-500 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="font-medium text-slate-600">
            &copy; 2026 Martin Madera Consultores. Todos los derechos reservados.
          </p>
          <div className="flex items-center gap-3 text-slate-400">
            <span className="flex items-center gap-1.5 text-emerald-700 font-semibold">
              <Wifi className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
              Sincronización en vivo activa (3 usuarios)
            </span>
            <span>&bull;</span>
            <div className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-blue-900" />
              <span>Cartera de Clientes Cloud</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Add / Edit Policy Modal (live-synced with latest policy data) */}
      <AddPolicyModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSavePolicy={handleSavePolicy}
        initialPolicy={
          editingPolicy
            ? policies.find((p) => p.id === editingPolicy.id) || editingPolicy
            : null
        }
      />

      {/* Bitácora de Comentarios Modal (live-synced with real-time updates) */}
      <BitacoraModal
        isOpen={Boolean(bitacoraPolicy)}
        policy={
          bitacoraPolicy
            ? policies.find((p) => p.id === bitacoraPolicy.id) || bitacoraPolicy
            : null
        }
        currentUser={currentUser}
        onClose={() => setBitacoraPolicy(null)}
        onUpdateBitacora={handleUpdateBitacora}
      />

      {/* WhatsApp Renewal Message Preview & Launcher Modal */}
      <WhatsAppModal
        isOpen={Boolean(whatsappPolicy)}
        policy={
          whatsappPolicy
            ? policies.find((p) => p.id === whatsappPolicy.id) || whatsappPolicy
            : null
        }
        activeRenewalMonth={selectedMesRenovacion}
        onClose={() => setWhatsappPolicy(null)}
        onLogWhatsAppSent={handleLogWhatsAppSent}
      />

      {/* Single Delete Confirmation Modal (2-Step Double Confirmation) */}
      <DeleteConfirmModal
        isOpen={Boolean(deletePolicyTarget)}
        policy={deletePolicyTarget}
        onClose={() => setDeletePolicyTarget(null)}
        onConfirmDelete={handleConfirmDelete}
      />

      {/* Reset Months for New Year Cycle Modal (2-Step Double Confirmation) */}
      <ResetMonthsModal
        isOpen={isResetMonthsOpen}
        onClose={() => setIsResetMonthsOpen(false)}
        onConfirmReset={handleConfirmResetMonths}
        totalPolicies={policies.length}
      />

      {/* Delete All Records Modal (2-Step Double Confirmation) */}
      <DeleteAllModal
        isOpen={isDeleteAllOpen}
        totalPolicies={policies.length}
        onClose={() => setIsDeleteAllOpen(false)}
        onConfirmDeleteAll={handleConfirmDeleteAll}
      />

      {/* Import JSON Modal (Replace or Append database) */}
      {jsonImportData && (
        <ImportJSONModal
          isOpen={jsonImportData.isOpen}
          fileName={jsonImportData.fileName}
          importedPolicies={jsonImportData.policies}
          existingCount={policies.length}
          onClose={() => setJsonImportData(null)}
          onConfirmImport={(pols, mode) =>
            executeImportJSON(pols, mode, jsonImportData.fileName)
          }
        />
      )}

      {/* Master-Only: User & Password Management Modal */}
      {loggedInUser.role === 'master' && (
        <UserManagementModal
          isOpen={isUserManagementOpen}
          onClose={() => setIsUserManagementOpen(false)}
          users={appUsers}
          loggedInUser={loggedInUser}
          onShowToast={showToast}
        />
      )}
    </div>
  );
}
