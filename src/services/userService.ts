import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  deleteDoc,
  DocumentData,
  Unsubscribe,
} from 'firebase/firestore';
import { db, buildFirestoreErrorInfo, handleFirestoreError, OperationType } from '../lib/firebase';
import { AppUser, UserRole } from '../types/user';

const USERS_COLLECTION = 'app_users';
export const MASTER_USER_ID = 'master';

const formatCurrentTimestamp = () => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}`;
};

export const DEFAULT_MASTER_USER: AppUser = {
  id: MASTER_USER_ID,
  username: 'Raul',
  password: 'Ramirez27*',
  displayName: 'Raul Ramirez',
  role: 'master',
  active: true,
};

function mapDocToUser(id: string, data: DocumentData): AppUser {
  const role: UserRole = data.role === 'master' ? 'master' : 'advisor';
  return {
    id: String(data.id || id),
    username: String(data.username || ''),
    password: String(data.password || ''),
    displayName: String(data.displayName || data.username || 'Asesor'),
    role,
    active: data.active !== false,
    createdAt: data.createdAt ? String(data.createdAt) : '',
    updatedAt: data.updatedAt ? String(data.updatedAt) : '',
  };
}

/**
 * Ensures the primary master user document exists in Cloud Firestore.
 * Idempotent: if 'master' already exists, leaves any customized password/username intact.
 */
export async function ensureMasterUserExists(): Promise<void> {
  const path = `${USERS_COLLECTION}/${MASTER_USER_ID}`;
  try {
    const masterRef = doc(db, USERS_COLLECTION, MASTER_USER_ID);
    const snap = await getDoc(masterRef);
    if (!snap.exists()) {
      const now = formatCurrentTimestamp();
      await setDoc(masterRef, {
        ...DEFAULT_MASTER_USER,
        createdAt: now,
        updatedAt: now,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

/**
 * Fetches a user by ID from Firestore (used for session restoration).
 */
export async function getUserById(userId: string): Promise<AppUser | null> {
  const path = `${USERS_COLLECTION}/${userId}`;
  try {
    const snap = await getDoc(doc(db, USERS_COLLECTION, userId));
    if (!snap.exists()) return null;
    return mapDocToUser(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

/**
 * Authenticates username and password against Cloud Firestore app_users collection.
 */
export async function authenticateUser(
  usernameInput: string,
  passwordInput: string
): Promise<{ ok: boolean; user?: AppUser; error?: string }> {
  const cleanUsername = usernameInput.trim().toLowerCase();
  if (!cleanUsername || !passwordInput) {
    return { ok: false, error: 'Ingresa tu usuario y contraseña.' };
  }

  try {
    await ensureMasterUserExists();
    const snapshot = await getDocs(collection(db, USERS_COLLECTION));
    let matched: AppUser | null = null;

    snapshot.forEach((d) => {
      const u = mapDocToUser(d.id, d.data());
      if (u.username.trim().toLowerCase() === cleanUsername) {
        matched = u;
      }
    });

    if (!matched) {
      return { ok: false, error: 'Usuario o contraseña incorrectos.' };
    }

    const foundUser = matched as AppUser;
    if (foundUser.password !== passwordInput) {
      return { ok: false, error: 'Usuario o contraseña incorrectos.' };
    }

    if (!foundUser.active) {
      return {
        ok: false,
        error: 'Tu cuenta se encuentra desactivada. Contacta al usuario maestro.',
      };
    }

    return { ok: true, user: foundUser };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, USERS_COLLECTION);
    return {
      ok: false,
      error: 'Error al verificar credenciales en la nube. Intenta de nuevo.',
    };
  }
}

/**
 * Subscribes in real-time to all users in app_users.
 */
export function subscribeToAppUsers(
  onUpdate: (users: AppUser[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const colRef = collection(db, USERS_COLLECTION);

  return onSnapshot(
    colRef,
    (snapshot) => {
      if (snapshot.empty) {
        ensureMasterUserExists().catch(console.error);
        onUpdate([]);
        return;
      }

      const list: AppUser[] = [];
      snapshot.forEach((d) => {
        list.push(mapDocToUser(d.id, d.data()));
      });

      list.sort((a, b) => {
        if (a.id === MASTER_USER_ID) return -1;
        if (b.id === MASTER_USER_ID) return 1;
        if (a.role !== b.role) return a.role === 'master' ? -1 : 1;
        return a.displayName.localeCompare(b.displayName);
      });

      onUpdate(list);
    },
    (error) => {
      buildFirestoreErrorInfo(error, OperationType.LIST, USERS_COLLECTION);
      if (onError) onError(error);
    }
  );
}

/**
 * Creates or updates a user in Cloud Firestore.
 * Sanitizes strings and enforces blueprint constraints.
 */
export async function saveAppUserToFirestore(
  userData: Omit<AppUser, 'createdAt' | 'updatedAt'> & { createdAt?: string }
): Promise<void> {
  const safeId = userData.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!safeId) {
    throw new Error('Identificador de usuario inválido.');
  }

  const path = `${USERS_COLLECTION}/${safeId}`;
  const now = formatCurrentTimestamp();

  const payload: AppUser = {
    id: safeId,
    username: userData.username.trim().slice(0, 64),
    password: userData.password.slice(0, 128),
    displayName: userData.displayName.trim().slice(0, 128),
    role: userData.id === MASTER_USER_ID ? 'master' : userData.role,
    active: userData.id === MASTER_USER_ID ? true : Boolean(userData.active),
    createdAt: (userData.createdAt || now).slice(0, 64),
    updatedAt: now,
  };

  try {
    const docRef = doc(db, USERS_COLLECTION, safeId);
    await setDoc(docRef, payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

/**
 * Permanently deletes a non-master user from Firestore.
 */
export async function deleteAppUserFromFirestore(userId: string): Promise<void> {
  if (userId === MASTER_USER_ID) {
    throw new Error('No se puede eliminar la cuenta maestra principal.');
  }
  const path = `${USERS_COLLECTION}/${userId}`;
  try {
    await deleteDoc(doc(db, USERS_COLLECTION, userId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    throw error;
  }
}
