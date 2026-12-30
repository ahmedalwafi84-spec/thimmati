import { useMemo, useState } from 'react';
import { Phone, Search, UserPlus, Users } from 'lucide-react';
import type { PersonSummary } from '../types';
import { formatDateArabic, formatMoney, getInitials } from '../utils/format';
import { WhatsAppIcon } from './Icons';

export type PeopleFilter = 'all' | 'loan' | 'deposit' | 'overdue' | 'settled';
type SortMode = 'balance' | 'recent' | 'name';

interface PeopleViewProps {
  summaries: PersonSummary[];
  initialFilter: PeopleFilter;
  onFilterChange: (f: PeopleFilter) => void;
  onAddPerson: () => void;
  onOpenPerson: (personId: string) => void;
  onOpenWhatsApp: (summary: PersonSummary) => void;
}

export function PeopleView({
  summaries,
  initialFilter,
  onFilterChange,
  onAddPerson,
  onOpenPerson,
  onOpenWhatsApp,
}: PeopleViewProps) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortMode>('balance');

  const counts = useMemo(
    () => ({
      all: summaries.length,
      loan: summaries.filter((s) => s.loanBalance > 0).length,
      deposit: summaries.filter((s) => s.depositBalance > 0).length,
      overdue: summaries.filter((s) => s.overdueLoans.length > 0).length,
      settled: summaries.filter((s) => s.loanBalance === 0 && s.depositBalance === 0).length,
    }),
    [summaries]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return summaries
      .filter((s) => {
        if (initialFilter === 'loan' && s.loanBalance <= 0) return false;
        if (initialFilter === 'deposit' && s.depositBalance <= 0) return false;
        if (initialFilter === 'overdue' && s.overdueLoans.length === 0) return false;
        if (initialFilter === 'settled' && (s.loanBalance !== 0 || s.depositBalance !== 0)) return false;
        if (q) {
          return (
            s.person.name.toLowerCase().includes(q) ||
            s.person.phone.toLowerCase().includes(q) ||
            (s.person.note ?? '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.person.name.localeCompare(b.person.name, 'ar');
        if (sortBy === 'recent') return (b.lastTxDate ?? '').localeCompare(a.lastTxDate ?? '');
        return Math.abs(b.netBalance) + b.loanBalance + b.depositBalance - (Math.abs(a.netBalance) + a.loanBalance + a.depositBalance);
      });
  }, [summaries, initialFilter, search, sortBy]);

  const filterChips: { key: PeopleFilter; label: string }[] = [
    { key: 'all', label: 'الكل' },
    { key: 'loan', label: 'لك عندهم (سلف)' },
    { key: 'deposit', label: 'لهم عندك (أمانات)' },
    { key: 'overdue', label: 'متأخرين' },
    { key: 'settled', label: 'خالصين' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">الأشخاص والحسابات</h1>
          <p className="page-subtitle">ملف لكل شخص يجمع السلف والأمانات ويحسب لك الصافي تلقائياً</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onAddPerson} id="add-person-btn">
          <UserPlus size={17} />
          إضافة شخص
        </button>
      </div>

      <div className="toolbar">
        <div className="toolbar-top">
          <div className="search-box">
            <Search size={17} />
            <input
              type="search"
              className="input"
              placeholder="ابحث بالاسم أو رقم الهاتف..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="select select-inline"
            aria-label="ترتيب الأشخاص"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortMode)}
          >
            <option value="balance">الأعلى رصيداً</option>
            <option value="recent">الأحدث حركة</option>
            <option value="name">حسب الاسم</option>
          </select>
        </div>

        <div className="filter-chips" role="tablist" aria-label="تصفية الأشخاص">
          {filterChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              role="tab"
              aria-selected={initialFilter === chip.key}
              className={`chip ${initialFilter === chip.key ? 'active' : ''}`}
              onClick={() => onFilterChange(chip.key)}
            >
              <span>{chip.label}</span>
              <span className="chip-count num">{counts[chip.key]}</span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <span className="empty-icon">
              <Users size={24} />
            </span>
            <h3 className="empty-title">لا توجد نتائج مطابقة</h3>
            <p className="empty-desc">
              {summaries.length === 0
                ? 'أضف أول شخص للبدء بتسجيل السلف والأمانات.'
                : 'جرّب تغيير كلمة البحث أو الفلتر المختار.'}
            </p>
            {summaries.length === 0 && (
              <button type="button" className="btn btn-primary btn-sm" onClick={onAddPerson}>
                <UserPlus size={15} />
                إضافة شخص
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="people-grid">
          {filtered.map((s) => {
            const avatarTone =
              s.overdueLoans.length > 0
                ? 'danger'
                : s.netBalance > 0
                  ? 'loan'
                  : s.netBalance < 0
                    ? 'deposit'
                    : 'neutral';

            const netTone = s.netBalance > 0 ? 'loan' : s.netBalance < 0 ? 'deposit' : 'neutral';
            const netLabel =
              s.netBalance > 0 ? 'الصافي لك' : s.netBalance < 0 ? 'الصافي عليك' : 'الحساب خالص';

            return (
              <div
                key={s.person.id}
                className="person-card"
                onClick={() => onOpenPerson(s.person.id)}
              >
                <div className="person-card-head">
                  <div className={`avatar ${avatarTone}`}>{getInitials(s.person.name)}</div>
                  <div className="person-card-main">
                    <div className="person-name">{s.person.name}</div>
                    <div className="person-phone">
                      {s.person.phone ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Phone size={12} />
                          <span className="num ltr" dir="ltr">{s.person.phone}</span>
                        </span>
                      ) : (
                        <span>{s.lastTxDate ? `آخر حركة: ${formatDateArabic(s.lastTxDate)}` : 'لا توجد حركات'}</span>
                      )}
                    </div>
                  </div>
                  <div className="person-net-box">
                    <div className={`person-net-amount num ${netTone}`}>
                      {formatMoney(Math.abs(s.netBalance))}
                    </div>
                    <div className="person-net-label">{netLabel}</div>
                  </div>
                </div>

                <div className="person-card-foot">
                  <div className="person-splits">
                    {s.overdueLoans.length > 0 && (
                      <span className="badge badge-danger">
                        متأخر {s.overdueLoans[0].daysOverdue} يوم
                      </span>
                    )}
                    {s.loanBalance > 0 && (
                      <span className="badge badge-loan">سلفة: {formatMoney(s.loanBalance)}</span>
                    )}
                    {s.depositBalance > 0 && (
                      <span className="badge badge-deposit">أمانة: {formatMoney(s.depositBalance)}</span>
                    )}
                    {s.loanBalance === 0 && s.depositBalance === 0 && (
                      <span className="badge badge-neutral">خالص ✓</span>
                    )}
                  </div>

                  <div className="person-actions-mini">
                    <button
                      type="button"
                      className="btn btn-whatsapp-soft btn-sm"
                      aria-label={`مراسلة ${s.person.name} عبر واتساب`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenWhatsApp(s);
                      }}
                    >
                      <WhatsAppIcon size={14} />
                      واتساب
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
