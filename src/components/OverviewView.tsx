import {
  AlertCircle,
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Plus,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import type { Person, PersonSummary, Transaction, TransactionType } from '../types';
import { TX_META } from '../types';
import { formatAmount, formatDateArabic, formatMoney } from '../utils/format';
import { TxTypeIcon, WhatsAppIcon } from './Icons';

interface OverviewViewProps {
  isSampleData: boolean;
  summaries: PersonSummary[];
  transactions: Transaction[];
  peopleMap: Map<string, Person>;
  onClearSample: () => void;
  onQuickTx: (type: TransactionType) => void;
  onAddPerson: () => void;
  onOpenPerson: (personId: string) => void;
  onNavigatePeople: (filter: 'all' | 'loan' | 'deposit' | 'overdue') => void;
  onNavigateLedger: () => void;
  onOpenWhatsApp: (summary: PersonSummary, tx?: Transaction | null, kind?: 'reminder' | 'summary') => void;
}

export function OverviewView({
  isSampleData,
  summaries,
  transactions,
  peopleMap,
  onClearSample,
  onQuickTx,
  onAddPerson,
  onOpenPerson,
  onNavigatePeople,
  onNavigateLedger,
  onOpenWhatsApp,
}: OverviewViewProps) {
  const totalLoans = summaries.reduce((acc, s) => acc + Math.max(0, s.loanBalance), 0);
  const totalDeposits = summaries.reduce((acc, s) => acc + Math.max(0, s.depositBalance), 0);
  const netPosition = totalLoans - totalDeposits;
  const combined = totalLoans + totalDeposits;
  const loanShare = combined > 0 ? Math.round((totalLoans / combined) * 100) : 50;
  const depositShare = combined > 0 ? 100 - loanShare : 50;

  const debtorsCount = summaries.filter((s) => s.loanBalance > 0).length;
  const depositorsCount = summaries.filter((s) => s.depositBalance > 0).length;
  const overduePeople = summaries
    .filter((s) => s.overdueLoans.length > 0)
    .sort((a, b) => b.overdueLoans[0].daysOverdue - a.overdueLoans[0].daysOverdue);

  const topLoans = summaries
    .filter((s) => s.loanBalance > 0)
    .sort((a, b) => b.loanBalance - a.loanBalance)
    .slice(0, 4);

  const topDeposits = summaries
    .filter((s) => s.depositBalance > 0)
    .sort((a, b) => b.depositBalance - a.depositBalance)
    .slice(0, 4);

  const maxLoan = topLoans[0]?.loanBalance ?? 1;
  const maxDeposit = topDeposits[0]?.depositBalance ?? 1;

  const recentTxs = transactions
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">نظرة عامة</h1>
          <p className="page-subtitle">ملخص واضح لكل السلف التي لك والأمانات المحفوظة عندك بالدينار الليبي</p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-secondary" onClick={onAddPerson}>
            <UserPlus size={17} />
            شخص جديد
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onQuickTx('loan_give')} id="hero-new-tx-btn">
            <Plus size={18} />
            عملية جديدة
          </button>
        </div>
      </div>

      {isSampleData && (
        <div className="sample-banner">
          <div className="sample-banner-text">
            <Sparkles size={17} />
            <span>
              <strong>بيانات تجريبية للمعاينة:</strong> يمكنك استكشاف البرنامج بحرية ثم حذفها للبدء بسجلك الحقيقي.
            </span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClearSample}>
            البدء بسجل فارغ
          </button>
        </div>
      )}

      {/* Top Hero + Split Metric Cards */}
      <div className="overview-top-grid">
        <div className="hero-card">
          <div className="hero-label-row">
            <span className="hero-label">صافي الموقف المالي</span>
            <span className="hero-pill">
              {netPosition > 0
                ? 'صافي لك عند الناس'
                : netPosition < 0
                  ? 'صافي أمانات عليك'
                  : 'متوازن بالكامل'}
            </span>
          </div>

          <div>
            <div className="hero-amount">
              <span className="num ltr" dir="ltr">
                {netPosition > 0 ? '+' : netPosition < 0 ? '−' : ''}
                {formatAmount(Math.abs(netPosition))}
              </span>
              <span className="hero-currency">د.ل</span>
            </div>
            <p className="hero-caption">
              {netPosition > 0
                ? `إجمالي السلف يفوق الأمانات بمقدار ${formatMoney(netPosition)}`
                : netPosition < 0
                  ? `الأمانات المحفوظة تفوق السلف بمقدار ${formatMoney(Math.abs(netPosition))}`
                  : 'الأموال التي لك تساوي الأمانات المحفوظة عندك حالياً'}
            </p>
          </div>

          <div className="hero-ratio-wrap">
            <div className="hero-ratio-bar" aria-label="نسبة السلف إلى الأمانات">
              <div className="hero-ratio-loan" style={{ width: `${loanShare}%` }} />
              <div className="hero-ratio-deposit" style={{ width: `${depositShare}%` }} />
            </div>
            <div className="hero-ratio-legend">
              <span>
                <span className="legend-dot" style={{ background: '#5eead4' }} />
                السلف لك ({combined > 0 ? `${loanShare}%` : '0%'})
              </span>
              <span>
                <span className="legend-dot" style={{ background: '#f5b942' }} />
                الأمانات عليك ({combined > 0 ? `${depositShare}%` : '0%'})
              </span>
            </div>
          </div>
        </div>

        <div className="metric-stack">
          <button
            type="button"
            className="metric-card"
            onClick={() => onNavigatePeople('loan')}
          >
            <div className="metric-top">
              <span className="metric-label">إجمالي السلف (لك عند الناس)</span>
              <span className="metric-icon loan">
                <ArrowUpRight size={19} />
              </span>
            </div>
            <div className="metric-value loan">
              <span className="num">{formatAmount(totalLoans)}</span>
              <span className="metric-unit">د.ل</span>
            </div>
            <div className="metric-meta">
              <span>{debtorsCount} {debtorsCount === 1 ? 'شخص عليه سلفة' : 'أشخاص عليهم سلف'}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                عرض التفاصيل <ArrowLeft size={13} />
              </span>
            </div>
          </button>

          <button
            type="button"
            className="metric-card"
            onClick={() => onNavigatePeople('deposit')}
          >
            <div className="metric-top">
              <span className="metric-label">إجمالي الأمانات (محفوظة للناس)</span>
              <span className="metric-icon deposit">
                <ShieldCheck size={19} />
              </span>
            </div>
            <div className="metric-value deposit">
              <span className="num">{formatAmount(totalDeposits)}</span>
              <span className="metric-unit">د.ل</span>
            </div>
            <div className="metric-meta">
              <span>{depositorsCount} {depositorsCount === 1 ? 'شخص له أمانة' : 'أشخاص لهم أمانات'}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                عرض التفاصيل <ArrowLeft size={13} />
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="quick-actions">
        <button type="button" className="quick-action-btn" onClick={() => onQuickTx('loan_give')}>
          <span className="qa-icon tx-icon loan_give">
            <ArrowUpRight size={17} />
          </span>
          <span>
            <span className="qa-title">إعطاء سلفة</span>
            <span className="qa-sub">تسجيل دين لك</span>
          </span>
        </button>

        <button type="button" className="quick-action-btn" onClick={() => onQuickTx('loan_repay')}>
          <span className="qa-icon tx-icon loan_repay">
            <ArrowDownLeft size={17} />
          </span>
          <span>
            <span className="qa-title">استلام سداد</span>
            <span className="qa-sub">دفعة من سلفة</span>
          </span>
        </button>

        <button type="button" className="quick-action-btn" onClick={() => onQuickTx('deposit_receive')}>
          <span className="qa-icon tx-icon deposit_receive">
            <ShieldCheck size={17} />
          </span>
          <span>
            <span className="qa-title">استلام أمانة</span>
            <span className="qa-sub">مبلغ محفوظ لك</span>
          </span>
        </button>

        <button type="button" className="quick-action-btn" onClick={() => onQuickTx('deposit_return')}>
          <span className="qa-icon tx-icon deposit_return">
            <TxTypeIcon type="deposit_return" size={16} />
          </span>
          <span>
            <span className="qa-title">إرجاع أمانة</span>
            <span className="qa-sub">تسليم لصاحبها</span>
          </span>
        </button>
      </div>

      {/* Overdue Alerts */}
      {overduePeople.length > 0 && (
        <div className="alert-strip">
          <div className="alert-strip-head">
            <AlertCircle size={18} />
            <span>
              سلف تجاوزت موعد الاستحقاق ({overduePeople.length})
            </span>
          </div>
          <div className="alert-list">
            {overduePeople.map((s) => (
              <div key={s.person.id} className="alert-row">
                <div className="alert-row-info" onClick={() => onOpenPerson(s.person.id)}>
                  <span className="alert-row-name">{s.person.name}</span>
                  <span className="alert-row-sub">
                    متبقٍ {formatMoney(s.loanBalance)} · متأخر {s.overdueLoans[0].daysOverdue} يوم (موعده{' '}
                    {formatDateArabic(s.overdueLoans[0].tx.dueDate)})
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-whatsapp btn-sm"
                  onClick={() => onOpenWhatsApp(s, null, 'reminder')}
                >
                  <WhatsAppIcon size={14} />
                  تذكير واتساب
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lower Two-Column Grid */}
      <div className="overview-grid">
        {/* Recent Movements */}
        <div className="card card-padded">
          <div className="card-header">
            <h2 className="card-title">آخر الحركات</h2>
            {recentTxs.length > 0 && (
              <button
                type="button"
                className="btn-ghost btn-sm"
                style={{ color: 'var(--brand-text)', fontWeight: 600 }}
                onClick={onNavigateLedger}
              >
                كل السجل
              </button>
            )}
          </div>

          {recentTxs.length === 0 ? (
            <div className="empty-state" style={{ padding: '26px 12px' }}>
              <p className="empty-title">لا توجد حركات بعد</p>
              <p className="empty-desc">ابدأ بتسجيل أول سلفة أو أمانة عبر زر «عملية جديدة».</p>
            </div>
          ) : (
            <div className="tx-list">
              {recentTxs.map((tx) => {
                const person = peopleMap.get(tx.personId);
                const meta = TX_META[tx.type];
                return (
                  <div
                    key={tx.id}
                    className="tx-row"
                    style={{ cursor: 'pointer' }}
                    onClick={() => person && onOpenPerson(person.id)}
                  >
                    <span className={`tx-icon ${tx.type}`}>
                      <TxTypeIcon type={tx.type} size={17} />
                    </span>
                    <div className="tx-body">
                      <div className="tx-title">
                        <span>{person?.name ?? 'شخص محذوف'}</span>
                        <span className={`badge ${meta.group === 'loan' ? 'badge-loan' : 'badge-deposit'}`}>
                          {meta.shortLabel}
                        </span>
                      </div>
                      <div className="tx-meta">
                        <span>{formatDateArabic(tx.date)}</span>
                        {tx.note && <span>· {tx.note}</span>}
                      </div>
                    </div>
                    <div className="tx-right">
                      <span className={`tx-amount num ${tx.type}`}>
                        {formatMoney(tx.amount)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top Balances */}
        <div className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <div className="card-header" style={{ marginBottom: 10 }}>
              <h2 className="card-title">أعلى السلف (لك)</h2>
              <button
                type="button"
                className="btn-ghost btn-sm"
                style={{ color: 'var(--loan-strong)', fontWeight: 600 }}
                onClick={() => onNavigatePeople('loan')}
              >
                الكل
              </button>
            </div>
            {topLoans.length === 0 ? (
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: '6px 0' }}>
                لا توجد سلف مفتوحة حالياً.
              </p>
            ) : (
              topLoans.map((s) => (
                <div key={s.person.id} className="rank-item" onClick={() => onOpenPerson(s.person.id)}>
                  <div className="rank-top">
                    <span className="rank-name">{s.person.name}</span>
                    <span className="num" style={{ fontWeight: 700, color: 'var(--loan-strong)' }}>
                      {formatMoney(s.loanBalance)}
                    </span>
                  </div>
                  <div className="rank-bar-track">
                    <div
                      className="rank-bar-fill loan"
                      style={{ width: `${Math.max(8, (s.loanBalance / maxLoan) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          <div style={{ paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
            <div className="card-header" style={{ marginBottom: 10 }}>
              <h2 className="card-title">أعلى الأمانات (عليك)</h2>
              <button
                type="button"
                className="btn-ghost btn-sm"
                style={{ color: 'var(--deposit-strong)', fontWeight: 600 }}
                onClick={() => onNavigatePeople('deposit')}
              >
                الكل
              </button>
            </div>
            {topDeposits.length === 0 ? (
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: '6px 0' }}>
                لا توجد أمانات محفوظة حالياً.
              </p>
            ) : (
              topDeposits.map((s) => (
                <div key={s.person.id} className="rank-item" onClick={() => onOpenPerson(s.person.id)}>
                  <div className="rank-top">
                    <span className="rank-name">{s.person.name}</span>
                    <span className="num" style={{ fontWeight: 700, color: 'var(--deposit-strong)' }}>
                      {formatMoney(s.depositBalance)}
                    </span>
                  </div>
                  <div className="rank-bar-track">
                    <div
                      className="rank-bar-fill deposit"
                      style={{ width: `${Math.max(8, (s.depositBalance / maxDeposit) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
