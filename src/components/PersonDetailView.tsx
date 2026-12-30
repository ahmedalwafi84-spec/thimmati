import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Edit3,
  Phone,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { Person, PersonSummary, Transaction, TransactionType } from '../types';
import { TX_META } from '../types';
import { formatDateArabic, formatMoney, getInitials } from '../utils/format';
import { TxTypeIcon, WhatsAppIcon } from './Icons';

interface PersonDetailViewProps {
  summary: PersonSummary;
  transactions: Transaction[];
  onBack: () => void;
  onEditPerson: (person: Person) => void;
  onDeletePerson: (personId: string) => void;
  onAddTx: (personId: string, type: TransactionType) => void;
  onEditTx: (tx: Transaction) => void;
  onDeleteTx: (txId: string) => void;
  onOpenWhatsApp: (summary: PersonSummary, specificTx?: Transaction | null) => void;
}

export function PersonDetailView({
  summary,
  transactions,
  onBack,
  onEditPerson,
  onDeletePerson,
  onAddTx,
  onEditTx,
  onDeleteTx,
  onOpenWhatsApp,
}: PersonDetailViewProps) {
  const [confirmDeletePerson, setConfirmDeletePerson] = useState(false);
  const [confirmDeleteTxId, setConfirmDeleteTxId] = useState<string | null>(null);

  const personTxs = transactions
    .filter((t) => t.personId === summary.person.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

  const netTone = summary.netBalance > 0 ? 'loan' : summary.netBalance < 0 ? 'deposit' : 'neutral';
  const avatarTone =
    summary.overdueLoans.length > 0 ? 'danger' : netTone;

  return (
    <div>
      <div className="detail-back">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          <ArrowRight size={17} />
          العودة إلى الأشخاص
        </button>
      </div>

      <div className="card detail-hero">
        <div className="detail-hero-top">
          <div className="detail-identity">
            <div className={`avatar avatar-lg ${avatarTone}`}>
              {getInitials(summary.person.name)}
            </div>
            <div>
              <h1 className="detail-name">{summary.person.name}</h1>
              <div className="detail-sub">
                {summary.person.phone && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Phone size={13} />
                    <span className="num ltr" dir="ltr">{summary.person.phone}</span>
                  </span>
                )}
                {summary.person.note && <span>· {summary.person.note}</span>}
                {summary.overdueLoans.length > 0 && (
                  <span className="badge badge-danger">
                    متأخر {summary.overdueLoans[0].daysOverdue} يوم
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-whatsapp btn-sm"
              onClick={() => onOpenWhatsApp(summary, null)}
            >
              <WhatsAppIcon size={15} />
              مشاركة كشف الحساب
            </button>
            <button
              type="button"
              className="btn-icon"
              aria-label="تعديل الشخص"
              onClick={() => onEditPerson(summary.person)}
            >
              <Edit3 size={16} />
            </button>
            <button
              type="button"
              className="btn-icon"
              aria-label="حذف الشخص"
              style={{ color: 'var(--danger)' }}
              onClick={() => setConfirmDeletePerson((v) => !v)}
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        {confirmDeletePerson && (
          <div className="confirm-inline" style={{ marginTop: 14 }}>
            <span style={{ flex: 1 }}>
              هل أنت متأكد من حذف <strong>{summary.person.name}</strong> مع كل حركاته ({summary.txCount})؟
            </span>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                onDeletePerson(summary.person.id);
                onBack();
              }}
            >
              نعم، احذف
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setConfirmDeletePerson(false)}
            >
              إلغاء
            </button>
          </div>
        )}

        <div className="detail-balances">
          <div className="detail-stat">
            <div className="detail-stat-label">رصيد السلف (لك عنده)</div>
            <div className="detail-stat-value loan num">{formatMoney(summary.loanBalance)}</div>
            <div className="field-hint" style={{ marginTop: 2 }}>
              إجمالي: {formatMoney(summary.loanGivenTotal)} · مسدد: {formatMoney(summary.loanRepaidTotal)}
            </div>
          </div>

          <div className="detail-stat">
            <div className="detail-stat-label">رصيد الأمانات (له عندك)</div>
            <div className="detail-stat-value deposit num">{formatMoney(summary.depositBalance)}</div>
            <div className="field-hint" style={{ marginTop: 2 }}>
              مودع: {formatMoney(summary.depositReceivedTotal)} · مسترجع: {formatMoney(summary.depositReturnedTotal)}
            </div>
          </div>

          <div className="detail-stat">
            <div className="detail-stat-label">
              {summary.netBalance > 0
                ? 'الصافي النهائي (لك)'
                : summary.netBalance < 0
                  ? 'الصافي النهائي (عليك)'
                  : 'الصافي النهائي'}
            </div>
            <div className={`detail-stat-value num ${netTone}`}>
              {summary.netBalance === 0 ? 'خالص ✓' : formatMoney(Math.abs(summary.netBalance))}
            </div>
            <div className="field-hint" style={{ marginTop: 2 }}>
              عدد الحركات: {summary.txCount}
            </div>
          </div>
        </div>

        <div className="detail-actions">
          <button
            type="button"
            className="btn btn-loan btn-sm"
            onClick={() => onAddTx(summary.person.id, 'loan_give')}
          >
            <ArrowUpRight size={15} />
            إعطاء سلفة
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onAddTx(summary.person.id, 'loan_repay')}
          >
            <ArrowDownLeft size={15} />
            استلام سداد
          </button>
          <button
            type="button"
            className="btn btn-deposit btn-sm"
            onClick={() => onAddTx(summary.person.id, 'deposit_receive')}
          >
            <ShieldCheck size={15} />
            استلام أمانة
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onAddTx(summary.person.id, 'deposit_return')}
          >
            <RotateCcw size={15} />
            إرجاع أمانة
          </button>
        </div>
      </div>

      {/* Movements History */}
      <div className="card card-padded">
        <div className="card-header">
          <h2 className="card-title">سجل الحركات مع {summary.person.name}</h2>
          <span className="badge badge-neutral num">{personTxs.length} حركة</span>
        </div>

        {personTxs.length === 0 ? (
          <div className="empty-state" style={{ padding: '26px 12px' }}>
            <p className="empty-title">لا توجد حركات مسجلة بعد</p>
            <p className="empty-desc">استخدم الأزرار أعلاه لتسجيل سلفة أو أمانة جديدة.</p>
          </div>
        ) : (
          <div className="tx-list">
            {personTxs.map((tx) => {
              const meta = TX_META[tx.type];
              return (
                <div key={tx.id}>
                  <div className="tx-row">
                    <span className={`tx-icon ${tx.type}`}>
                      <TxTypeIcon type={tx.type} size={17} />
                    </span>
                    <div className="tx-body">
                      <div className="tx-title">
                        <span>{meta.label}</span>
                        {tx.dueDate && tx.type === 'loan_give' && (
                          <span className="badge badge-neutral" style={{ fontWeight: 500 }}>
                            <Calendar size={11} /> استحقاق {formatDateArabic(tx.dueDate)}
                          </span>
                        )}
                      </div>
                      <div className="tx-meta">
                        <span>{formatDateArabic(tx.date)}</span>
                        {tx.note && <span>· {tx.note}</span>}
                      </div>
                    </div>

                    <div className="tx-right">
                      <span className={`tx-amount num ${tx.type}`}>{formatMoney(tx.amount)}</span>
                      <div className="tx-mini-actions">
                        <button
                          type="button"
                          className="btn-icon ghost"
                          style={{ width: 28, height: 28, color: 'var(--whatsapp)' }}
                          aria-label="إرسال إيصال عبر واتساب"
                          onClick={() => onOpenWhatsApp(summary, tx)}
                        >
                          <WhatsAppIcon size={14} />
                        </button>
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
                          onClick={() =>
                            setConfirmDeleteTxId((cur) => (cur === tx.id ? null : tx.id))
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                  {confirmDeleteTxId === tx.id && (
                    <div className="confirm-inline" style={{ marginBottom: 8 }}>
                      <span style={{ flex: 1 }}>حذف هذه الحركة ({formatMoney(tx.amount)})؟</span>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => {
                          onDeleteTx(tx.id);
                          setConfirmDeleteTxId(null);
                        }}
                      >
                        تأكيد الحذف
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setConfirmDeleteTxId(null)}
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
    </div>
  );
}
