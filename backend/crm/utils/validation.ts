export const BACKEND_FIELD_LIMITS = {
  NAME: 80,
  NATIONALITY: 50,
  COUNTRY: 50,
  PHONE: 18,
  PHONE_MIN_DIGITS: 10,
  PHONE_MAX_DIGITS: 15,
  EMAIL: 120,
  COURSE: 100,
  UNIVERSITY: 120,
  QUALIFICATION: 100,
  SERVICE_PACKAGE: 100,
  YEAR: 4,
  SCORE: 10,
  BAND: 5,
  CURRENCY_AMOUNT: 25,
  DATE_SHORT: 30,
  TIME_SHORT: 20,
  INTAKE: 30,
  REF_CODE: 40,
  URL: 250,
  ADDRESS: 250,
  NOTE_SHORT: 300,
  TEXTAREA: 500,
} as const;

export function cleanText(value: unknown, maxLen: number): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function validateStudentPayload(body: Record<string, any>, isCreate: boolean): string | null {
  const name = cleanText(body.name, 200);
  if (isCreate || body.name !== undefined) {
    if (!name || name.length < 2) return 'Candidate full name must be at least 2 characters.';
    if (name.length > BACKEND_FIELD_LIMITS.NAME) {
      return `Candidate full name must be ${BACKEND_FIELD_LIMITS.NAME} characters or fewer.`;
    }
    if (!/^[a-zA-Z][a-zA-Z\s.'-]*$/.test(name)) {
      return 'Candidate full name must contain only alphabet letters and spaces.';
    }
  }

  const rawPhone = cleanText(body.mobile ?? body.phone, 50);
  if (isCreate || body.mobile !== undefined || body.phone !== undefined) {
    if (!rawPhone) return 'Mobile number is required.';
    if (/[^0-9+\s-]/.test(rawPhone)) {
      return 'Mobile number can only contain digits, spaces, hyphens, or a leading +.';
    }
    const digits = rawPhone.replace(/\D/g, '');
    if (digits.length < BACKEND_FIELD_LIMITS.PHONE_MIN_DIGITS || digits.length > BACKEND_FIELD_LIMITS.PHONE_MAX_DIGITS) {
      return `Mobile number must contain ${BACKEND_FIELD_LIMITS.PHONE_MIN_DIGITS} to ${BACKEND_FIELD_LIMITS.PHONE_MAX_DIGITS} digits.`;
    }
  }

  const email = cleanText(body.email, 200).toLowerCase();
  if (email) {
    if (email.length > BACKEND_FIELD_LIMITS.EMAIL) {
      return `Email address must be ${BACKEND_FIELD_LIMITS.EMAIL} characters or fewer.`;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return 'Please enter a valid email address.';
    }
  }

  if (body.nationality !== undefined && cleanText(body.nationality, 100)) {
    const nat = cleanText(body.nationality, 100);
    if (nat.length > BACKEND_FIELD_LIMITS.NATIONALITY || !/^[a-zA-Z\s.'-]+$/.test(nat)) {
      return 'Nationality must contain only alphabet letters (max 50 characters).';
    }
  }

  if (body.graduationYear !== undefined && cleanText(body.graduationYear, 20)) {
    const yr = cleanText(body.graduationYear, 20);
    if (!/^\d{4}$/.test(yr) || Number(yr) < 1970 || Number(yr) > 2035) {
      return 'Passing year must be a valid 4-digit year (1970–2035).';
    }
  }

  const testMax =
    body.testType === 'IELTS'
      ? 9
      : body.testType === 'PTE'
      ? 90
      : body.testType === 'TOEFL'
      ? 120
      : 160;

  for (const bandField of ['overallBand', 'listening', 'reading', 'writing', 'speaking'] as const) {
    const val = cleanText(body[bandField], 20);
    if (val) {
      if (!/^\d+(\.\d{1,2})?$/.test(val) || Number(val) < 0 || Number(val) > testMax) {
        return `${bandField} must be a valid number between 0 and ${testMax}.`;
      }
    }
  }

  const scoreVal = cleanText(body.graduationScore, 30).replace(/%$/, '').trim();
  if (scoreVal && /^\d+(\.\d+)?$/.test(scoreVal)) {
    const num = Number(scoreVal);
    if (num < 0 || num > 100) {
      return 'Graduation score must be between 0 and 100.';
    }
  }

  return null;
}

export function sanitizeStudentPayload(body: Record<string, any>): Record<string, any> {
  const sanitized = { ...body };
  if (sanitized.name !== undefined) sanitized.name = cleanText(sanitized.name, BACKEND_FIELD_LIMITS.NAME);
  if (sanitized.mobile !== undefined) sanitized.mobile = cleanText(sanitized.mobile, BACKEND_FIELD_LIMITS.PHONE);
  if (sanitized.phone !== undefined) sanitized.phone = cleanText(sanitized.phone, BACKEND_FIELD_LIMITS.PHONE);
  if (sanitized.email !== undefined) sanitized.email = cleanText(sanitized.email, BACKEND_FIELD_LIMITS.EMAIL).toLowerCase();
  if (sanitized.nationality !== undefined) sanitized.nationality = cleanText(sanitized.nationality, BACKEND_FIELD_LIMITS.NATIONALITY);
  if (sanitized.countryInterest !== undefined) sanitized.countryInterest = cleanText(sanitized.countryInterest, BACKEND_FIELD_LIMITS.COUNTRY);
  if (sanitized.courseInterest !== undefined) sanitized.courseInterest = cleanText(sanitized.courseInterest, BACKEND_FIELD_LIMITS.COURSE);
  if (sanitized.preferredCourse !== undefined) sanitized.preferredCourse = cleanText(sanitized.preferredCourse, BACKEND_FIELD_LIMITS.COURSE);
  if (sanitized.targetUniversity !== undefined) sanitized.targetUniversity = cleanText(sanitized.targetUniversity, BACKEND_FIELD_LIMITS.UNIVERSITY);
  if (sanitized.highestQualification !== undefined) sanitized.highestQualification = cleanText(sanitized.highestQualification, BACKEND_FIELD_LIMITS.QUALIFICATION);
  if (sanitized.graduationDegree !== undefined) sanitized.graduationDegree = cleanText(sanitized.graduationDegree, BACKEND_FIELD_LIMITS.QUALIFICATION);
  if (sanitized.graduationUniversity !== undefined) sanitized.graduationUniversity = cleanText(sanitized.graduationUniversity, BACKEND_FIELD_LIMITS.UNIVERSITY);
  if (sanitized.graduationScore !== undefined) sanitized.graduationScore = cleanText(sanitized.graduationScore, BACKEND_FIELD_LIMITS.SCORE);
  if (sanitized.graduationYear !== undefined) sanitized.graduationYear = cleanText(sanitized.graduationYear, BACKEND_FIELD_LIMITS.YEAR);
  if (sanitized.overallBand !== undefined) sanitized.overallBand = cleanText(sanitized.overallBand, BACKEND_FIELD_LIMITS.BAND);
  if (sanitized.listening !== undefined) sanitized.listening = cleanText(sanitized.listening, BACKEND_FIELD_LIMITS.BAND);
  if (sanitized.reading !== undefined) sanitized.reading = cleanText(sanitized.reading, BACKEND_FIELD_LIMITS.BAND);
  if (sanitized.writing !== undefined) sanitized.writing = cleanText(sanitized.writing, BACKEND_FIELD_LIMITS.BAND);
  if (sanitized.speaking !== undefined) sanitized.speaking = cleanText(sanitized.speaking, BACKEND_FIELD_LIMITS.BAND);
  if (sanitized.address !== undefined) sanitized.address = cleanText(sanitized.address, BACKEND_FIELD_LIMITS.ADDRESS);
  if (sanitized.intake !== undefined) sanitized.intake = cleanText(sanitized.intake, BACKEND_FIELD_LIMITS.INTAKE);
  if (sanitized.budget !== undefined) sanitized.budget = cleanText(sanitized.budget, BACKEND_FIELD_LIMITS.CURRENCY_AMOUNT);
  if (sanitized.servicePackage !== undefined) sanitized.servicePackage = cleanText(sanitized.servicePackage, BACKEND_FIELD_LIMITS.SERVICE_PACKAGE);
  if (sanitized.totalFee !== undefined) sanitized.totalFee = cleanText(sanitized.totalFee, BACKEND_FIELD_LIMITS.CURRENCY_AMOUNT);
  if (sanitized.amountPaid !== undefined) sanitized.amountPaid = cleanText(sanitized.amountPaid, BACKEND_FIELD_LIMITS.CURRENCY_AMOUNT);
  if (sanitized.balance !== undefined) sanitized.balance = cleanText(sanitized.balance, BACKEND_FIELD_LIMITS.CURRENCY_AMOUNT);
  if (sanitized.counsellingNotes !== undefined) sanitized.counsellingNotes = cleanText(sanitized.counsellingNotes, BACKEND_FIELD_LIMITS.TEXTAREA);
  if (sanitized.internalNotes !== undefined) sanitized.internalNotes = cleanText(sanitized.internalNotes, 2000);
  return sanitized;
}

export function validateEmailFormat(value: string): string | null {
  const email = String(value || '').trim();
  if (!email) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address.';
  return null;
}

export function validateTenDigitPhone(value: string): string | null {
  const digits = String(value || '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length !== 10) return 'Mobile number must contain 10 digits.';
  return null;
}
