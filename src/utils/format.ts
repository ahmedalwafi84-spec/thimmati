import type {
  OverdueLoanItem,
  Person,
  PersonSummary,
  Transaction,
  TransactionType,
} from '../types';
import { TX_META } from '../types';

export const CURRENCY_LABEL = 'د.ل';

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function roundMoney(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function formatAmount(val: number): string {
  const abs = Math.abs(roundMoney(val));
  const hasDecimals = abs % 1 !== 0;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(abs);
}

export function formatMoney(val: number, showSign = false): string {
  const rounded = roundMoney(val);
  const sign = showSign ? (rounded > 0 ? '+' : rounded < 0 ? '−' : '') : rounded < 0 ? '−' : '';
  return `${sign}${formatAmount(rounded)} ${CURRENCY_LABEL}`;
}

export function formatDateArabic(iso?: string | null): string {
  if (!iso) return '';
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return new Intl.DateTimeFormat('ar-LY-u-nu-latn', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function daysBetweenISO(fromISO: string, toISO: string): number {
  const [y1, m1, d1] = fromISO.split('-').map(Number);
  const [y2, m2, d2] = toISO.split('-').map(Number);
  const a = Date.UTC(y1, m1 - 1, d1);
  const b = Date.UTC(y2, m2 - 1, d2);
  return Math.round((b - a) / 86400000);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '؟';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[1][0]}`;
}

/**
 * Normalize phone number for WhatsApp wa.me links (supports Libyan 09xxxxxxxx numbers).
 */
export function normalizePhoneForWhatsApp(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, '');
  if (!digits) return null;
  let clean = digits.replace(/^\+/, '');
  if (clean.startsWith('00')) {
    clean = clean.slice(2);
  }
  // Libyan local mobile format: 09XXXXXXXX (10 digits) -> 2189XXXXXXXX
  if (clean.length === 10 && clean.startsWith('09')) {
    clean = `218${clean.slice(1)}`;
  } else if (clean.length === 9 && clean.startsWith('9')) {
    clean = `218${clean}`;
  }
  return clean.length >= 8 ? clean : null;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const normalized = normalizePhoneForWhatsApp(phone);
  const encoded = encodeURIComponent(message);
  if (normalized) {
    return `https://wa.me/${normalized}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

/**
 * Compute per-person financial summary using FIFO repayment matching for accurate overdue loans.
 */
export function computePersonSummary(
  person: Person,
  allTransactions: Transaction[],
  today = todayISO()
): PersonSummary {
  const txs = allTransactions
    .filter((t) => t.personId === person.id)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));

  let loanGivenTotal = 0;
  let loanRepaidTotal = 0;
  let depositReceivedTotal = 0;
  let depositReturnedTotal = 0;

  const loansQueue: { tx: Transaction; remaining: number }[] = [];

  for (const tx of txs) {
    if (tx.type === 'loan_give') {
      loanGivenTotal = roundMoney(loanGivenTotal + tx.amount);
      loansQueue.push({ tx, remaining: tx.amount });
    } else if (tx.type === 'loan_repay') {
      loanRepaidTotal = roundMoney(loanRepaidTotal + tx.amount);
      let left = tx.amount;
      for (const item of loansQueue) {
        if (left <= 0) break;
        const pay = Math.min(item.remaining, left);
        item.remaining = roundMoney(item.remaining - pay);
        left = roundMoney(left - pay);
      }
    } else if (tx.type === 'deposit_receive') {
      depositReceivedTotal = roundMoney(depositReceivedTotal + tx.amount);
    } else if (tx.type === 'deposit_return') {
      depositReturnedTotal = roundMoney(depositReturnedTotal + tx.amount);
    }
  }

  const loanBalance = roundMoney(loanGivenTotal - loanRepaidTotal);
  const depositBalance = roundMoney(depositReceivedTotal - depositReturnedTotal);
  const netBalance = roundMoney(loanBalance - depositBalance);

  const overdueLoans: OverdueLoanItem[] = [];
  let overdueAmount = 0;
  let nextDueDate: string | null = null;

  if (loanBalance > 0) {
    for (const item of loansQueue) {
      if (item.remaining > 0 && item.tx.dueDate) {
        const diff = daysBetweenISO(item.tx.dueDate, today);
        if (diff > 0) {
          overdueLoans.push({
            tx: item.tx,
            remainingAmount: item.remaining,
            daysOverdue: diff,
          });
          overdueAmount = roundMoney(overdueAmount + item.remaining);
        } else if (!nextDueDate || item.tx.dueDate < nextDueDate) {
          nextDueDate = item.tx.dueDate;
        }
      }
    }
  }

  const lastTx = txs.length > 0 ? txs[txs.length - 1] : null;
  let status: PersonSummary['status'] = 'settled';
  if (overdueLoans.length > 0) {
    status = 'overdue';
  } else if (loanBalance > 0 && depositBalance > 0) {
    status = 'mixed';
  } else if (loanBalance > 0) {
    status = 'loan';
  } else if (depositBalance > 0) {
    status = 'deposit';
  }

  return {
    person,
    loanGivenTotal,
    loanRepaidTotal,
    loanBalance,
    depositReceivedTotal,
    depositReturnedTotal,
    depositBalance,
    netBalance,
    txCount: txs.length,
    lastTxDate: lastTx?.date ?? null,
    lastTx,
    overdueLoans,
    overdueAmount,
    nextDueDate,
    status,
  };
}

export type WhatsAppMessageKind = 'summary' | 'reminder' | 'deposit' | 'receipt';

export function buildWhatsAppMessage(
  kind: WhatsAppMessageKind,
  summary: PersonSummary,
  ownerName: string,
  specificTx?: Transaction | null
): string {
  const sig = ownerName.trim() ? `\n\nتحياتي، ${ownerName.trim()}` : '\n\nمع خالص التقدير والاحترام';
  const name = summary.person.name;
  const dateNow = formatDateArabic(todayISO());

  if (kind === 'receipt' && specificTx) {
    const meta = TX_META[specificTx.type];
    const lines = [
      `السلام عليكم أخي ${name}،`,
      `تأكيد عملية من سجل *ذِمّتي*`,
      `━━━━━━━━━━━━━━`,
      `نوع الحركة: *${meta.label}*`,
      `المبلغ: *${formatMoney(specificTx.amount)}*`,
      `التاريخ: ${formatDateArabic(specificTx.date)}`,
    ];
    if (specificTx.dueDate && specificTx.type === 'loan_give') {
      lines.push(`موعد السداد المتفق عليه: ${formatDateArabic(specificTx.dueDate)}`);
    }
    if (specificTx.note?.trim()) {
      lines.push(`ملاحظة: ${specificTx.note.trim()}`);
    }
    lines.push(`━━━━━━━━━━━━━━`);
    if (summary.loanBalance > 0) {
      lines.push(`رصيد السلف المتبقي (لك): ${formatMoney(summary.loanBalance)}`);
    }
    if (summary.depositBalance > 0) {
      lines.push(`رصيد الأمانة المحفوظة (له): ${formatMoney(summary.depositBalance)}`);
    }
    if (summary.loanBalance === 0 && summary.depositBalance === 0) {
      lines.push(`الحالة: الحساب خالص تماماً ✓`);
    }
    return `${lines.join('\n')}${sig}`;
  }

  if (kind === 'reminder') {
    const lines = [
      `السلام عليكم أخي ${name}، أتمنى أن تكون بخير وعافية.`,
      `تذكير لطيف بخصوص رصيد السلفة المسجل لدينا:`,
      `━━━━━━━━━━━━━━`,
      `المبلغ المتبقي: *${formatMoney(Math.max(0, summary.loanBalance))}*`,
    ];
    if (summary.overdueLoans.length > 0) {
      const oldest = summary.overdueLoans[0];
      lines.push(
        `موعد الاستحقاق: ${formatDateArabic(oldest.tx.dueDate)} (تجاوز ${oldest.daysOverdue} يوم)`
      );
    } else if (summary.nextDueDate) {
      lines.push(`موعد الاستحقاق: ${formatDateArabic(summary.nextDueDate)}`);
    }
    lines.push(`━━━━━━━━━━━━━━`);
    lines.push(`متى ما تيسر لك الأمر، نسأل الله لك التوفيق والسعة.`);
    return `${lines.join('\n')}${sig}`;
  }

  if (kind === 'deposit') {
    const lines = [
      `السلام عليكم أخي ${name}،`,
      `بيان برصيد الأمانة المحفوظة لك عندي حتى تاريخ ${dateNow}:`,
      `━━━━━━━━━━━━━━`,
      `إجمالي الأمانات المستلمة: ${formatMoney(summary.depositReceivedTotal)}`,
      `إجمالي ما تم إرجاعه: ${formatMoney(summary.depositReturnedTotal)}`,
      `الرصيد المحفوظ حالياً: *${formatMoney(Math.max(0, summary.depositBalance))}*`,
      `━━━━━━━━━━━━━━`,
      `الأمانة محفوظة بالكامل وتحت أمرك متى ما احتجتها.`,
    ];
    return `${lines.join('\n')}${sig}`;
  }

  // Full summary
  const lines = [
    `السلام عليكم أخي ${name}،`,
    `ملخص حسابك في سجل *ذِمّتي* (${dateNow}):`,
    `━━━━━━━━━━━━━━`,
  ];
  if (summary.loanBalance !== 0 || summary.loanGivenTotal > 0) {
    lines.push(`• إجمالي السلف المستلمة: ${formatMoney(summary.loanGivenTotal)}`);
    lines.push(`• المسدد من السلف: ${formatMoney(summary.loanRepaidTotal)}`);
    lines.push(`• المتبقي من السلف: *${formatMoney(summary.loanBalance)}*`);
  }
  if (summary.depositBalance !== 0 || summary.depositReceivedTotal > 0) {
    if (lines.length > 3) lines.push('');
    lines.push(`• إجمالي الأمانات المودعة: ${formatMoney(summary.depositReceivedTotal)}`);
    lines.push(`• المسترجع من الأمانات: ${formatMoney(summary.depositReturnedTotal)}`);
    lines.push(`• الأمانة المحفوظة لك: *${formatMoney(summary.depositBalance)}*`);
  }
  lines.push(`━━━━━━━━━━━━━━`);
  if (summary.netBalance > 0) {
    lines.push(`الصافي: مطلوب منك *${formatMoney(summary.netBalance)}*`);
  } else if (summary.netBalance < 0) {
    lines.push(`الصافي: لك عندي *${formatMoney(Math.abs(summary.netBalance))}*`);
  } else {
    lines.push(`الصافي: *الحساب متوازن / خالص ✓*`);
  }
  return `${lines.join('\n')}${sig}`;
}

export function exportTransactionsToCSV(
  transactions: Transaction[],
  peopleMap: Map<string, Person>
): void {
  const headers = ['التاريخ', 'الشخص', 'رقم الهاتف', 'نوع العملية', 'المبلغ (د.ل)', 'تاريخ الاستحقاق', 'ملاحظة'];
  const rows = transactions
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .map((tx) => {
      const p = peopleMap.get(tx.personId);
      const cols = [
        tx.date,
        p?.name ?? '—',
        p?.phone ?? '',
        TX_META[tx.type].label,
        String(tx.amount),
        tx.dueDate ?? '',
        tx.note ?? '',
      ];
      return cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',');
    });

  // Add UTF-8 BOM so Microsoft Excel opens Arabic properly
  const csv = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `thimmati-ledger-${todayISO()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function filterTypeLabel(type: 'all' | TransactionType): string {
  if (type === 'all') return 'الكل';
  return TX_META[type].label;
}
