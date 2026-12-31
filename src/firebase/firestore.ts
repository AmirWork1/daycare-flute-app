import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from './config';
import type { Client, ClientInput, Entry, EntryInput } from '../types/models';

function requireDb() {
  if (!db) {
    throw new Error('Firestore אינו מוגדר. יש לבדוק את קובץ ה-.env');
  }
  return db;
}

/**
 * בודק האם כתובת האימייל של המשתמש מאושרת לשימוש באפליקציה
 * (קיים מסמך תחת allowedUsers/{email_in_lowercase} ב-Firestore).
 */
export async function checkUserAllowed(email: string | null): Promise<boolean> {
  if (!email) return false;
  const normalizedEmail = email.trim().toLowerCase();
  const ref = doc(requireDb(), 'allowedUsers', normalizedEmail);
  const snap = await getDoc(ref);
  return snap.exists();
}

function clientsCollection(uid: string) {
  return collection(requireDb(), 'users', uid, 'clients');
}

function entriesCollection(uid: string) {
  return collection(requireDb(), 'users', uid, 'entries');
}

export function subscribeToClients(
  uid: string,
  onData: (clients: Client[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const q = query(clientsCollection(uid), orderBy('childName', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Client[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          parentName: String(data.parentName ?? ''),
          childName: String(data.childName ?? ''),
          phone: String(data.phone ?? ''),
          serviceType: data.serviceType === 'flute' ? 'flute' : 'daycare',
          rates: {
            daily: Number(data.rates?.daily ?? 0),
            flute30: Number(data.rates?.flute30 ?? 0),
            flute45: Number(data.rates?.flute45 ?? 0),
          },
          createdAt: typeof data.createdAt === 'number' ? data.createdAt : undefined,
          updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : undefined,
        };
      });
      onData(list);
    },
    (error) => {
      console.error('Error loading clients:', error);
      onError?.(error);
    }
  );
}

export function subscribeToEntries(
  uid: string,
  onData: (entries: Entry[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const q = query(entriesCollection(uid), orderBy('date', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Entry[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const st =
          data.serviceType === 'flute_30' || data.serviceType === 'flute_45'
            ? data.serviceType
            : 'daycare';
        return {
          id: docSnap.id,
          clientId: String(data.clientId ?? ''),
          date: String(data.date ?? ''),
          serviceType: st,
          priceSnapshot: Number(data.priceSnapshot ?? 0),
          isCancellation: Boolean(data.isCancellation),
          notes: data.notes ? String(data.notes) : undefined,
          createdAt: typeof data.createdAt === 'number' ? data.createdAt : undefined,
        };
      });
      onData(list);
    },
    (error) => {
      console.error('Error loading entries:', error);
      onError?.(error);
    }
  );
}

export async function addClient(uid: string, input: ClientInput): Promise<string> {
  const now = Date.now();
  const docRef = await addDoc(clientsCollection(uid), {
    parentName: input.parentName.trim(),
    childName: input.childName.trim(),
    phone: input.phone.trim(),
    serviceType: input.serviceType,
    rates: {
      daily: Number(input.rates.daily) || 0,
      flute30: Number(input.rates.flute30) || 0,
      flute45: Number(input.rates.flute45) || 0,
    },
    createdAt: now,
    updatedAt: now,
  });
  return docRef.id;
}

export async function updateClient(
  uid: string,
  clientId: string,
  input: ClientInput
): Promise<void> {
  const ref = doc(requireDb(), 'users', uid, 'clients', clientId);
  await updateDoc(ref, {
    parentName: input.parentName.trim(),
    childName: input.childName.trim(),
    phone: input.phone.trim(),
    serviceType: input.serviceType,
    rates: {
      daily: Number(input.rates.daily) || 0,
      flute30: Number(input.rates.flute30) || 0,
      flute45: Number(input.rates.flute45) || 0,
    },
    updatedAt: Date.now(),
  });
}

export async function deleteClient(uid: string, clientId: string): Promise<void> {
  const ref = doc(requireDb(), 'users', uid, 'clients', clientId);
  await deleteDoc(ref);
}

export async function addEntry(uid: string, input: EntryInput): Promise<string> {
  const payload: Record<string, unknown> = {
    clientId: input.clientId,
    date: input.date,
    serviceType: input.serviceType,
    priceSnapshot: Number(input.priceSnapshot) || 0,
    isCancellation: Boolean(input.isCancellation),
    createdAt: Date.now(),
  };
  if (input.notes && input.notes.trim()) {
    payload.notes = input.notes.trim();
  }
  const docRef = await addDoc(entriesCollection(uid), payload);
  return docRef.id;
}

export async function updateEntry(
  uid: string,
  entryId: string,
  input: EntryInput
): Promise<void> {
  const ref = doc(requireDb(), 'users', uid, 'entries', entryId);
  await updateDoc(ref, {
    clientId: input.clientId,
    date: input.date,
    serviceType: input.serviceType,
    priceSnapshot: Number(input.priceSnapshot) || 0,
    isCancellation: Boolean(input.isCancellation),
    notes: input.notes?.trim() ?? '',
  });
}

export async function deleteEntry(uid: string, entryId: string): Promise<void> {
  const ref = doc(requireDb(), 'users', uid, 'entries', entryId);
  await deleteDoc(ref);
}
