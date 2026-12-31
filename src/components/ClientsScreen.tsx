import { useMemo, useState, type FormEvent } from 'react';
import {
  Baby,
  CalendarX2,
  Edit3,
  Music,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  Client,
  ClientInput,
  ClientServiceType,
  EntryInput,
  EntryServiceType,
} from '../types/models';
import {
  ENTRY_SERVICE_SHORT_LABELS,
  formatCurrency,
  getDefaultEntryServiceForClient,
  getRateForService,
  getTodayDateString,
} from '../utils/formatters';

interface ClientsScreenProps {
  clients: Client[];
  onAddClient: (input: ClientInput) => Promise<void>;
  onUpdateClient: (clientId: string, input: ClientInput) => Promise<void>;
  onDeleteClient: (clientId: string) => Promise<void>;
  onCancelDayEntry: (input: EntryInput, childName: string) => Promise<void>;
}

type FilterType = 'all' | ClientServiceType;

interface FormState {
  parentName: string;
  childName: string;
  phone: string;
  serviceType: ClientServiceType;
  daily: string;
  flute30: string;
  flute45: string;
}

const EMPTY_FORM: FormState = {
  parentName: '',
  childName: '',
  phone: '',
  serviceType: 'daycare',
  daily: '',
  flute30: '',
  flute45: '',
};

interface CancelDayState {
  client: Client;
  date: string;
  serviceType: EntryServiceType;
  price: string;
  notes: string;
}

function halfOf(rate: number): number {
  return Math.round((rate / 2) * 100) / 100;
}

export function ClientsScreen({
  clients,
  onAddClient,
  onUpdateClient,
  onDeleteClient,
  onCancelDayEntry,
}: ClientsScreenProps) {
  const [filter, setFilter] = useState<FilterType>('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [cancelModal, setCancelModal] = useState<CancelDayState | null>(null);
  const [savingCancel, setSavingCancel] = useState(false);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (filter !== 'all' && c.serviceType !== filter) return false;
      if (!q) return true;
      return (
        c.childName.toLowerCase().includes(q) ||
        c.parentName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
      );
    });
  }, [clients, filter, search]);

  function openAddModal() {
    setEditingClient(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEditModal(client: Client) {
    setEditingClient(client);
    setForm({
      parentName: client.parentName,
      childName: client.childName,
      phone: client.phone,
      serviceType: client.serviceType,
      daily: client.rates.daily ? String(client.rates.daily) : '',
      flute30: client.rates.flute30 ? String(client.rates.flute30) : '',
      flute45: client.rates.flute45 ? String(client.rates.flute45) : '',
    });
    setModalOpen(true);
  }

  function openCancelDayModal(client: Client) {
    const defaultService = getDefaultEntryServiceForClient(client);
    const fullRate = getRateForService(client, defaultService);
    const halfRate = halfOf(fullRate);
    setCancelModal({
      client,
      date: getTodayDateString(),
      serviceType: defaultService,
      price: halfRate > 0 ? String(halfRate) : '',
      notes: '',
    });
  }

  function handleCancelServiceChange(newService: EntryServiceType) {
    if (!cancelModal) return;
    const fullRate = getRateForService(cancelModal.client, newService);
    const halfRate = halfOf(fullRate);
    setCancelModal({
      ...cancelModal,
      serviceType: newService,
      price: halfRate > 0 ? String(halfRate) : '',
    });
  }

  async function handleConfirmCancelDay(e: FormEvent) {
    e.preventDefault();
    if (!cancelModal || !cancelModal.date) return;
    const numericPrice = Number(cancelModal.price);
    if (Number.isNaN(numericPrice) || numericPrice < 0) return;

    setSavingCancel(true);
    try {
      await onCancelDayEntry(
        {
          clientId: cancelModal.client.id,
          date: cancelModal.date,
          serviceType: cancelModal.serviceType,
          priceSnapshot: numericPrice,
          isCancellation: true,
          notes: cancelModal.notes.trim() || undefined,
        },
        cancelModal.client.childName
      );
      setCancelModal(null);
    } finally {
      setSavingCancel(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.parentName.trim() || !form.childName.trim()) return;

    setSaving(true);
    try {
      const payload: ClientInput = {
        parentName: form.parentName.trim(),
        childName: form.childName.trim(),
        phone: form.phone.trim(),
        serviceType: form.serviceType,
        rates: {
          daily: Number(form.daily) || 0,
          flute30: Number(form.flute30) || 0,
          flute45: Number(form.flute45) || 0,
        },
      };

      if (editingClient) {
        await onUpdateClient(editingClient.id, payload);
      } else {
        await onAddClient(payload);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await onDeleteClient(confirmDelete.id);
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">ניהול לקוחות</h2>
          <p className="text-xs text-slate-500">
            {clients.length === 0
              ? 'טרם נוספו לקוחות'
              : `סה״כ ${clients.length} לקוחות פעילים`}
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-teal-600 hover:bg-teal-700 active:scale-[0.98] text-white text-xs font-bold shadow-sm shadow-teal-600/20 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>לקוח חדש</span>
        </button>
      </div>

      {/* Search & Filter */}
      {clients.length > 0 && (
        <div className="space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="חיפוש לפי שם ילד, הורה או טלפון..."
              className="w-full h-11 pr-10 pl-4 rounded-2xl bg-white border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
            />
          </div>

          <div className="flex items-center gap-2">
            {(
              [
                { id: 'all', label: 'הכל' },
                { id: 'daycare', label: 'תינוקייה' },
                { id: 'flute', label: 'חליל צד' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  filter === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Client List */}
      {clients.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-8 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
            <Users className="w-7 h-7" />
          </div>
          <p className="text-sm font-bold text-slate-800">רשימת הלקוחות ריקה</p>
          <p className="text-xs text-slate-500">
            לחצו על &quot;לקוח חדש&quot; כדי לשמור פרטי הורים, ילדים ותעריפים אישיים.
          </p>
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
          לא נמצאו לקוחות התואמים לסינון.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredClients.map((client) => {
            const isDaycare = client.serviceType === 'daycare';
            const defaultService = getDefaultEntryServiceForClient(client);
            const defaultHalfPrice = halfOf(getRateForService(client, defaultService));

            return (
              <div
                key={client.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                        isDaycare
                          ? 'bg-teal-50 text-teal-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {isDaycare ? (
                        <Baby className="w-5 h-5" />
                      ) : (
                        <Music className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold text-slate-900 truncate">
                          {client.childName}
                        </h3>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isDaycare
                              ? 'bg-teal-50 text-teal-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {isDaycare ? 'תינוקייה' : 'חליל צד'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        הורה: {client.parentName}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(client)}
                      aria-label="ערוך לקוח"
                      className="w-9 h-9 rounded-xl text-slate-400 hover:text-teal-700 hover:bg-teal-50 flex items-center justify-center transition cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(client)}
                      aria-label="מחק לקוח"
                      className="w-9 h-9 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Phone & Rates */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  {client.phone ? (
                    <a
                      href={`tel:${client.phone}`}
                      dir="ltr"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-teal-700"
                    >
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{client.phone}</span>
                    </a>
                  ) : (
                    <span className="text-xs text-slate-400">ללא מספר טלפון</span>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5">
                    {client.rates.daily > 0 && (
                      <span className="text-[11px] font-semibold bg-teal-50 text-teal-800 px-2.5 py-1 rounded-lg">
                        יומי: {formatCurrency(client.rates.daily)}
                      </span>
                    )}
                    {client.rates.flute30 > 0 && (
                      <span className="text-[11px] font-semibold bg-amber-50 text-amber-800 px-2.5 py-1 rounded-lg">
                        30 דק׳: {formatCurrency(client.rates.flute30)}
                      </span>
                    )}
                    {client.rates.flute45 > 0 && (
                      <span className="text-[11px] font-semibold bg-indigo-50 text-indigo-800 px-2.5 py-1 rounded-lg">
                        45 דק׳: {formatCurrency(client.rates.flute45)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Quick Half-Price Day Cancellation Button per Client */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => openCancelDayModal(client)}
                    className="w-full h-10 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200/80 text-rose-700 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <CalendarX2 className="w-4 h-4" />
                    <span>
                      ביטול יום (חיוב חצי מחיר
                      {defaultHalfPrice > 0 ? ` – ${formatCurrency(defaultHalfPrice)}` : ''})
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cancel Day (Half Price) Modal */}
      {cancelModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-rose-50/60">
              <div className="flex items-center gap-2 text-rose-700">
                <CalendarX2 className="w-5 h-5" />
                <h3 className="text-base font-extrabold">
                  ביטול יום – {cancelModal.client.childName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCancelModal(null)}
                className="w-8 h-8 rounded-xl text-slate-400 hover:bg-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmCancelDay} className="p-5 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                הלקוח היה אמור להגיע ולא הגיע? הרישום יישמר בסיכום החודשי כ<strong>ביטול יום</strong> בחיוב של <strong>50% מהתעריף</strong>.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-600">תאריך</label>
                  <input
                    type="date"
                    required
                    value={cancelModal.date}
                    onChange={(e) =>
                      setCancelModal({ ...cancelModal, date: e.target.value })
                    }
                    className="w-full h-11 px-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-600">סוג שירות</label>
                  <select
                    value={cancelModal.serviceType}
                    onChange={(e) =>
                      handleCancelServiceChange(e.target.value as EntryServiceType)
                    }
                    className="w-full h-11 px-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-rose-500"
                  >
                    <option value="daycare">{ENTRY_SERVICE_SHORT_LABELS.daycare}</option>
                    <option value="flute_30">{ENTRY_SERVICE_SHORT_LABELS.flute_30}</option>
                    <option value="flute_45">{ENTRY_SERVICE_SHORT_LABELS.flute_45}</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600">
                  סכום לחיוב – חצי מחיר (₪)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    required
                    value={cancelModal.price}
                    onChange={(e) =>
                      setCancelModal({ ...cancelModal, price: e.target.value })
                    }
                    className="w-full h-12 pr-4 pl-10 rounded-2xl bg-slate-50 border border-slate-200 text-base font-extrabold text-rose-700 focus:outline-none focus:border-rose-500"
                  />
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                    ₪
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600">
                  הערה (אופציונלי)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="למשל: הודיעו בבוקר..."
                  value={cancelModal.notes}
                  onChange={(e) =>
                    setCancelModal({ ...cancelModal, notes: e.target.value })
                  }
                  className="w-full h-11 px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex items-center gap-2.5 pt-1 pb-safe">
                <button
                  type="submit"
                  disabled={savingCancel || cancelModal.price === ''}
                  className="flex-1 h-12 rounded-2xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-bold text-sm transition cursor-pointer"
                >
                  {savingCancel ? 'שומר...' : 'אשר ביטול יום (50%)'}
                </button>
                <button
                  type="button"
                  onClick={() => setCancelModal(null)}
                  className="px-4 h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition cursor-pointer"
                >
                  ביטול
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Client Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-xl max-h-[92vh] overflow-y-auto">
            <div className="sticky top-0 bg-white/95 backdrop-blur-xs px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingClient ? 'עריכת פרטי לקוח' : 'הוספת לקוח חדש'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-xl text-slate-400 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {/* Primary Service Type */}
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-600">
                  סוג שירות עיקרי
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, serviceType: 'daycare' }))}
                    className={`flex items-center justify-center gap-2 h-11 rounded-2xl border text-xs font-bold transition cursor-pointer ${
                      form.serviceType === 'daycare'
                        ? 'bg-teal-600 border-teal-600 text-white shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <Baby className="w-4 h-4" />
                    <span>תינוקייה / בייביסיטר</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, serviceType: 'flute' }))}
                    className={`flex items-center justify-center gap-2 h-11 rounded-2xl border text-xs font-bold transition cursor-pointer ${
                      form.serviceType === 'flute'
                        ? 'bg-amber-500 border-amber-500 text-white shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <Music className="w-4 h-4" />
                    <span>שיעורי חליל צד</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-600">
                    שם הילד / התלמיד *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="למשל: נועם"
                    value={form.childName}
                    onChange={(e) => setForm((f) => ({ ...f, childName: e.target.value }))}
                    className="w-full h-11 px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-600">
                    שם ההורה *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="למשל: מיכל כהן"
                    value={form.parentName}
                    onChange={(e) => setForm((f) => ({ ...f, parentName: e.target.value }))}
                    className="w-full h-11 px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600">
                  מספר טלפון (לוואטסאפ ויצירת קשר)
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  placeholder="050-1234567"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full h-11 px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-right text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
                />
              </div>

              {/* Personal Rates */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-3">
                <div className="space-y-0.5">
                  <h4 className="text-xs font-bold text-slate-800">תעריפים אישיים ללקוח (₪)</h4>
                  <p className="text-[11px] text-slate-500">
                    יישלפו אוטומטית בעת רישום יומי (ניתן למלא רק את הרלוונטי או את כולם).
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-teal-800">
                      יום תינוקייה
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      placeholder="0"
                      value={form.daily}
                      onChange={(e) => setForm((f) => ({ ...f, daily: e.target.value }))}
                      className="w-full h-10 px-2.5 rounded-xl bg-white border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-teal-600"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-amber-800">
                      חליל 30 דק׳
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      placeholder="0"
                      value={form.flute30}
                      onChange={(e) => setForm((f) => ({ ...f, flute30: e.target.value }))}
                      className="w-full h-10 px-2.5 rounded-xl bg-white border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-indigo-800">
                      חליל 45 דק׳
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      placeholder="0"
                      value={form.flute45}
                      onChange={(e) => setForm((f) => ({ ...f, flute45: e.target.value }))}
                      className="w-full h-10 px-2.5 rounded-xl bg-white border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-1 pb-safe">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 h-12 rounded-2xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-bold text-sm transition cursor-pointer"
                >
                  {saving ? 'שומר...' : editingClient ? 'שמור שינויים' : 'הוסף לקוח'}
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition cursor-pointer"
                >
                  ביטול
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-white rounded-3xl shadow-xl p-5 space-y-4">
            <div className="space-y-1.5">
              <h3 className="text-base font-extrabold text-slate-900">
                מחיקת הלקוח {confirmDelete.childName}?
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                הלקוח יוסר מהרשימה. רישומים היסטוריים שכבר בוצעו יישמרו במערכת כדי לא לפגוע בסיכומים קודמים.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="flex-1 h-11 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'מוחק...' : 'כן, מחק'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="flex-1 h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                ביטול
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
