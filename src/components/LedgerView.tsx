import { useMemo, useState } from 'react';
import { Download, Edit3, FileSpreadsheet, Plus, Search, Trash2 } from 'lucide-react';
import type { Person, PersonSummary, Transaction, TransactionType } from '../types';
import { TX_META } from '../types';
import {
  exportTransactionsToCSV,
  filterTypeLabel,
  formatDateArabic,
  formatMoney,
  todayISO,
} from '../utils/format';
import { TxTypeIcon, WhatsAppIcon } from './Icons';

type DateRange = 'all' | 'today' | '7d' | 'month';

interface LedgerViewProps {
  transactions: Transaction[];
  peopleMap: Map<string, Person>;
  summaries: Map<string, PersonSummary>;
  onAddTx: () => void;
  onEditTx: (tx: Transaction) => void;
  onDeleteTx: (txId: string) => void;
  onOpenPerson: (personId: string) => void;
  onOpenWhatsApp: (summary: PersonSummary, tx: Transaction) => void;
  onToast: (msg: string) => void;
}

const TYPE_FILTERS: ('all' | TransactionType)[] = [
  'all',
  'loan_give',
  'loan_repay',
  'deposit_receive',
  'deposit_return',
];

export function LedgerView({
  transactions,
  peopleMap,
  summaries,
  onAddTx,
  onEditTx,
  onDeleteTx,
  onOpenPerson,
  onOpenWhatsApp,
  onToast,
}: LedgerViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [range, setRange] = useState<DateRange>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const today = todayISO();
    const now = new Date();
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(now.getDate() - 7);
    const sevenISO = `${sevenDaysAgo.getFullYear()}-${String(sevenDaysAgo.getMonth() + 1).padStart(2, '0')}-${String(sevenDaysAgo.getDate()).padStart(2, '0')}`;
    const monthPrefix = today.slice(0, 7);

    return transactions
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (range === 'today' && tx.date !== today) return false;
        if (range === '7d' && tx.date < sevenISO) return false;
        if (range === 'month' && !tx.date.startsWith(monthPrefix)) return false;
        if (q) {
          const person = peopleMap.get(tx.personId);
          return (
            (person?.name ?? '').toLowerCase().includes(q) ||
            (tx.note ?? '').toLowerCase().includes(q) ||
            TX_META[tx.type].label.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [transactions, peopleMap, search, typeFilter, range]);

  const totals = useMemo(() => {
    let loanGive = 0;
    let loanRepay = 0;
    let depReceive = 0;
    let depReturn = 0;
    for (const tx of filtered) {
      if (tx.type === 'loan_give') loanGive += tx.amount;
      if (tx.type === 'loan_repay') loanRepay += tx.amount;
      if (tx.type === 'deposit_receive') depReceive += tx.amount;
      if (tx.type === 'deposit_return') depReturn += tx.amount;
    }
    return { loanGive, loanRepay, depReceive, depReturn };
  }, [filtered]);

  const handleExportCSV = () => {
    if (filtered.length === 0) {
      onToast('لا توجد حركات لتصديرها');
      return;
    }
    exportTransactionsToCSV(filtered, peopleMap);
    onToast('تم تصدير السجل بصيغة CSV متوافقة مع Excel');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">سجل الحركات</h1>
          <p className="page-subtitle">جميع عمليات السلف والسداد والأمانات مرتبة زمنياً</p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-secondary" onClick={handleExportCSV}>
            <Download size={16} />
            تصدير Excel
          </button>
          <button type="button" className="btn btn-primary" onClick={onAddTx}>
            <Plus size={17} />
            عملية جديدة
          </button>
        </div>
      </div>

      {/* Filtered Summary Strip */}
      <div className="summary-strip">
        <div className="strip-item">
          <div className="strip-label">سلف مُعطاة</div>
          <div className="strip-value num" style={{ color: 'var(--loan-strong)' }}>
            {formatMoney(totals.loanGive)}
          </div>
        </div>
        <div className="strip-item">
          <div className="strip-label">سداد مستلم</div>
          <div className="strip-value num" style={{ color: 'var(--brand-text)' }}>
            {formatMoney(totals.loanRepay)}
          </div>
        </div>
        <div className="strip-item">
          <div className="strip-label">أمانات مستلمة</div>
          <div className="strip-value num" style={{ color: 'var(--deposit-strong)' }}>
            {formatMoney(totals.depReceive)}
          </div>
        </div>
        <div className="strip-item">
          <div className="strip-label">أمانات مُرجعة</div>
          <div className="strip-value num" style={{ color: 'var(--text-primary)' }}>
            {formatMoney(totals.depReturn)}
          </div>
        </div>
      </div>

      <div className="toolbar">
        <div className="toolbar-top">
          <div className="search-box">
            <Search size={17} />
            <input
              type="search"
              className="input"
              placeholder="ابحث باسم الشخص أو الملاحظة..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="select select-inline"
            aria-label="الفترة الزمنية"
            value={range}
            onChange={(e) => setRange(e.target.value as DateRange)}
          >
            <option value="all">كل الفترات</option>
            <option value="today">اليوم</option>
            <option value="7d">آخر 7 أيام</option>
            <option value="month">هذا الشهر</option>
          </select>
        </div>

        <div className="filter-chips">
          {TYPE_FILTERS.map((t) => (
            <button
              key={t}
              type="button"
              className={`chip ${typeFilter === t ? 'active' : ''}`}
              onClick={() => setTypeFilter(t)}
            >
              {filterTypeLabel(t)}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <span className="empty-icon">
              <FileSpreadsheet size={24} />
            </span>
            <h3 className="empty-title">لا توجد حركات مطابقة</h3>
            <p className="empty-desc">جرّب تغيير الفلتر أو إضافة عملية جديدة.</p>
          </div>
        </div>
      ) : (
        <div>
          {filtered.map((tx) => {
            const person = peopleMap.get(tx.personId);
            const summary = summaries.get(tx.personId);
            const meta = TX_META[tx.type];
            return (
              <div key={tx.id} className="tx-row-card">
                <div className="tx-row" style={{ borderBottom: 'none', padding: 0 }}>
                  <span className={`tx-icon ${tx.type}`}>
                    <TxTypeIcon type={tx.type} size={17} />
                  </span>
                  <div className="tx-body">
                    <div className="tx-title">
                      <button
                        type="button"
                        style={{ fontWeight: 700, textAlign: 'right' }}
                        onClick={() => person && onOpenPerson(person.id)}
                      >
                        {person?.name ?? 'شخص محذوف'}
                      </button>
                      <span className={`badge ${meta.group === 'loan' ? 'badge-loan' : 'badge-deposit'}`}>
                        {meta.label}
                      </span>
                    </div>
                    <div className="tx-meta">
                      <span>{formatDateArabic(tx.date)}</span>
                      {tx.note && <span>· {tx.note}</span>}
                    </div>
                  </div>
                  <div className="tx-right">
                    <span className={`tx-amount num ${tx.type}`}>{formatMoney(tx.amount)}</span>
                    <div className="tx-mini-actions">
                      {summary && (
                        <button
                          type="button"
                          className="btn-icon ghost"
                          style={{ width: 28, height: 28, color: 'var(--whatsapp)' }}
                          aria-label="إرسال إيصال واتساب"
                          onClick={() => onOpenWhatsApp(summary, tx)}
                        >
                          <WhatsAppIcon size={14} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-icon ghost"
                        style={{ width: 28, height: 28 }}
                        aria-label="تعديل الحركة"
                        onClick={() => onEditTx(tx)}
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn-icon ghost"
                        style={{ width: 28, height: 28, color: 'var(--danger)' }}
                        aria-label="حذف الحركة"
                        onClick={() => setConfirmDeleteId((cur) => (cur === tx.id ? null : tx.id))}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>

                {confirmDeleteId === tx.id && (
                  <div className="confirm-inline" style={{ marginTop: 10 }}>
                    <span style={{ flex: 1 }}>تأكيد حذف هذه الحركة ({formatMoney(tx.amount)})؟</span>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => {
                        onDeleteTx(tx.id);
                        setConfirmDeleteId(null);
                      }}
                    >
                      حذف
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setConfirmDeleteId(null)}
                    >
                      إلغاء
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
