export const FIELD_LIMITS = {
  NAME: 80,
  NATIONALITY: 50,
  COUNTRY: 50,
  PHONE: 16,
  PHONE_MIN_DIGITS: 10,
  PHONE_MAX_DIGITS: 15,
  EMAIL: 120,
  PASSWORD: 128,
  COURSE: 100,
  UNIVERSITY: 120,
  QUALIFICATION: 100,
  SERVICE_PACKAGE: 100,
  YEAR: 4,
  SCORE: 6,
  BAND: 5,
  CURRENCY_AMOUNT: 20,
  DATE_SHORT: 25,
  TIME_SHORT: 15,
  INTAKE: 30,
  REF_CODE: 40,
  URL: 250,
  ADDRESS: 250,
  SEARCH: 80,
  NOTE_SHORT: 300,
  TEXTAREA: 500,
} as const;

/**
 * Allows only alphabet characters, spaces, dots, hyphens, and apostrophes (for names, nationalities, countries).
 */
export function sanitizeAlphaInput(value: string, maxLen: number = FIELD_LIMITS.NAME): string {
  return value
    .replace(/[^a-zA-Z\s.'-]/g, '')
    .replace(/\s{2,}/g, ' ')
    .slice(0, maxLen);
}

/**
 * Allows optional leading '+', digits, spaces, and hyphens; caps total digits at 15.
 */
export function sanitizePhoneInput(value: string, maxLen: number = FIELD_LIMITS.PHONE): string {
  let cleaned = value.replace(/[^0-9+\s-]/g, '');
  // Keep '+' only at index 0
  cleaned = cleaned.replace(/(?!^)\+/g, '');

  // Cap total digits to 15 (E.164 max)
  let digitCount = 0;
  let result = '';
  for (const ch of cleaned) {
    if (ch >= '0' && ch <= '9') {
      if (digitCount >= FIELD_LIMITS.PHONE_MAX_DIGITS) continue;
      digitCount++;
    }
    result += ch;
  }
  return result.slice(0, maxLen);
}

/**
 * Allows digits and at most one decimal point (e.g., CGPA, IELTS band, percentage).
 */
export function sanitizeDecimalInput(value: string, maxLen: number = FIELD_LIMITS.SCORE): string {
  let result = '';
  let hasDot = false;
  for (const ch of value) {
    if (ch >= '0' && ch <= '9') {
      result += ch;
    } else if (ch === '.' && !hasDot) {
      hasDot = true;
      result += result.length === 0 ? '0.' : '.';
    }
  }
  return result.slice(0, maxLen);
}

/**
 * Allows digits only (e.g., passing year).
 */
export function sanitizeIntegerInput(value: string, maxLen: number = FIELD_LIMITS.YEAR): string {
  return value.replace(/[^0-9]/g, '').slice(0, maxLen);
}

/**
 * Allows currency symbols (€, ₹, $, £), digits, commas, dots, spaces, and '/ yr' suffix chars, capped in length.
 */
export function sanitizeCurrencyAmountInput(value: string, maxLen: number = FIELD_LIMITS.CURRENCY_AMOUNT): string {
  return value.replace(/[^0-9₹€$£.,\s/a-zA-Z-]/g, '').slice(0, maxLen);
}

/**
 * Allows alphanumeric reference codes and '-', '/', '_', '.'.
 */
export function sanitizeReferenceCodeInput(value: string, maxLen: number = FIELD_LIMITS.REF_CODE): string {
  return value.replace(/[^a-zA-Z0-9\-/_.\s]/g, '').slice(0, maxLen);
}

/**
 * Strips control characters and enforces maxLength for general text inputs & textareas.
 */
export function sanitizeTextInput(value: string, maxLen: number): string {
  return value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').slice(0, maxLen);
}

export function extractPhoneDigits(value: string): string {
  return String(value || '').replace(/\D/g, '');
}

export function validateNameField(name: string, label = 'Full name'): string | null {
  const trimmed = name.trim();
  if (!trimmed) return `${label} is required.`;
  if (trimmed.length < 2) return `${label} must be at least 2 characters.`;
  if (trimmed.length > FIELD_LIMITS.NAME) return `${label} must be ${FIELD_LIMITS.NAME} characters or fewer.`;
  if (!/^[a-zA-Z][a-zA-Z\s.'-]*$/.test(trimmed)) {
    return `${label} must contain only alphabet letters and spaces.`;
  }
  return null;
}

export function validatePhoneNumber(phone: string): string | null {
  const trimmed = phone.trim();
  if (!trimmed) return 'Mobile number is required.';
  if (/[^0-9+\s-]/.test(trimmed)) {
    return 'Mobile number can only contain digits, spaces, hyphens, or a leading +.';
  }
  const digits = extractPhoneDigits(trimmed);
  if (digits.length < FIELD_LIMITS.PHONE_MIN_DIGITS || digits.length > FIELD_LIMITS.PHONE_MAX_DIGITS) {
    return `Mobile number must contain ${FIELD_LIMITS.PHONE_MIN_DIGITS} to ${FIELD_LIMITS.PHONE_MAX_DIGITS} digits.`;
  }
  return null;
}

export function validateEmailAddress(email: string, required = false): string | null {
  const trimmed = email.trim();
  if (!trimmed) return required ? 'Email address is required.' : null;
  if (trimmed.length > FIELD_LIMITS.EMAIL) return `Email must be ${FIELD_LIMITS.EMAIL} characters or fewer.`;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validateNumericRange(
  value: string,
  label: string,
  min: number,
  max: number
): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return `${label} must be a valid number (up to 2 decimal places).`;
  }
  const num = Number(trimmed);
  if (Number.isNaN(num) || num < min || num > max) {
    return `${label} must be between ${min} and ${max}.`;
  }
  return null;
}

export function getTestScoreMax(testType?: string): number {
  switch (testType) {
    case 'IELTS':
      return 9;
    case 'PTE':
      return 90;
    case 'TOEFL':
      return 120;
    case 'Duolingo':
      return 160;
    default:
      return 160;
  }
}
