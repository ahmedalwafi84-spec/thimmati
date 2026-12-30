export type TransactionType =
  | 'loan_give'       // أعطيته سلفة (لك عنده +)
  | 'loan_repay'      // استلمت سداد سلفة (لك عنده -)
  | 'deposit_receive' // استلمت أمانة (له عندك +)
  | 'deposit_return'; // أرجعت أمانة (له عندك -)

export interface Person {
  id: string;
  name: string;
  phone: string;
  note?: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  personId: string;
  type: TransactionType;
  amount: number;
  date: string;      // YYYY-MM-DD
  dueDate?: string;  // YYYY-MM-DD (optional for loan_give)
  note?: string;
  createdAt: string;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  ownerName: string;
  pinHash: string | null;
}

export interface AppData {
  version: number;
  isSampleData: boolean;
  people: Person[];
  transactions: Transaction[];
  settings: AppSettings;
}

export interface OverdueLoanItem {
  tx: Transaction;
  remainingAmount: number;
  daysOverdue: number;
}

export interface PersonSummary {
  person: Person;
  loanGivenTotal: number;
  loanRepaidTotal: number;
  loanBalance: number;     // > 0 means they owe you
  depositReceivedTotal: number;
  depositReturnedTotal: number;
  depositBalance: number;  // > 0 means you hold money for them
  netBalance: number;      // loanBalance - depositBalance (>0: لك, <0: عليك)
  txCount: number;
  lastTxDate: string | null;
  lastTx: Transaction | null;
  overdueLoans: OverdueLoanItem[];
  overdueAmount: number;
  nextDueDate: string | null;
  status: 'overdue' | 'loan' | 'deposit' | 'mixed' | 'settled';
}

export type NavTab = 'overview' | 'people' | 'ledger' | 'settings';

export const TX_META: Record<
  TransactionType,
  {
    label: string;
    shortLabel: string;
    desc: string;
    group: 'loan' | 'deposit';
    signText: string;
  }
> = {
  loan_give: {
    label: 'إعطاء سلفة',
    shortLabel: 'سلفة جديدة',
    desc: 'أقرضته مبلغاً (يزيد لك)',
    group: 'loan',
    signText: '+',
  },
  loan_repay: {
    label: 'سداد سلفة',
    shortLabel: 'استلام سداد',
    desc: 'استلمت منه دفعة سداد',
    group: 'loan',
    signText: '−',
  },
  deposit_receive: {
    label: 'استلام أمانة',
    shortLabel: 'أمانة مستلمة',
    desc: 'ترك عندك مبلغاً لحفظه',
    group: 'deposit',
    signText: '+',
  },
  deposit_return: {
    label: 'إرجاع أمانة',
    shortLabel: 'تسليم أمانة',
    desc: 'أعدت له جزءاً أو كل أمانته',
    group: 'deposit',
    signText: '−',
  },
};
