import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  LayoutDashboard,
  Lock,
  Moon,
  Plus,
  ReceiptText,
  Settings,
  Sun,
  Users,
} from 'lucide-react';
import type {
  AppData,
  NavTab,
  Person,
  PersonSummary,
  Transaction,
  TransactionType,
} from './types';
import { createSampleData } from './data/seed';
import { computePersonSummary, type WhatsAppMessageKind } from './utils/format';
import { generateId, loadAppData, saveAppData } from './utils/storage';
import { OverviewView } from './components/OverviewView';
import { PeopleView, type PeopleFilter } from './components/PeopleView';
import { PersonDetailView } from './components/PersonDetailView';
import { LedgerView } from './components/LedgerView';
import { SettingsView } from './components/SettingsView';
import { PersonModal } from './components/PersonModal';
import { TransactionModal } from './components/TransactionModal';
import { WhatsAppModal } from './components/WhatsAppModal';
import { PinLockScreen } from './components/PinLockScreen';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface ToastItem {
  id: string;
  msg: string;
  isError?: boolean;
}

export function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [tab, setTab] = useState<NavTab>('overview');
  const [peopleFilter, setPeopleFilter] = useState<PeopleFilter>('all');
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState<boolean>(() => !loadAppData().settings.pinHash);

  // Modals state
  const [personModalOpen, setPersonModalOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<Person | null>(null);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalInitialType, setTxModalInitialType] = useState<TransactionType>('loan_give');
  const [txModalInitialPersonId, setTxModalInitialPersonId] = useState<string | undefined>(undefined);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const [waModalOpen, setWaModalOpen] = useState(false);
  const [waSummary, setWaSummary] = useState<PersonSummary | null>(null);
  const [waSpecificTx, setWaSpecificTx] = useState<Transaction | null>(null);
  const [waInitialKind, setWaInitialKind] = useState<WhatsAppMessageKind | undefined>(undefined);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  // Persist data and sync theme attribute
  useEffect(() => {
    saveAppData(data);
    document.documentElement.setAttribute('data-theme', data.settings.theme);
  }, [data]);

  // Reset scroll position when navigating between views
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [tab, selectedPersonId]);

  // Listen for PWA install prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Close topmost modal on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (waModalOpen) setWaModalOpen(false);
      else if (txModalOpen) setTxModalOpen(false);
      else if (personModalOpen) setPersonModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [waModalOpen, txModalOpen, personModalOpen]);

  const showToast = useCallback((msg: string, isError = false) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, msg, isError }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  // Computed people map & summaries
  const peopleMap = useMemo(() => new Map(data.people.map((p) => [p.id, p])), [data.people]);

  const summariesList = useMemo(
    () => data.people.map((p) => computePersonSummary(p, data.transactions)),
    [data.people, data.transactions]
  );

  const summariesMap = useMemo(
    () => new Map(summariesList.map((s) => [s.person.id, s])),
    [summariesList]
  );

  const overdueCount = useMemo(
    () => summariesList.filter((s) => s.overdueLoans.length > 0).length,
    [summariesList]
  );

  const selectedSummary = selectedPersonId ? summariesMap.get(selectedPersonId) ?? null : null;

  // Theme toggle
  const toggleTheme = () => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  };

  // Person CRUD
  const openAddPerson = () => {
    setEditingPerson(null);
    setPersonModalOpen(true);
  };

  const openEditPerson = (person: Person) => {
    setEditingPerson(person);
    setPersonModalOpen(true);
  };

  const handleSavePerson = (payload: { id?: string; name: string; phone: string; note: string }) => {
    if (payload.id) {
      setData((prev) => ({
        ...prev,
        people: prev.people.map((p) =>
          p.id === payload.id
            ? { ...p, name: payload.name, phone: payload.phone, note: payload.note }
            : p
        ),
      }));
      showToast('تم تحديث بيانات الشخص');
    } else {
      const newPerson: Person = {
        id: generateId('p'),
        name: payload.name,
        phone: payload.phone,
        note: payload.note,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        isSampleData: false,
        people: [newPerson, ...prev.people],
      }));
      showToast(`تمت إضافة ${newPerson.name}`);
    }
  };

  const handleDeletePerson = (personId: string) => {
    setData((prev) => ({
      ...prev,
      people: prev.people.filter((p) => p.id !== personId),
      transactions: prev.transactions.filter((t) => t.personId !== personId),
    }));
    if (selectedPersonId === personId) setSelectedPersonId(null);
    showToast('تم حذف الشخص وكل حركاته');
  };

  // Transaction CRUD
  const openAddTx = (type: TransactionType = 'loan_give', personId?: string) => {
    setEditingTx(null);
    setTxModalInitialType(type);
    setTxModalInitialPersonId(personId);
    setTxModalOpen(true);
  };

  const openEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setTxModalInitialType(tx.type);
    setTxModalInitialPersonId(tx.personId);
    setTxModalOpen(true);
  };

  const handleSaveTx = (payload: {
    id?: string;
    personId: string;
    newPersonName?: string;
    newPersonPhone?: string;
    type: TransactionType;
    amount: number;
    date: string;
    dueDate?: string;
    note?: string;
  }) => {
    setData((prev) => {
      let targetPersonId = payload.personId;
      let nextPeople = prev.people;

      if (payload.newPersonName) {
        const created: Person = {
          id: generateId('p'),
          name: payload.newPersonName,
          phone: payload.newPersonPhone ?? '',
          createdAt: new Date().toISOString(),
        };
        nextPeople = [created, ...prev.people];
        targetPersonId = created.id;
      }

      if (payload.id) {
        return {
          ...prev,
          people: nextPeople,
          transactions: prev.transactions.map((t) =>
            t.id === payload.id
              ? {
                  ...t,
                  personId: targetPersonId,
                  type: payload.type,
                  amount: payload.amount,
                  date: payload.date,
                  dueDate: payload.dueDate,
                  note: payload.note,
                }
              : t
          ),
        };
      }

      const newTx: Transaction = {
        id: generateId('t'),
        personId: targetPersonId,
        type: payload.type,
        amount: payload.amount,
        date: payload.date,
        dueDate: payload.dueDate,
        note: payload.note,
        createdAt: new Date().toISOString(),
      };

      return {
        ...prev,
        isSampleData: false,
        people: nextPeople,
        transactions: [newTx, ...prev.transactions],
      };
    });

    showToast(payload.id ? 'تم تعديل العملية بنجاح' : 'تم حفظ العملية في السجل');
  };

  const handleDeleteTx = (txId: string) => {
    setData((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== txId),
    }));
    showToast('تم حذف العملية');
  };

  // WhatsApp share
  const openWhatsApp = (
    summary: PersonSummary,
    specificTx?: Transaction | null,
    kind?: WhatsAppMessageKind
  ) => {
    setWaSummary(summary);
    setWaSpecificTx(specificTx ?? null);
    setWaInitialKind(kind);
    setWaModalOpen(true);
  };

  // Sample / Reset / Restore
  const handleClearSample = () => {
    setData((prev) => ({
      ...prev,
      isSampleData: false,
      people: [],
      transactions: [],
    }));
    setSelectedPersonId(null);
    showToast('تم تجهيز سجل فارغ وجاهز لبياناتك');
  };

  const handleLoadSample = () => {
    setData((prev) => ({
      ...createSampleData(prev.settings.theme),
      settings: {
        ...prev.settings,
      },
    }));
    setSelectedPersonId(null);
    showToast('تم تحميل البيانات التجريبية للمعاينة');
  };

  const handleRestoreBackup = (payload: {
    people: Person[];
    transactions: Transaction[];
    ownerName?: string;
  }) => {
    setData((prev) => ({
      ...prev,
      isSampleData: false,
      people: payload.people,
      transactions: payload.transactions,
      settings: {
        ...prev.settings,
        ownerName: payload.ownerName ?? prev.settings.ownerName,
      },
    }));
    setSelectedPersonId(null);
  };

  const handleInstallPWA = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const res = await deferredPrompt.userChoice;
    if (res.outcome === 'accepted') {
      showToast('تم بدء تثبيت تطبيق ذِمّتي');
    }
    setDeferredPrompt(null);
  };

  const switchTab = (next: NavTab) => {
    setTab(next);
    setSelectedPersonId(null);
  };

  const handleNavigatePeopleWithFilter = (filter: 'all' | 'loan' | 'deposit' | 'overdue') => {
    setPeopleFilter(filter);
    setTab('people');
    setSelectedPersonId(null);
  };

  const openPersonProfile = (personId: string) => {
    setSelectedPersonId(personId);
    setTab('people');
  };

  // Lock screen gate
  if (data.settings.pinHash && !unlocked) {
    return (
      <PinLockScreen
        pinHash={data.settings.pinHash}
        onUnlock={() => setUnlocked(true)}
      />
    );
  }

  return (
    <div className="app-shell">
      {/* Desktop RTL Sidebar */}
      <aside className="sidebar" aria-label="القائمة الجانبية">
        <div>
          <div className="brand">
            <img src="./icon-192.png" alt="شعار ذمتي" className="brand-icon" />
            <div>
              <div className="brand-title">ذِمّتي</div>
              <div className="brand-sub">سجل الديون والأمانات</div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary sidebar-cta"
            onClick={() => openAddTx('loan_give')}
          >
            <Plus size={18} />
            تسجيل عملية جديدة
          </button>

          <nav className="sidebar-nav">
            <button
              type="button"
              className={`nav-item ${tab === 'overview' ? 'active' : ''}`}
              onClick={() => switchTab('overview')}
            >
              <LayoutDashboard size={19} />
              <span>الرئيسية</span>
            </button>
            <button
              type="button"
              className={`nav-item ${tab === 'people' ? 'active' : ''}`}
              onClick={() => switchTab('people')}
            >
              <Users size={19} />
              <span>الأشخاص</span>
              {overdueCount > 0 && <span className="nav-badge num">{overdueCount}</span>}
            </button>
            <button
              type="button"
              className={`nav-item ${tab === 'ledger' ? 'active' : ''}`}
              onClick={() => switchTab('ledger')}
            >
              <ReceiptText size={19} />
              <span>سجل الحركات</span>
            </button>
            <button
              type="button"
              className={`nav-item ${tab === 'settings' ? 'active' : ''}`}
              onClick={() => switchTab('settings')}
            >
              <Settings size={19} />
              <span>الإعدادات</span>
            </button>
          </nav>
        </div>

        <div className="sidebar-footer">
          <button
            type="button"
            className="nav-item"
            onClick={toggleTheme}
            id="sidebar-theme-toggle"
          >
            {data.settings.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            <span>{data.settings.theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}</span>
          </button>
          {data.settings.pinHash && (
            <button
              type="button"
              className="nav-item"
              onClick={() => setUnlocked(false)}
            >
              <Lock size={18} />
              <span>قفل التطبيق الآن</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-area">
        {/* Mobile Top Bar */}
        <header className="topbar-mobile">
          <div className="brand">
            <img src="./icon-192.png" alt="شعار ذمتي" className="brand-icon" style={{ width: 34, height: 34 }} />
            <div>
              <div className="brand-title" style={{ fontSize: '1.02rem' }}>ذِمّتي</div>
              <div className="brand-sub">الدينار الليبي (د.ل)</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            {data.settings.pinHash && (
              <button
                type="button"
                className="btn-icon"
                aria-label="قفل التطبيق"
                onClick={() => setUnlocked(false)}
              >
                <Lock size={17} />
              </button>
            )}
            <button
              type="button"
              className="btn-icon"
              aria-label="تبديل الوضع الليلي والنهاري"
              onClick={toggleTheme}
              id="mobile-theme-toggle"
            >
              {data.settings.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>

        <main className="page-container" key={`${tab}-${selectedPersonId ?? 'list'}`}>
          {tab === 'overview' && (
            <OverviewView
              isSampleData={data.isSampleData}
              summaries={summariesList}
              transactions={data.transactions}
              peopleMap={peopleMap}
              onClearSample={handleClearSample}
              onQuickTx={(type) => openAddTx(type)}
              onAddPerson={openAddPerson}
              onOpenPerson={openPersonProfile}
              onNavigatePeople={handleNavigatePeopleWithFilter}
              onNavigateLedger={() => switchTab('ledger')}
              onOpenWhatsApp={openWhatsApp}
            />
          )}

          {tab === 'people' && !selectedSummary && (
            <PeopleView
              summaries={summariesList}
              initialFilter={peopleFilter}
              onFilterChange={setPeopleFilter}
              onAddPerson={openAddPerson}
              onOpenPerson={openPersonProfile}
              onOpenWhatsApp={(s) => openWhatsApp(s)}
            />
          )}

          {tab === 'people' && selectedSummary && (
            <PersonDetailView
              summary={selectedSummary}
              transactions={data.transactions}
              onBack={() => setSelectedPersonId(null)}
              onEditPerson={openEditPerson}
              onDeletePerson={handleDeletePerson}
              onAddTx={(personId, type) => openAddTx(type, personId)}
              onEditTx={openEditTx}
              onDeleteTx={handleDeleteTx}
              onOpenWhatsApp={(s, tx) => openWhatsApp(s, tx)}
            />
          )}

          {tab === 'ledger' && (
            <LedgerView
              transactions={data.transactions}
              peopleMap={peopleMap}
              summaries={summariesMap}
              onAddTx={() => openAddTx('loan_give')}
              onEditTx={openEditTx}
              onDeleteTx={handleDeleteTx}
              onOpenPerson={openPersonProfile}
              onOpenWhatsApp={(s, tx) => openWhatsApp(s, tx, 'receipt')}
              onToast={showToast}
            />
          )}

          {tab === 'settings' && (
            <SettingsView
              data={data}
              canInstallPWA={Boolean(deferredPrompt)}
              onInstallPWA={() => void handleInstallPWA()}
              onToggleTheme={toggleTheme}
              onUpdateOwnerName={(ownerName) =>
                setData((prev) => ({ ...prev, settings: { ...prev.settings, ownerName } }))
              }
              onSetPinHash={(pinHash) => {
                setData((prev) => ({ ...prev, settings: { ...prev.settings, pinHash } }));
                setUnlocked(true);
              }}
              onRestoreBackup={handleRestoreBackup}
              onLoadSample={handleLoadSample}
              onResetAll={handleClearSample}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="bottom-nav" aria-label="التنقل الرئيسي">
        <button
          type="button"
          className={`bottom-nav-btn ${tab === 'overview' ? 'active' : ''}`}
          onClick={() => switchTab('overview')}
        >
          <LayoutDashboard size={20} />
          <span>الرئيسية</span>
        </button>

        <button
          type="button"
          className={`bottom-nav-btn ${tab === 'people' ? 'active' : ''}`}
          onClick={() => switchTab('people')}
        >
          {overdueCount > 0 && <span className="dot-badge" />}
          <Users size={20} />
          <span>الأشخاص</span>
        </button>

        <button
          type="button"
          className="fab-add"
          aria-label="تسجيل عملية جديدة"
          onClick={() => openAddTx('loan_give')}
        >
          <Plus size={24} strokeWidth={2.5} />
        </button>

        <button
          type="button"
          className={`bottom-nav-btn ${tab === 'ledger' ? 'active' : ''}`}
          onClick={() => switchTab('ledger')}
        >
          <ReceiptText size={20} />
          <span>السجل</span>
        </button>

        <button
          type="button"
          className={`bottom-nav-btn ${tab === 'settings' ? 'active' : ''}`}
          onClick={() => switchTab('settings')}
        >
          <Settings size={20} />
          <span>الإعدادات</span>
        </button>
      </nav>

      {/* Modals */}
      <PersonModal
        open={personModalOpen}
        editingPerson={editingPerson}
        onClose={() => setPersonModalOpen(false)}
        onSave={handleSavePerson}
      />

      <TransactionModal
        open={txModalOpen}
        people={data.people}
        summaries={summariesMap}
        initialPersonId={txModalInitialPersonId}
        initialType={txModalInitialType}
        editingTx={editingTx}
        onClose={() => setTxModalOpen(false)}
        onSave={handleSaveTx}
      />

      <WhatsAppModal
        open={waModalOpen}
        summary={waSummary}
        specificTx={waSpecificTx}
        initialKind={waInitialKind}
        ownerName={data.settings.ownerName}
        onClose={() => setWaModalOpen(false)}
        onToast={(msg) => showToast(msg)}
      />

      {/* Toasts */}
      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.isError ? 'error' : ''}`}>
            <CheckCircle2 size={17} />
            <span>{t.msg}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
