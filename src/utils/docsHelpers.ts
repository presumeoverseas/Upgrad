export const countryFlag = (country?: string): string => {
  switch ((country || '').trim().toLowerCase()) {
    case 'italy':
      return '🇮🇹';
    case 'germany':
      return '🇩🇪';
    case 'uk':
    case 'united kingdom':
      return '🇬🇧';
    case 'canada':
      return '🇨🇦';
    case 'ireland':
      return '🇮🇪';
    case 'france':
      return '🇫🇷';
    case 'australia':
      return '🇦🇺';
    case 'usa':
    case 'united states':
      return '🇺🇸';
    case 'netherlands':
      return '🇳🇱';
    case 'sweden':
      return '🇸🇪';
    case 'finland':
      return '🇫🇮';
    case 'spain':
      return '🇪🇸';
    case 'switzerland':
      return '🇨🇭';
    case 'singapore':
      return '🇸🇬';
    case 'dubai':
    case 'uae':
      return '🇦🇪';
    default:
      return '🌍';
  }
};

export function normalizeConsultancyName(name?: string | null): string {
  const trimmed = (name || '').trim();
  if (!trimmed) return 'upGrad';
  if (trimmed.toLowerCase() === 'upgrad') return 'upGrad';
  if (trimmed.toLowerCase() === 'presume') return 'Presume';
  return trimmed;
}

export function getConsultancyTheme(name: string) {
  const normalized = normalizeConsultancyName(name);
  if (normalized.toLowerCase() === 'upgrad') {
    return {
      name: 'upGrad',
      label: 'upGrad Abroad',
      tag: 'Global Partner',
      gradient: 'from-rose-600 via-red-600 to-orange-500',
      bgSoft: 'bg-rose-50/80',
      border: 'border-rose-200',
      text: 'text-rose-700',
      pill: 'bg-rose-100 text-rose-800 border-rose-200',
      accentBar: 'bg-rose-500',
    };
  }
  return {
    name: normalized,
    label: `${normalized} Abroad`,
    tag: 'Primary Agency',
    gradient: 'from-violet-600 via-purple-600 to-indigo-600',
    bgSoft: 'bg-violet-50/80',
    border: 'border-violet-200',
    text: 'text-violet-700',
    pill: 'bg-violet-100 text-violet-800 border-violet-200',
    accentBar: 'bg-violet-500',
  };
}

export interface UpgradBatchOption {
  batchNumber: number;
  name: string;
}

export function batchLabel(batch?: number | null, options?: readonly UpgradBatchOption[]): string {
  if (batch == null) return 'Unassigned';
  return options?.find((option) => option.batchNumber === batch)?.name ?? `Batch ${batch}`;
}

export function groupByUpgradBatch<T extends { batchNumber?: number | null }>(
  students: T[],
  batchNumbers: readonly number[] = []
) {
  const groups = new Map<number | null, T[]>(batchNumbers.map((batch) => [batch, []]));
  groups.set(null, []);
  for (const student of students) {
    const batch = student.batchNumber ?? null;
    const group = groups.get(batch);
    if (group) group.push(student);
    else groups.set(batch, [student]);
  }
  return [...groups]
    .sort(([a], [b]) => (a ?? Infinity) - (b ?? Infinity))
    .map(([batch, students]) => ({ batch, students }));
}

export function dedupeStudentProfiles<
  T extends {
    id?: string;
    studentId?: string;
    leadId?: string;
    email?: string;
    phone?: string;
    stageNumber?: number;
  },
>(profiles: T[]): T[] {
  const deduped: T[] = [];
  const keyMap = new Map<string, number>();

  const keysFor = (st: T): string[] => {
    const keys: string[] = [];
    if (st.id) keys.push(`id:${String(st.id).toLowerCase()}`);
    if (st.studentId) keys.push(`sid:${String(st.studentId).toLowerCase()}`);
    if (st.leadId) keys.push(`lid:${String(st.leadId).toLowerCase()}`);
    if (st.email && st.email.includes('@')) keys.push(`email:${st.email.trim().toLowerCase()}`);
    const p = (st.phone || '').replace(/\D/g, '').slice(-10);
    if (p.length === 10 && p !== '0000000000') keys.push(`phone:${p}`);
    return keys;
  };

  for (const st of profiles) {
    const keys = keysFor(st);
    let existingIdx: number | undefined;
    for (const k of keys) {
      const idx = keyMap.get(k);
      if (idx !== undefined) {
        existingIdx = idx;
        break;
      }
    }
    if (existingIdx === undefined) {
      const idx = deduped.length;
      deduped.push(st);
      for (const k of keys) keyMap.set(k, idx);
    } else {
      const existing = deduped[existingIdx];
      if ((Number(st.stageNumber) || 1) > (Number(existing.stageNumber) || 1)) {
        deduped[existingIdx] = st;
      }
      for (const k of keys) {
        if (!keyMap.has(k)) keyMap.set(k, existingIdx);
      }
    }
  }
  return deduped;
}

export const FIELD_LIMITS = {
  personName: 80,
  phone: 10,
  email: 120,
  address: 250,
  shortText: 100,
  universityName: 120,
  courseName: 120,
  refId: 40,
  url: 250,
  search: 100,
  title: 120,
  notes: 1000,
  message: 2000,
  amount: 12,
  amountWithCurrency: 20,
  year: 4,
  backlogs: 2,
  percentage: 5,
  score: 5,
  credits: 4,
} as const;

export function sanitizePhone(raw: string): string {
  return (raw || '').replace(/\D/g, '').slice(0, FIELD_LIMITS.phone);
}

export function sanitizeDigits(raw: string, maxLen: number = FIELD_LIMITS.amount): string {
  return (raw || '').replace(/\D/g, '').slice(0, maxLen);
}

export function sanitizeDecimal(raw: string, maxLen: number = FIELD_LIMITS.amount): string {
  const cleaned = (raw || '')
    .replace(/[^0-9.]/g, '')
    .replace(/(\..*)\./g, '$1');
  if (!cleaned) return '';
  const parts = cleaned.split('.');
  const limited = parts.length > 1 ? `${parts[0]}.${parts[1].slice(0, 2)}` : parts[0];
  return limited.slice(0, maxLen);
}

export function sanitizePersonName(raw: string, maxLen: number = FIELD_LIMITS.personName): string {
  return (raw || '').replace(/[^A-Za-z\s.'-]/g, '').slice(0, maxLen);
}

export function limitText(raw: string, maxLen: number = FIELD_LIMITS.shortText): string {
  return (raw || '').slice(0, maxLen);
}

export function isValidPhone(value?: string | null): boolean {
  const trimmed = (value || '').trim();
  return /^\d{10}$/.test(trimmed);
}

export function isValidEmail(value?: string | null): boolean {
  const trimmed = (value || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function isValidPersonName(value?: string | null): boolean {
  const trimmed = (value || '').trim();
  return (
    trimmed.length >= 2 &&
    trimmed.length <= FIELD_LIMITS.personName &&
    /^[A-Za-z][A-Za-z\s.'-]*$/.test(trimmed)
  );
}

export function isValidUrl(value?: string | null): boolean {
  const trimmed = (value || '').trim();
  if (!trimmed) return true;
  try {
    const u = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export type CurrencyCode = 'INR' | 'EUR' | 'GBP' | 'USD' | 'CAD' | 'AUD';

export interface CurrencyOption {
  code: CurrencyCode;
  symbol: string;
  label: string;
}

export const CURRENCIES: readonly CurrencyOption[] = [
  { code: 'INR', symbol: '₹', label: '₹ INR' },
  { code: 'EUR', symbol: '€', label: '€ EUR' },
  { code: 'GBP', symbol: '£', label: '£ GBP' },
  { code: 'USD', symbol: '$', label: '$ USD' },
  { code: 'CAD', symbol: 'C$', label: 'C$ CAD' },
  { code: 'AUD', symbol: 'A$', label: 'A$ AUD' },
] as const;

export function getCurrencyOption(codeOrSymbol?: string | null): CurrencyOption {
  const token = (codeOrSymbol || '').trim().toUpperCase();
  return (
    CURRENCIES.find((c) => c.code === token || c.symbol.toUpperCase() === token) || CURRENCIES[0]
  );
}

export function inferDefaultCurrency(country?: string | null, fieldKey?: string | null): CurrencyCode {
  const k = (fieldKey || '').toLowerCase();
  if (
    k.includes('budget') ||
    k.includes('total_fee') ||
    k.includes('amount_paid') ||
    k.includes('balance') ||
    k.includes('total_package_fee') ||
    k.includes('agreed_budget')
  ) {
    return 'INR';
  }
  const c = (country || '').trim().toLowerCase();
  if (c.includes('uk') || c.includes('united kingdom') || c.includes('england')) return 'GBP';
  if (c.includes('usa') || c.includes('united states') || c.includes('america')) return 'USD';
  if (c.includes('canada')) return 'CAD';
  if (c.includes('australia')) return 'AUD';
  if (
    c.includes('italy') ||
    c.includes('germany') ||
    c.includes('france') ||
    c.includes('ireland') ||
    c.includes('spain') ||
    c.includes('netherlands') ||
    k.includes('isee') ||
    k.includes('stipend')
  ) {
    return 'EUR';
  }
  return 'INR';
}

export function splitCurrencyAmount(
  raw: unknown,
  fallbackCurrency: CurrencyCode = 'INR',
  maxLen: number = FIELD_LIMITS.amount
): { currencyCode: CurrencyCode; numericValue: string } {
  const text = String(raw ?? '').trim();
  if (!text) return { currencyCode: fallbackCurrency, numericValue: '' };
  let detected: CurrencyCode = fallbackCurrency;
  const ordered: CurrencyOption[] = [
    ...CURRENCIES.filter((c) => c.symbol.length > 1),
    ...CURRENCIES.filter((c) => c.symbol.length === 1),
  ];
  for (const opt of ordered) {
    const upper = text.toUpperCase();
    if (
      upper.startsWith(opt.symbol.toUpperCase()) ||
      upper.startsWith(opt.code) ||
      text.includes(opt.symbol)
    ) {
      detected = opt.code;
      break;
    }
  }
  const numericValue = sanitizeDecimal(text, maxLen);
  return { currencyCode: detected, numericValue };
}

export function formatCurrencyAmount(currencyCode: CurrencyCode, numericValue: string): string {
  const cleanNum = sanitizeDecimal(numericValue, FIELD_LIMITS.amount);
  if (!cleanNum) return '';
  const opt = getCurrencyOption(currencyCode);
  return `${opt.symbol} ${cleanNum}`;
}

export function formatDisplayAmount(
  raw: unknown,
  country?: string | null,
  fieldKey?: string | null,
  emptyFallback = '-'
): string {
  const text = String(raw ?? '').trim();
  if (!text || text === '-' || /^not specified$/i.test(text)) return emptyFallback;
  const upper = text.toUpperCase();
  const hasCurrency = CURRENCIES.some(
    (c) => text.includes(c.symbol) || new RegExp(`\\b${c.code}\\b`, 'i').test(upper)
  );
  if (hasCurrency) return text;
  if (/\d/.test(text)) {
    const code = inferDefaultCurrency(country, fieldKey);
    const opt = getCurrencyOption(code);
    return `${opt.symbol} ${text}`;
  }
  return text;
}

export function isValidNumericAmount(value?: string | null): boolean {
  const trimmed = (value || '').trim();
  if (!trimmed) return false;
  return /^(?:(?:₹|€|£|\$|C\$|A\$|INR|EUR|GBP|USD|CAD|AUD)\s*)?\d+(\.\d{1,2})?$/i.test(trimmed);
}

export function isValidYear(value?: string | null): boolean {
  const trimmed = (value || '').trim();
  if (!trimmed || !/^\d{4}$/.test(trimmed)) return false;
  const n = Number(trimmed);
  return n >= 1950 && n <= 2035;
}
