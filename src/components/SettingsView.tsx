import { useRef, useState } from 'react';
import {
  Database,
  Download,
  Lock,
  Moon,
  RotateCcw,
  Shield,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AppData } from '../types';
import { exportTransactionsToCSV } from '../utils/format';
import { downloadBackupJSON, hashPin, parseBackupJSON } from '../utils/storage';

interface SettingsViewProps {
  data: AppData;
  canInstallPWA: boolean;
  onInstallPWA: () => void;
  onToggleTheme: () => void;
  onUpdateOwnerName: (name: string) => void;
  onSetPinHash: (hash: string | null) => void;
  onRestoreBackup: (payload: { people: AppData['people']; transactions: AppData['transactions']; ownerName?: string }) => void;
  onLoadSample: () => void;
  onResetAll: () => void;
  onToast: (msg: string, isError?: boolean) => void;
}

export function SettingsView({
  data,
  canInstallPWA,
  onInstallPWA,
  onToggleTheme,
  onUpdateOwnerName,
  onSetPinHash,
  onRestoreBackup,
  onLoadSample,
  onResetAll,
  onToast,
}: SettingsViewProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [ownerDraft, setOwnerDraft] = useState(data.settings.ownerName);
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [showPinForm, setShowPinForm] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSaveOwner = () => {
    onUpdateOwnerName(ownerDraft.trim());
    onToast('تم حفظ الاسم المستخدم في الإيصالات');
  };

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinInput)) {
      onToast('يجب أن يتكون الرمز من 4 أرقام فقط', true);
      return;
    }
    if (pinInput !== pinConfirm) {
      onToast('الرمزان غير متطابقين', true);
      return;
    }
    const h = await hashPin(pinInput);
    onSetPinHash(h);
    setPinInput('');
    setPinConfirm('');
    setShowPinForm(false);
    onToast('تم تفعيل قفل التطبيق برمز سري');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBackupJSON(text);
      if (!parsed) {
        onToast('ملف النسخة الاحتياطية غير صالح', true);
        return;
      }
      onRestoreBackup(parsed);
      onToast(`تمت الاستعادة بنجاح (${parsed.people.length} أشخاص، ${parsed.transactions.length} حركة)`);
    } catch {
      onToast('تعذرت قراءة الملف', true);
    } finally {
      e.target.value = '';
    }
  };

  const handleExportCSV = () => {
    if (data.transactions.length === 0) {
      onToast('لا توجد بيانات لتصديرها', true);
      return;
    }
    const map = new Map(data.people.map((p) => [p.id, p]));
    exportTransactionsToCSV(data.transactions, map);
    onToast('تم تصدير ملف Excel (CSV)');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">الإعدادات والنسخ الاحتياطي</h1>
          <p className="page-subtitle">تخصيص المظهر، حماية الخصوصية، وحفظ بياناتك بأمان على جهازك</p>
        </div>
      </div>

      <div className="settings-stack">
        {/* Appearance & Identity */}
        <div className="card card-padded">
          <div className="card-header">
            <h2 className="card-title">
              {data.settings.theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
              المظهر والهوية
            </h2>
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-info-title">الوضع الليلي</div>
              <div className="setting-info-desc">تبديل فوري بين التصميم النهاري الهادئ والداكن الأنيق</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={data.settings.theme === 'dark'}
              className={`switch ${data.settings.theme === 'dark' ? 'on' : ''}`}
              onClick={onToggleTheme}
            />
          </div>

          <div className="setting-row" style={{ flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 220px' }}>
              <div className="setting-info-title">الاسم في الإيصالات ورسائل واتساب</div>
              <div className="setting-info-desc">يظهر تلقائياً في توقيع الإيصالات المُرسلة للآخرين (اختياري)</div>
            </div>
            <div style={{ display: 'flex', gap: 8, width: 'min(100%, 300px)' }}>
              <input
                type="text"
                className="input"
                placeholder="مثال: أحمد الوافي"
                value={ownerDraft}
                onChange={(e) => setOwnerDraft(e.target.value)}
              />
              <button type="button" className="btn btn-primary btn-sm" onClick={handleSaveOwner}>
                حفظ
              </button>
            </div>
          </div>
        </div>

        {/* Security */}
        <div className="card card-padded">
          <div className="card-header">
            <h2 className="card-title">
              <Shield size={18} />
              الخصوصية وقفل التطبيق
            </h2>
          </div>

          <div className="setting-row" style={{ flexWrap: 'wrap' }}>
            <div>
              <div className="setting-info-title">رمز القفل (PIN)</div>
              <div className="setting-info-desc">
                {data.settings.pinHash
                  ? 'مفعّل — يُطلب الرمز عند فتح التطبيق لحماية سجلاتك'
                  : 'غير مفعّل — يمكنك تعيين رمز من 4 أرقام لحماية بياناتك'}
              </div>
            </div>
            <div className="setting-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowPinForm((v) => !v)}
              >
                <Lock size={14} />
                {data.settings.pinHash ? 'تغيير الرمز' : 'تفعيل القفل'}
              </button>
              {data.settings.pinHash && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    onSetPinHash(null);
                    setShowPinForm(false);
                    onToast('تم إلغاء قفل التطبيق');
                  }}
                >
                  إلغاء القفل
                </button>
              )}
            </div>
          </div>

          {showPinForm && (
            <form onSubmit={handleSavePin} style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-row">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  className="input"
                  placeholder="الرمز الجديد (4 أرقام)"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                />
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  className="input"
                  placeholder="تأكيد الرمز"
                  value={pinConfirm}
                  onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, '').slice(0, 4))}
                />
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowPinForm(false)}>
                  إلغاء
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  حفظ الرمز
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Backup & Data */}
        <div className="card card-padded">
          <div className="card-header">
            <h2 className="card-title">
              <Database size={18} />
              البيانات والنسخ الاحتياطي
            </h2>
            <span className="badge badge-neutral num">
              {data.people.length} أشخاص · {data.transactions.length} حركة
            </span>
          </div>

          <div className="setting-row" style={{ flexWrap: 'wrap' }}>
            <div>
              <div className="setting-info-title">نسخة احتياطية كاملة (JSON)</div>
              <div className="setting-info-desc">احفظ نسخة من جميع البيانات على جهازك أو في Drive لاسترجاعها في أي وقت</div>
            </div>
            <div className="setting-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  downloadBackupJSON(data);
                  onToast('تم تحميل ملف النسخة الاحتياطية');
                }}
              >
                <Download size={14} />
                تصدير نسخة
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fileRef.current?.click()}
              >
                <Upload size={14} />
                استعادة نسخة
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                style={{ display: 'none' }}
                onChange={handleImportFile}
              />
            </div>
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-info-title">تصدير جدول Excel (CSV)</div>
              <div className="setting-info-desc">ملف جدول عربي منسّق يفتح مباشرة في Excel أو Google Sheets</div>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportCSV}>
              <Download size={14} />
              تصدير CSV
            </button>
          </div>

          <div className="setting-row" style={{ flexWrap: 'wrap' }}>
            <div>
              <div className="setting-info-title">إدارة السجل</div>
              <div className="setting-info-desc">تحميل بيانات تجريبية للمعاينة أو تصفير التطبيق بالكامل</div>
            </div>
            <div className="setting-actions">
              <button type="button" className="btn btn-secondary btn-sm" onClick={onLoadSample}>
                <RotateCcw size={14} />
                بيانات تجريبية
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => setConfirmReset((v) => !v)}
              >
                <Trash2 size={14} />
                حذف الكل
              </button>
            </div>
          </div>

          {confirmReset && (
            <div className="confirm-inline" style={{ marginTop: 12 }}>
              <span style={{ flex: 1 }}>هل أنت متأكد من مسح جميع الأشخاص والحركات نهائياً؟ يُنصح بأخذ نسخة احتياطية أولاً.</span>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                }}
              >
                نعم، امسح الكل
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setConfirmReset(false)}
              >
                إلغاء
              </button>
            </div>
          )}
        </div>

        {/* PWA Mobile Install */}
        <div className="card card-padded">
          <div className="card-header">
            <h2 className="card-title">
              <Smartphone size={18} />
              التثبيت على الهاتف
            </h2>
          </div>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.7 }}>
            التطبيق مجهّز بتقنية <strong>PWA</strong> ليعمل بسرعة ومن دون إنترنت بعد تثبيته على هاتفك:
            <br />• على <strong>أندرويد (Chrome)</strong>: اضغط القائمة ⋮ ثم «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».
            <br />• على <strong>آيفون (Safari)</strong>: اضغط زر المشاركة ثم «إضافة إلى الصفحة الرئيسية».
          </p>
          {canInstallPWA && (
            <div style={{ marginTop: 12 }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={onInstallPWA}>
                <Smartphone size={15} />
                تثبيت ذِمّتي الآن
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
