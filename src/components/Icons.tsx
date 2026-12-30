import {
  ArrowDownLeft,
  ArrowUpRight,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import type { TransactionType } from '../types';

export function TxTypeIcon({ type, size = 18 }: { type: TransactionType; size?: number }) {
  switch (type) {
    case 'loan_give':
      return <ArrowUpRight size={size} strokeWidth={2.2} />;
    case 'loan_repay':
      return <ArrowDownLeft size={size} strokeWidth={2.2} />;
    case 'deposit_receive':
      return <ShieldCheck size={size} strokeWidth={2.1} />;
    case 'deposit_return':
      return <RotateCcw size={size} strokeWidth={2.1} />;
  }
}

export function WhatsAppIcon({ size = 17 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm0 1.67c2.2 0 4.26.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.82c0 4.54-3.7 8.23-8.24 8.23-1.48 0-2.93-.39-4.19-1.15l-.3-.17-3.12.82.83-3.04-.2-.32a8.18 8.18 0 0 1-1.26-4.38c.01-4.53 3.7-8.23 8.25-8.23zm-3.52 4.38c-.19 0-.49.07-.75.35-.26.28-.98.96-.98 2.34 0 1.38 1.01 2.72 1.15 2.91.14.19 1.97 3.08 4.83 4.2 2.38.94 2.86.75 3.38.7.52-.05 1.67-.68 1.9-1.34.23-.66.23-1.22.16-1.34-.07-.12-.26-.19-.54-.33s-1.67-.82-1.93-.92c-.26-.09-.45-.14-.64.14-.19.28-.73.92-.89 1.11-.16.19-.33.21-.61.07-.28-.14-1.19-.44-2.26-1.4-.84-.74-1.4-1.66-1.57-1.94-.16-.28-.02-.43.12-.57.13-.13.28-.33.42-.49.14-.16.19-.28.28-.47.09-.19.05-.35-.02-.49-.07-.14-.62-1.54-.87-2.1-.22-.52-.45-.45-.63-.46z" />
    </svg>
  );
}
