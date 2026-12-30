import { useState } from 'react';
import { Delete, Lock } from 'lucide-react';
import { hashPin } from '../utils/storage';

interface PinLockScreenProps {
  pinHash: string;
  onUnlock: () => void;
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

export function PinLockScreen({ pinHash, onUnlock }: PinLockScreenProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const checkPin = async (candidate: string) => {
    const h = await hashPin(candidate);
    if (h === pinHash) {
      onUnlock();
    } else {
      setError(true);
      setTimeout(() => {
        setPin('');
        setError(false);
      }, 480);
    }
  };

  const handlePress = (val: string) => {
    if (error) return;
    if (val === 'del') {
      setPin((prev) => prev.slice(0, -1));
      return;
    }
    if (pin.length >= 4) return;
    const next = pin + val;
    setPin(next);
    if (next.length === 4) {
      void checkPin(next);
    }
  };

  return (
    <div className="pin-screen">
      <div className={`card pin-card ${error ? 'shake' : ''}`}>
        <img src="./icon-192.png" alt="ذمتي" style={{ width: 64, height: 64, borderRadius: 18 }} />
        <div>
          <h1 style={{ fontSize: '1.28rem', margin: 0, fontWeight: 700 }}>ذِمّتي محمي بقفل</h1>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', margin: '6px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Lock size={14} />
            {error ? 'الرمز غير صحيح، حاول مجدداً' : 'أدخل رمز الدخول المكون من 4 أرقام'}
          </p>
        </div>

        <div className="pin-dots" aria-label="حالة إدخال الرمز">
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className={`pin-dot ${idx < pin.length ? 'filled' : ''} ${error ? 'error' : ''}`}
            />
          ))}
        </div>

        <div className="pin-pad">
          {DIGITS.map((d, idx) =>
            d === '' ? (
              <span key={`empty-${idx}`} className="pin-key empty" />
            ) : (
              <button
                key={d}
                type="button"
                className="pin-key"
                aria-label={d === 'del' ? 'حذف رقم' : d}
                onClick={() => handlePress(d)}
              >
                {d === 'del' ? <Delete size={22} /> : d}
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}
