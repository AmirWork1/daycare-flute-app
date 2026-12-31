import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { isFirebaseConfigured } from './firebase/config';
import {
  checkAuthRedirectResult,
  signOutUser,
  subscribeToAuthChanges,
} from './firebase/auth';
import {
  addClient,
  addEntry,
  checkUserAllowed,
  deleteClient,
  deleteEntry,
  subscribeToClients,
  subscribeToEntries,
  updateClient,
  updateEntry,
} from './firebase/firestore';
import type { AppTab, Client, ClientInput, Entry, EntryInput } from './types/models';
import { SetupNotice } from './components/SetupNotice';
import { LoginScreen } from './components/LoginScreen';
import { AccessPendingScreen } from './components/AccessPendingScreen';
import { Layout } from './components/Layout';
import { DailyEntryScreen } from './components/DailyEntryScreen';
import { ClientsScreen } from './components/ClientsScreen';
import { MonthlySummaryScreen } from './components/MonthlySummaryScreen';
import { Toast, type ToastMessage } from './components/Toast';

type AccessStatus = 'idle' | 'checking' | 'allowed' | 'denied';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [accessStatus, setAccessStatus] = useState<AccessStatus>('idle');
  const [accessError, setAccessError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('daily');
  const [clients, setClients] = useState<Client[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, text, type });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3200);
  }, []);

  const verifyAccess = useCallback(async (currentUser: User) => {
    setAccessStatus('checking');
    setAccessError(null);
    try {
      const allowed = await checkUserAllowed(currentUser.email);
      setAccessStatus(allowed ? 'allowed' : 'denied');
    } catch (err: unknown) {
      console.error('Error checking allowedUsers:', err);
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      setAccessError(
        code === 'permission-denied'
          ? 'לא ניתן לבדוק הרשאות (permission-denied). ודאו שפרסמתם את הקובץ firestore.rules המעודכן ב-Firebase Console.'
          : 'אירעה שגיאה בבדיקת הרשאת הגישה. נסו שוב.'
      );
      setAccessStatus('denied');
    }
  }, []);

  // האזנה למצב ההתחברות וקליטת Redirect במידה ומופעל
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthLoading(false);
      return;
    }

    checkAuthRedirectResult().catch((err) => {
      console.error('Redirect auth error:', err);
    });

    const unsubscribe = subscribeToAuthChanges((currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      if (currentUser) {
        verifyAccess(currentUser);
      } else {
        setAccessStatus('idle');
        setAccessError(null);
      }
    });

    return unsubscribe;
  }, [verifyAccess]);

  // סנכרון בזמן אמת של לקוחות ורישומים של המשתמש המאושר בלבד
  useEffect(() => {
    if (!user || accessStatus !== 'allowed') {
      setClients([]);
      setEntries([]);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    let clientsLoaded = false;
    let entriesLoaded = false;

    const markLoaded = () => {
      if (clientsLoaded && entriesLoaded) {
        setDataLoading(false);
      }
    };

    const unsubClients = subscribeToClients(
      user.uid,
      (list) => {
        setClients(list);
        clientsLoaded = true;
        markLoaded();
      },
      () => {
        clientsLoaded = true;
        markLoaded();
        showToast('שגיאה בטעינת הלקוחות. בדקו את כללי האבטחה ב-Firestore.', 'error');
      }
    );

    const unsubEntries = subscribeToEntries(
      user.uid,
      (list) => {
        setEntries(list);
        entriesLoaded = true;
        markLoaded();
      },
      () => {
        entriesLoaded = true;
        markLoaded();
        showToast('שגיאה בטעינת הרישומים. בדקו את כללי האבטחה ב-Firestore.', 'error');
      }
    );

    return () => {
      unsubClients();
      unsubEntries();
    };
  }, [user, accessStatus, showToast]);

  async function handleSignOut() {
    try {
      await signOutUser();
      setActiveTab('daily');
    } catch {
      showToast('שגיאה בהתנתקות מהחשבון', 'error');
    }
  }

  async function handleAddClient(input: ClientInput) {
    if (!user) return;
    try {
      await addClient(user.uid, input);
      showToast(`הלקוח ${input.childName} נוסף בהצלחה`);
    } catch {
      showToast('לא ניתן לשמור את הלקוח. נסו שוב.', 'error');
      throw new Error('Failed to add client');
    }
  }

  async function handleUpdateClient(clientId: string, input: ClientInput) {
    if (!user) return;
    try {
      await updateClient(user.uid, clientId, input);
      showToast(`פרטי ${input.childName} עודכנו בהצלחה`);
    } catch {
      showToast('לא ניתן לעדכן את פרטי הלקוח.', 'error');
      throw new Error('Failed to update client');
    }
  }

  async function handleDeleteClient(clientId: string) {
    if (!user) return;
    try {
      await deleteClient(user.uid, clientId);
      showToast('הלקוח הוסר מהרשימה');
    } catch {
      showToast('לא ניתן למחוק את הלקוח.', 'error');
      throw new Error('Failed to delete client');
    }
  }

  async function handleAddEntry(input: EntryInput) {
    if (!user) return;
    try {
      await addEntry(user.uid, input);
      showToast(
        input.isCancellation ? 'ביטול יום (חצי מחיר) נשמר בהצלחה' : 'הרישום נשמר בהצלחה'
      );
    } catch {
      showToast('לא ניתן לשמור את הרישום.', 'error');
      throw new Error('Failed to add entry');
    }
  }

  async function handleCancelDayFromClient(input: EntryInput, childName: string) {
    if (!user) return;
    try {
      await addEntry(user.uid, input);
      showToast(`נרשם ביטול יום (50%) עבור ${childName}`);
    } catch {
      showToast('לא ניתן לשמור את ביטול היום.', 'error');
      throw new Error('Failed to save day cancellation');
    }
  }

  async function handleUpdateEntry(entryId: string, input: EntryInput) {
    if (!user) return;
    try {
      await updateEntry(user.uid, entryId, input);
      showToast('הרישום עודכן בהצלחה');
    } catch {
      showToast('לא ניתן לעדכן את הרישום.', 'error');
      throw new Error('Failed to update entry');
    }
  }

  async function handleDeleteEntry(entryId: string) {
    if (!user) return;
    try {
      await deleteEntry(user.uid, entryId);
      showToast('הרישום נמחק');
    } catch {
      showToast('לא ניתן למחוק את הרישום.', 'error');
      throw new Error('Failed to delete entry');
    }
  }

  if (!isFirebaseConfigured) {
    return <SetupNotice />;
  }

  if (authLoading || (user && accessStatus === 'checking')) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
        <span className="text-sm font-medium">
          {authLoading ? 'טוען את האפליקציה...' : 'בודק הרשאת גישה...'}
        </span>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  if (accessStatus !== 'allowed') {
    return (
      <AccessPendingScreen
        user={user}
        errorDetails={accessError}
        onRetry={() => verifyAccess(user)}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <>
      <Toast toast={toast} />
      <Layout
        user={user}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onSignOut={handleSignOut}
      >
        {dataLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-7 h-7 animate-spin text-teal-600" />
            <span className="text-xs font-medium">טוען נתונים מהענן...</span>
          </div>
        ) : (
          <>
            {activeTab === 'daily' && (
              <DailyEntryScreen
                clients={clients}
                entries={entries}
                onAddEntry={handleAddEntry}
                onUpdateEntry={handleUpdateEntry}
                onDeleteEntry={handleDeleteEntry}
                onNavigateToClients={() => setActiveTab('clients')}
              />
            )}

            {activeTab === 'clients' && (
              <ClientsScreen
                clients={clients}
                onAddClient={handleAddClient}
                onUpdateClient={handleUpdateClient}
                onDeleteClient={handleDeleteClient}
                onCancelDayEntry={handleCancelDayFromClient}
              />
            )}

            {activeTab === 'summary' && (
              <MonthlySummaryScreen
                clients={clients}
                entries={entries}
                onCopySuccess={(msg) => showToast(msg)}
              />
            )}
          </>
        )}
      </Layout>
    </>
  );
}

export default App;
