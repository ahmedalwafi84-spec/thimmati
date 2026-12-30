import { useEffect, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import type { PersonSummary, Transaction } from '../types';
import {
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  normalizePhoneForWhatsApp,
  type WhatsAppMessageKind,
} from '../utils/format';
import { downloadReceiptPNG } from '../utils/receiptImage';
import { WhatsAppIcon } from './Icons';

interface WhatsAppModalProps {
  open: boolean;
  summary: PersonSummary | null;
  specificTx?: Transaction | null;
  initialKind?: WhatsAppMessageKind;
  ownerName: string;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export function WhatsAppModal({
  open,
  summary,
  specificTx,
  initialKind,
  ownerName,
  onClose,
  onToast,
}: WhatsAppModalProps) {
  const [kind, setKind] = useState<WhatsAppMessageKind>('summary');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!open || !summary) return;
    const defaultKind: WhatsAppMessageKind =
      initialKind ??
      (specificTx
        ? 'receipt'
        : summary.overdueLoans.length > 0
          ? 'reminder'
          : summary.depositBalance > 0 && summary.loanBalance === 0
            ? 'deposit'
            : 'summary');
    setKind(defaultKind);
    setMessage(buildWhatsAppMessage(defaultKind, summary, ownerName, specificTx));
    setCopied(false);
  }, [open, summary, specificTx, initialKind, ownerName]);

  if (!open || !summary) return null;

  const handleSelectKind = (next: WhatsAppMessageKind) => {
    setKind(next);
    setMessage(buildWhatsAppMessage(next, summary, ownerName, specificTx));
    setCopied(false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      onToast('تم نسخ نص الرسالة بنجاح');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast('تعذر النسخ التلقائي، يمكنك تحديد النص ونسخه يدوياً');
    }
  };

  const handleDownloadPNG = async () => {
    setDownloading(true);
    try {
      await downloadReceiptPNG(summary, ownerName, kind === 'receipt' ? specificTx : null);
      onToast('تم حفظ صورة الإيصال على جهازك');
    } finally {
      setDownloading(false);
    }
  };

  const normalizedPhone = normalizePhoneForWhatsApp(summary.person.phone);
  const waUrl = buildWhatsAppUrl(summary.person.phone, message);

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="wa-modal-title">
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560 }}>
        <div className="modal-header">
          <h2 className="modal-title" id="wa-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ color: 'var(--whatsapp)', display: 'inline-flex' }}>
              <WhatsAppIcon size={20} />
            </span>
            مشاركة عبر واتساب — {summary.person.name}
          </h2>
          <button type="button" className="btn-icon ghost" onClick={onClose} aria-label="إغلاق">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {/* Template Tabs */}
          <div className="wa-tabs">
            {specificTx && (
              <button
                type="button"
                className={`chip ${kind === 'receipt' ? 'active' : ''}`}
                onClick={() => handleSelectKind('receipt')}
              >
                إيصال الحركة
              </button>
            )}
            <button
              type="button"
              className={`chip ${kind === 'summary' ? 'active' : ''}`}
              onClick={() => handleSelectKind('summary')}
            >
              ملخص الحساب
            </button>
            {summary.loanBalance > 0 && (
              <button
                type="button"
                className={`chip ${kind === 'reminder' ? 'active' : ''}`}
                onClick={() => handleSelectKind('reminder')}
              >
                تذكير لطيف بالسلفة
              </button>
            )}
            {summary.depositBalance > 0 && (
              <button
                type="button"
                className={`chip ${kind === 'deposit' ? 'active' : ''}`}
                onClick={() => handleSelectKind('deposit')}
              >
                بيان الأمانة
              </button>
            )}
          </div>

          <div className="field">
            <label className="field-label" htmlFor="wa-message-textarea">
              <span>معاينة الرسالة (يمكنك تعديلها قبل الإرسال)</span>
            </label>
            <textarea
              id="wa-message-textarea"
              dir="rtl"
              className="wa-preview-box textarea"
              rows={11}
              style={{ textAlign: 'right', direction: 'rtl', minHeight: 245 }}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            {!normalizedPhone ? (
              <span className="field-hint">
                لا يوجد رقم هاتف محفوظ لـ {summary.person.name} — سيفتح واتساب لتختار جهة الاتصال مباشرة.
              </span>
            ) : (
              <span className="field-hint">
                سيتم الإرسال مباشرة إلى الرقم:{' '}
                <span className="num ltr" dir="ltr">+{normalizedPhone}</span>
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopy}>
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? 'تم النسخ' : 'نسخ النص'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleDownloadPNG}
              disabled={downloading}
            >
              <Download size={15} />
              {downloading ? 'جارٍ التجهيز...' : 'تحميل كصورة إيصال (PNG)'}
            </button>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            إغلاق
          </button>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp"
            id="send-whatsapp-link"
          >
            <WhatsAppIcon size={17} />
            إرسال عبر واتساب
          </a>
        </div>
      </div>
    </div>
  );
}
