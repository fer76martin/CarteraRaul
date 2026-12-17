import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  deleteDoc,
  writeBatch,
  getDocs,
  getDocsFromServer,
  DocumentData,
  Unsubscribe,
} from 'firebase/firestore';
import {
  db,
  buildFirestoreErrorInfo,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { Policy, CommentEntry } from '../types/policy';

const POLICIES_COLLECTION = 'policies';
const BATCH_CHUNK_SIZE = 450;

const formatCurrentTimestamp = () => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}`;
};

/**
 * Recursively strips `undefined` properties from objects and arrays so Firestore
 * writes never fail due to unsupported `undefined` values.
 */
export function sanitizeForFirestore<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  if (input !== null && typeof input === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (v !== undefined) {
        cleaned[k] = sanitizeForFirestore(v);
      }
    }
    return cleaned as T;
  }
  return input;
}

function mapSnapshotDocToPolicy(dId: string, data: DocumentData): Policy {
  return {
    id: Number(data.id) || Number(dId),
    clave: data.clave || '',
    poliza: data.poliza || '',
    contratante: data.contratante || '',
    asegurado: data.asegurado || '',
    telefono: data.telefono || '',
    prefijoTelefono: data.prefijoTelefono || '+52',
    plan: data.plan || '',
    metodo: data.metodo || 'Cargo automático',
    forma: data.forma || 'Mensual',
    estatus: data.estatus || 'En Vigor',
    fecha: data.fecha || '',
    fechaCobro: data.fechaCobro || '',
    comentarios: data.comentarios || '',
    bitacora: Array.isArray(data.bitacora) ? data.bitacora : [],
    ene: data.ene ?? '',
    feb: data.feb ?? '',
    mar: data.mar ?? '',
    abr: data.abr ?? '',
    may: data.may ?? '',
    jun: data.jun ?? '',
    jul: data.jul ?? '',
    ago: data.ago ?? '',
    sep: data.sep ?? '',
    oct: data.oct ?? '',
    nov: data.nov ?? '',
    dic: data.dic ?? '',
    updatedBy: data.updatedBy || '',
    updatedAt: data.updatedAt || '',
  };
}

export interface SyncStatusMeta {
  fromCache: boolean;
  hasPendingWrites: boolean;
}

/**
 * Subscribes in real-time to the shared policies collection.
 * Includes metadata changes so UI knows whether data is confirmed on server or pending offline.
 */
export function subscribeToPolicies(
  onUpdate: (policies: Policy[], meta?: SyncStatusMeta) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const colRef = collection(db, POLICIES_COLLECTION);

  return onSnapshot(
    colRef,
    { includeMetadataChanges: true },
    (snapshot) => {
      const meta: SyncStatusMeta = {
        fromCache: snapshot.metadata.fromCache,
        hasPendingWrites: snapshot.metadata.hasPendingWrites,
      };

      if (snapshot.empty) {
        onUpdate([], meta);
        return;
      }

      const policies: Policy[] = [];
      snapshot.forEach((d) => {
        policies.push(mapSnapshotDocToPolicy(d.id, d.data() as DocumentData));
      });

      // Sort by policy ID descending
      policies.sort((a, b) => b.id - a.id);
      onUpdate(policies, meta);
    },
    (error) => {
      buildFirestoreErrorInfo(error, OperationType.GET, POLICIES_COLLECTION);
      if (onError) onError(error);
    }
  );
}

/**
 * Forces a direct read from Firestore server (bypassing cache) for manual sync verification.
 */
export async function fetchPoliciesFromServer(): Promise<Policy[]> {
  try {
    const snapshot = await getDocsFromServer(collection(db, POLICIES_COLLECTION));
    const policies: Policy[] = [];
    snapshot.forEach((d) => {
      policies.push(mapSnapshotDocToPolicy(d.id, d.data() as DocumentData));
    });
    policies.sort((a, b) => b.id - a.id);
    return policies;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, POLICIES_COLLECTION);
  }
}

/**
 * Saves or updates a policy in Cloud Firestore with author tracking.
 */
export async function savePolicyToFirestore(
  policyData: Omit<Policy, 'id'>,
  id: number,
  authorName: string
): Promise<void> {
  const path = `${POLICIES_COLLECTION}/${id}`;
  const now = formatCurrentTimestamp();

  const fullPolicy = sanitizeForFirestore<Policy>({
    ...policyData,
    id,
    updatedBy: authorName,
    updatedAt: now,
  });

  try {
    const docRef = doc(db, POLICIES_COLLECTION, String(id));
    await setDoc(docRef, fullPolicy, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Updates a single field directly in Firestore in real time.
 */
export async function updatePolicyFieldInFirestore(
  id: number,
  field: keyof Policy,
  value: string,
  authorName: string
): Promise<void> {
  const path = `${POLICIES_COLLECTION}/${id}`;
  const now = formatCurrentTimestamp();

  try {
    const docRef = doc(db, POLICIES_COLLECTION, String(id));
    await setDoc(
      docRef,
      sanitizeForFirestore({
        [field]: value ?? '',
        updatedBy: authorName,
        updatedAt: now,
      }),
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Updates the bitácora for a policy in Firestore.
 */
export async function updatePolicyBitacoraInFirestore(
  id: number,
  bitacora: CommentEntry[],
  authorName: string
): Promise<void> {
  const path = `${POLICIES_COLLECTION}/${id}`;
  const now = formatCurrentTimestamp();
  const cleanBitacora = sanitizeForFirestore(bitacora);
  const latestComment = cleanBitacora.length > 0 ? cleanBitacora[0].texto : '';

  try {
    const docRef = doc(db, POLICIES_COLLECTION, String(id));
    await setDoc(
      docRef,
      {
        bitacora: cleanBitacora,
        comentarios: latestComment,
        updatedBy: authorName,
        updatedAt: now,
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Deletes a policy from Firestore permanently.
 */
export async function deletePolicyFromFirestore(id: number): Promise<void> {
  const path = `${POLICIES_COLLECTION}/${id}`;
  try {
    const docRef = doc(db, POLICIES_COLLECTION, String(id));
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Resets all month statuses across all policies to "" ("sin seleccion").
 * Chunked to respect Firestore's 500-write batch limit.
 */
export async function resetAllMonthsInFirestore(
  policies: Policy[],
  authorName: string
): Promise<void> {
  const path = POLICIES_COLLECTION;
  const now = formatCurrentTimestamp();

  try {
    for (let i = 0; i < policies.length; i += BATCH_CHUNK_SIZE) {
      const chunk = policies.slice(i, i + BATCH_CHUNK_SIZE);
      const batch = writeBatch(db);
      chunk.forEach((p) => {
        const docRef = doc(db, POLICIES_COLLECTION, String(p.id));
        batch.set(
          docRef,
          {
            ene: '',
            feb: '',
            mar: '',
            abr: '',
            may: '',
            jun: '',
            jul: '',
            ago: '',
            sep: '',
            oct: '',
            nov: '',
            dic: '',
            updatedBy: authorName,
            updatedAt: now,
          },
          { merge: true }
        );
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Deletes all policies from the shared database permanently.
 * Chunked to respect Firestore's 500-write batch limit.
 */
export async function deleteAllPoliciesFromFirestore(): Promise<void> {
  const path = POLICIES_COLLECTION;
  try {
    const snapshot = await getDocs(collection(db, POLICIES_COLLECTION));
    if (snapshot.empty) return;

    const docs = snapshot.docs;
    for (let i = 0; i < docs.length; i += BATCH_CHUNK_SIZE) {
      const chunk = docs.slice(i, i + BATCH_CHUNK_SIZE);
      const batch = writeBatch(db);
      chunk.forEach((d) => {
        batch.delete(d.ref);
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Batch import policies from CSV or JSON into Cloud Firestore.
 * Chunked to respect Firestore's 500-write batch limit and sanitized against undefined values.
 */
export async function importPoliciesToFirestore(
  policies: Policy[],
  authorName: string
): Promise<void> {
  const path = POLICIES_COLLECTION;
  const now = formatCurrentTimestamp();

  try {
    for (let i = 0; i < policies.length; i += BATCH_CHUNK_SIZE) {
      const chunk = policies.slice(i, i + BATCH_CHUNK_SIZE);
      const batch = writeBatch(db);
      chunk.forEach((p) => {
        const docRef = doc(db, POLICIES_COLLECTION, String(p.id));
        batch.set(
          docRef,
          sanitizeForFirestore({
            ...p,
            updatedBy: authorName,
            updatedAt: now,
          }),
          { merge: true }
        );
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

const SETTINGS_COLLECTION = 'settings';
const TEAM_MEMBERS_DOC = 'team_members';

export const DEFAULT_TEAM_MEMBERS = ['Raul Ramirez', 'Asesor 2', 'Asesor 3'];

export function subscribeToTeamMembers(
  onUpdate: (members: string[]) => void
): Unsubscribe {
  const docRef = doc(db, SETTINGS_COLLECTION, TEAM_MEMBERS_DOC);
  return onSnapshot(
    docRef,
    (snap) => {
      if (snap.exists() && Array.isArray(snap.data()?.members)) {
        onUpdate(snap.data().members);
      }
    },
    (err) => {
      console.warn('Error leyendo miembros del equipo en Firestore:', err);
    }
  );
}

export async function saveTeamMembersToFirestore(members: string[]): Promise<void> {
  const docRef = doc(db, SETTINGS_COLLECTION, TEAM_MEMBERS_DOC);
  try {
    await setDoc(docRef, { members, updatedAt: formatCurrentTimestamp() }, { merge: true });
  } catch (err) {
    console.error('Error guardando nombres de asesores en Firestore:', err);
  }
}
