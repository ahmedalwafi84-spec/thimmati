import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import type { Person } from '../types';

interface PersonModalProps {
  open: boolean;
  editingPerson?: Person | null;
  onClose: () => void;
  onSave: (payload: { id?: string; name: string; phone: string; note: string }) => void;
}

export function PersonModal({ open, editingPerson, onClose, onSave }: PersonModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(editingPerson?.name ?? '');
    setPhone(editingPerson?.phone ?? '');
    setNote(editingPerson?.note ?? '');
    setError('');
  }, [open, editingPerson]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('يرجى إدخال اسم الشخص');
      return;
    }
    onSave({
      id: editingPerson?.id,
      name: trimmed,
      phone: phone.trim(),
      note: note.trim(),
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="person-modal-title">
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title" id="person-modal-title">
            {editingPerson ? 'تعديل بيانات الشخص' : 'إضافة شخص جديد'}
          </h2>
          <button type="button" className="btn-icon ghost" onClick={onClose} aria-label="إغلاق">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="field">
              <label className="field-label" htmlFor="person-name-input">
                الاسم الكامل *
              </label>
              <input
                id="person-name-input"
                type="text"
                className="input"
                placeholder="مثال: محمد الصادق"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                autoFocus
              />
              {error && <span className="field-error">{error}</span>}
            </div>

            <div className="field">
              <label className="field-label" htmlFor="person-phone-input">
                <span>رقم الهاتف (واتساب)</span>
                <span className="field-hint">اختياري</span>
              </label>
              <input
                id="person-phone-input"
                type="tel"
                dir="ltr"
                className="input"
                style={{ textAlign: 'right' }}
                placeholder="091 234 5678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <span className="field-hint">يُحوَّل تلقائياً لرمز ليبيا (+218) عند فتح واتساب.</span>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="person-note-input">
                <span>ملاحظة</span>
                <span className="field-hint">اختياري</span>
              </label>
              <textarea
                id="person-note-input"
                className="textarea"
                placeholder="مثال: زميل عمل، قريب، عميل..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              إلغاء
            </button>
            <button type="submit" className="btn btn-primary" id="save-person-btn">
              {editingPerson ? 'حفظ التعديلات' : 'إضافة الشخص'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
