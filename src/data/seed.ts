import type { AppData } from '../types';

function offsetISO(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createSampleData(theme: 'light' | 'dark' = 'light'): AppData {
  return {
    version: 1,
    isSampleData: true,
    settings: {
      theme,
      ownerName: '',
      pinHash: null,
    },
    people: [
      {
        id: 'p-1',
        name: 'محمد الصادق',
        phone: '0912345678',
        note: 'صديق وزميل عمل',
        createdAt: `${offsetISO(-42)}T09:00:00.000Z`,
      },
      {
        id: 'p-2',
        name: 'عبدالرحمن الفيتوري',
        phone: '0925551432',
        note: 'أمانة محفوظة للسفر',
        createdAt: `${offsetISO(-30)}T11:20:00.000Z`,
      },
      {
        id: 'p-3',
        name: 'سالم الورفلي',
        phone: '0943218890',
        note: 'سلفة صيانة سيارة',
        createdAt: `${offsetISO(-26)}T15:10:00.000Z`,
      },
      {
        id: 'p-4',
        name: 'أحمد الزليطني',
        phone: '0918876543',
        note: 'لديه أمانة واستلف منها مبلغاً بسيطاً',
        createdAt: `${offsetISO(-18)}T18:40:00.000Z`,
      },
      {
        id: 'p-5',
        name: 'فاطمة المبروك',
        phone: '0927741209',
        note: 'حساب مسدد بالكامل',
        createdAt: `${offsetISO(-35)}T12:00:00.000Z`,
      },
    ],
    transactions: [
      {
        id: 't-1',
        personId: 'p-1',
        type: 'loan_give',
        amount: 2500,
        date: offsetISO(-28),
        dueDate: offsetISO(-5),
        note: 'سلفة مستعجلة لإيجار الشقة',
        createdAt: `${offsetISO(-28)}T10:15:00.000Z`,
      },
      {
        id: 't-2',
        personId: 'p-1',
        type: 'loan_repay',
        amount: 1000,
        date: offsetISO(-12),
        note: 'دفعة أولى نقداً',
        createdAt: `${offsetISO(-12)}T17:30:00.000Z`,
      },
      {
        id: 't-3',
        personId: 'p-2',
        type: 'deposit_receive',
        amount: 4200,
        date: offsetISO(-24),
        note: 'أمانة محفوظة لحين موعد السفر',
        createdAt: `${offsetISO(-24)}T14:00:00.000Z`,
      },
      {
        id: 't-4',
        personId: 'p-2',
        type: 'deposit_return',
        amount: 700,
        date: offsetISO(-7),
        note: 'أخذ جزءاً منها لالتزام شخصي',
        createdAt: `${offsetISO(-7)}T19:05:00.000Z`,
      },
      {
        id: 't-5',
        personId: 'p-3',
        type: 'loan_give',
        amount: 1850,
        date: offsetISO(-9),
        dueDate: offsetISO(14),
        note: 'قطع غيار وصيانة السيارة',
        createdAt: `${offsetISO(-9)}T13:20:00.000Z`,
      },
      {
        id: 't-6',
        personId: 'p-4',
        type: 'deposit_receive',
        amount: 2000,
        date: offsetISO(-18),
        note: 'أمانة لحين إتمام الشراء',
        createdAt: `${offsetISO(-18)}T18:45:00.000Z`,
      },
      {
        id: 't-7',
        personId: 'p-4',
        type: 'loan_give',
        amount: 600,
        date: offsetISO(-3),
        dueDate: offsetISO(10),
        note: 'مصروف سريع لحين تصفية الحساب',
        createdAt: `${offsetISO(-3)}T11:10:00.000Z`,
      },
      {
        id: 't-8',
        personId: 'p-5',
        type: 'loan_give',
        amount: 800,
        date: offsetISO(-35),
        note: 'سلفة قصيرة المدة',
        createdAt: `${offsetISO(-35)}T12:05:00.000Z`,
      },
      {
        id: 't-9',
        personId: 'p-5',
        type: 'loan_repay',
        amount: 800,
        date: offsetISO(-15),
        note: 'سداد كامل المبلغ',
        createdAt: `${offsetISO(-15)}T16:40:00.000Z`,
      },
    ],
  };
}
