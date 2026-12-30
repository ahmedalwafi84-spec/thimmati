import type { AppData, Person, Transaction } from '../types';
import { createSampleData } from '../data/seed';
import { todayISO } from './format';

const STORAGE_KEY = 'thimmati_app_data_v1';
export const THEME_KEY = 'thimmati_theme';

export function generateId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // ignore storage errors
  }
  return 'light';
}

export function loadAppData(): AppData {
  const initialTheme = getInitialTheme();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createSampleData(initialTheme);
    }
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (!parsed || !Array.isArray(parsed.people) || !Array.isArray(parsed.transactions)) {
      return createSampleData(initialTheme);
    }
    return {
      version: 1,
      isSampleData: Boolean(parsed.isSampleData),
      people: parsed.people,
      transactions: parsed.transactions,
      settings: {
        theme: parsed.settings?.theme === 'dark' ? 'dark' : 'light',
        ownerName: typeof parsed.settings?.ownerName === 'string' ? parsed.settings.ownerName : '',
        pinHash: typeof parsed.settings?.pinHash === 'string' ? parsed.settings.pinHash : null,
      },
    };
  } catch {
    return createSampleData(initialTheme);
  }
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    localStorage.setItem(THEME_KEY, data.settings.theme);
  } catch {
    // ignore quota errors
  }
}

export async function hashPin(pin: string): Promise<string> {
  const salted = `thimmati_pin_v1:${pin}`;
  if (window.crypto?.subtle) {
    const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(salted));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash if SubtleCrypto is unavailable in non-secure context
  let h = 5381;
  for (let i = 0; i < salted.length; i++) {
    h = (h * 33) ^ salted.charCodeAt(i);
  }
  return `fb-${(h >>> 0).toString(16)}`;
}

export function downloadBackupJSON(data: AppData): void {
  const exportPayload = {
    app: 'thimmati',
    exportedAt: new Date().toISOString(),
    ...data,
  };
  const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `thimmati-backup-${todayISO()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseBackupJSON(text: string): { people: Person[]; transactions: Transaction[]; ownerName?: string } | null {
  try {
    const obj = JSON.parse(text);
    if (!obj || !Array.isArray(obj.people) || !Array.isArray(obj.transactions)) {
      return null;
    }
    const validTypes = new Set(['loan_give', 'loan_repay', 'deposit_receive', 'deposit_return']);
    const people: Person[] = obj.people
      .filter((p: Record<string, unknown>) => p && typeof p.id === 'string' && typeof p.name === 'string')
      .map((p: Record<string, unknown>) => ({
        id: String(p.id),
        name: String(p.name).trim(),
        phone: typeof p.phone === 'string' ? p.phone : '',
        note: typeof p.note === 'string' ? p.note : '',
        createdAt: typeof p.createdAt === 'string' ? p.createdAt : new Date().toISOString(),
      }));

    const peopleIds = new Set(people.map((p) => p.id));
    const transactions: Transaction[] = obj.transactions
      .filter(
        (t: Record<string, unknown>) =>
          t &&
          typeof t.id === 'string' &&
          typeof t.personId === 'string' &&
          peopleIds.has(String(t.personId)) &&
          typeof t.type === 'string' &&
          validTypes.has(t.type) &&
          typeof t.amount === 'number' &&
          t.amount > 0 &&
          typeof t.date === 'string'
      )
      .map((t: Record<string, unknown>) => ({
        id: String(t.id),
        personId: String(t.personId),
        type: t.type as Transaction['type'],
        amount: Number(t.amount),
        date: String(t.date),
        dueDate: typeof t.dueDate === 'string' && t.dueDate ? t.dueDate : undefined,
        note: typeof t.note === 'string' ? t.note : undefined,
        createdAt: typeof t.createdAt === 'string' ? t.createdAt : new Date().toISOString(),
      }));

    return {
      people,
      transactions,
      ownerName: typeof obj.settings?.ownerName === 'string' ? obj.settings.ownerName : undefined,
    };
  } catch {
    return null;
  }
}
