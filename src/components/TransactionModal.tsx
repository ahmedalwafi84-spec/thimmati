import { useEffect, useMemo, useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import type { Person, PersonSummary, Transaction, TransactionType } from '../types';
import { TX_META } from '../types';
import { CURRENCY_LABEL, formatMoney, todayISO } from '../utils/format';
import { TxTypeIcon } from './Icons';

interface TransactionModalProps {
  open: boolean;
  people: Person[];
  summaries: Map<string, PersonSummary>;
  initialPersonId?: string;
  initialType?: TransactionType;
  editingTx?: Transaction | null;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    personId: string;
    newPersonName?: string;
    newPersonPhone?: string;
    type: TransactionType;
    amount: number;
    date: string;
    dueDate?: string;
    note?: string;
  }) => void;
}

const TX_TYPES: TransactionType[] = ['loan_give', 'loan_repay', 'deposit_receive', 'deposit_return'];

export function TransactionModal({
  open,
  people,
  summaries,
  initialPersonId,
  initialType = 'loan_give',
  editingTx,
  onClose,
  onSave,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(initialType);
  const [personId, setPersonId] = useState('');
  const [creatingPerson, setCreatingPerson] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingTx) {
      setType(editingTx.type);
      setPersonId(editingTx.personId);
      setCreatingPerson(false);
      setAmount(String(editingTx.amount));
      setDate(editingTx.date);
      setDueDate(editingTx.dueDate ?? '');
      setNote(editingTx.note ?? '');
    } else {
      setType(initialType);
      const defaultPerson = initialPersonId || people[0]?.id || '';
      setPersonId(defaultPerson);
      setCreatingPerson(people.length === 0);
      setNewName('');
      setNewPhone('');
      setAmount('');
      setDate(todayISO());
      setDueDate('');
      setNote('');
    }
    setError('');
  }, [open, editingTx, initialPersonId, initialType, people]);

  const selectedSummary = useMemo(
    () => (!creatingPerson && personId ? summaries.get(personId) : undefined),
    [creatingPerson, personId, summaries]
  );

  if (!open) return null;

  const suggestFullLoan = type === 'loan_repay' && selectedSummary && selectedSummary.loanBalance > 0;
  const suggestFullDeposit =
    type === 'deposit_return' && selectedSummary && selectedSummary.depositBalance > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(amount.replace(/,/g, ''));
    if (Number.isNaN(numeric) || numeric <= 0) {
      setError('يرجى إدخال مبلغ صحيح أكبر من صفر');
      return;
    }

    if (creatingPerson) {
      if (!newName.trim()) {
        setError('يرجى إدخال اسم الشخص الجديد');
        return;
      }
    } else if (!personId) {
      setError('يرجى اختيار الشخص أو إضافة شخص جديد');
      return;
    }

    onSave({
      id: editingTx?.id,
      personId,
      newPersonName: creatingPerson ? newName.trim() : undefined,
      newPersonPhone: creatingPerson ? newPhone.trim() : undefined,
      type,
      amount: Math.round((numeric + Number.EPSILON) * 100) / 100,
      date: date || todayISO(),
      dueDate: type === 'loan_give' && dueDate ? dueDate : undefined,
      note: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="tx-modal-title">
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title" id="tx-modal-title">
            {editingTx ? 'تعديل العملية' : 'تسجيل عملية جديدة'}
          </h2>
          <button type="button" className="btn-icon ghost" onClick={onClose} aria-label="إغلاق">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {/* Transaction Type Grid */}
            <div className="field">
              <span className="field-label">نوع العملية</span>
              <div className="type-grid">
                {TX_TYPES.map((t) => {
                  const meta = TX_META[t];
                  const active = type === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      id={`tx-type-${t}`}
                      className={`type-option ${t} ${active ? 'active' : ''}`}
                      onClick={() => setType(t)}
                    >
                      <span className={`tx-icon ${t}`} style={{ width: 32, height: 32, borderRadius: 9 }}>
                        <TxTypeIcon type={t} size={16} />
                      </span>
                      <span>
                        <span className="type-option-title">{meta.label}</span>
                        <span className="type-option-desc">{meta.desc}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Person Select or Quick Create */}
            <div className="field">
              <div className="field-label">
                <span>الشخص *</span>
                {!editingTx && people.length > 0 && (
                  <button
                    type="button"
                    className="btn-ghost btn-sm"
                    style={{ padding: '2px 8px', color: 'var(--brand-text)', fontWeight: 600 }}
                    onClick={() => setCreatingPerson((v) => !v)}
                  >
                    {creatingPerson ? 'اختيار شخص موجود' : (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <UserPlus size={14} /> شخص جديد
                      </span>
                    )}
                  </button>
                )}
              </div>

              {creatingPerson ? (
                <div className="form-row">
                  <input
                    id="tx-new-person-name"
                    type="text"
                    className="input"
                    placeholder="اسم الشخص الجديد *"
                    value={newName}
                    onChange={(e) => {
                      setNewName(e.target.value);
                      if (error) setError('');
                    }}
                  />
                  <input
                    id="tx-new-person-phone"
                    type="tel"
                    dir="ltr"
                    style={{ textAlign: 'right' }}
                    className="input"
                    placeholder="الهاتف (اختياري)"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                  />
                </div>
              ) : (
                <select
                  id="tx-person-select"
                  className="select"
                  value={personId}
                  onChange={(e) => setPersonId(e.target.value)}
                >
                  {people.map((p) => {
                    const s = summaries.get(p.id);
                    const extra =
                      s && s.loanBalance > 0
                        ? ` — سلفة: ${formatMoney(s.loanBalance)}`
                        : s && s.depositBalance > 0
                          ? ` — أمانة: ${formatMoney(s.depositBalance)}`
                          : '';
                    return (
                      <option key={p.id} value={p.id}>
                        {p.name}
                        {extra}
                      </option>
                    );
                  })}
                </select>
              )}
            </div>

            {/* Amount */}
            <div className="field">
              <label className="field-label" htmlFor="tx-amount-input">
                <span>المبلغ *</span>
                {selectedSummary && !editingTx && (
                  <span className="field-hint">
                    {type === 'loan_give' || type === 'loan_repay'
                      ? `رصيد السلف الحالي: ${formatMoney(selectedSummary.loanBalance)}`
                      : `رصيد الأمانة الحالي: ${formatMoney(selectedSummary.depositBalance)}`}
                  </span>
                )}
              </label>
              <div className="amount-input-wrap">
                <input
                  id="tx-amount-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  dir="ltr"
                  style={{ textAlign: 'right' }}
                  className="input"
                  placeholder="0"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    if (error) setError('');
                  }}
                />
                <span className="amount-unit">{CURRENCY_LABEL}</span>
              </div>

              <div className="preset-chips">
                {suggestFullLoan && selectedSummary && (
                  <button
                    type="button"
                    className="preset-chip"
                    style={{ background: 'var(--loan-soft)', color: 'var(--loan-strong)' }}
                    onClick={() => setAmount(String(selectedSummary.loanBalance))}
                  >
                    كامل السلفة ({formatMoney(selectedSummary.loanBalance)})
                  </button>
                )}
                {suggestFullDeposit && selectedSummary && (
                  <button
                    type="button"
                    className="preset-chip"
                    style={{ background: 'var(--deposit-soft)', color: 'var(--deposit-strong)' }}
                    onClick={() => setAmount(String(selectedSummary.depositBalance))}
                  >
                    كامل الأمانة ({formatMoney(selectedSummary.depositBalance)})
                  </button>
                )}
                {[100, 250, 500, 1000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="preset-chip num"
                    onClick={() => setAmount(String(preset))}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Date & Optional Due Date */}
            <div className={type === 'loan_give' ? 'form-row' : 'field'}>
              <div className="field">
                <label className="field-label" htmlFor="tx-date-input">
                  تاريخ العملية
                </label>
                <input
                  id="tx-date-input"
                  type="date"
                  className="input"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>

              {type === 'loan_give' && (
                <div className="field">
                  <label className="field-label" htmlFor="tx-due-input">
                    <span>موعد السداد</span>
                    <span className="field-hint">اختياري</span>
                  </label>
                  <input
                    id="tx-due-input"
                    type="date"
                    className="input"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>
              )}
            </div>

            {/* Note */}
            <div className="field">
              <label className="field-label" htmlFor="tx-note-input">
                <span>سبب العملية / ملاحظة</span>
                <span className="field-hint">اختياري</span>
              </label>
              <input
                id="tx-note-input"
                type="text"
                className="input"
                placeholder={
                  type === 'deposit_receive'
                    ? 'مثال: أمانة محفوظة لحين السفر'
                    : type === 'loan_give'
                      ? 'مثال: سلفة صيانة أو إيجار'
                      : 'مثال: دفعة نقدية'
                }
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            {error && <div className="field-error">{error}</div>}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              إلغاء
            </button>
            <button type="submit" className="btn btn-primary" id="save-tx-btn">
              {editingTx ? 'حفظ التعديل' : 'حفظ العملية'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
