import React, { useEffect, useState } from 'react';
import { X, Save, Loader2, Eye, EyeOff } from 'lucide-react';
import { ModalOverlay } from '../common/ModalOverlay';
import {
  FIELD_LIMITS,
  sanitizePhone,
  sanitizeDigits,
  sanitizeDecimal,
  limitText,
  inferDefaultCurrency,
  splitCurrencyAmount,
  formatCurrencyAmount,
  isValidPhone,
  isValidEmail,
  isValidUrl,
  isValidPersonName,
  isValidYear,
  isValidNumericAmount,
} from '../../utils/docsHelpers';
import { CurrencyAmountInput } from '../common/CurrencyAmountInput';

export type ProfileEditFieldType =
  | 'text'
  | 'password'
  | 'email'
  | 'tel'
  | 'date'
  | 'number'
  | 'textarea'
  | 'select'
  | 'url';

export type ProfileDataType =
  | 'phone'
  | 'integer'
  | 'decimal'
  | 'currency'
  | 'email'
  | 'url'
  | 'name'
  | 'text';

export interface ProfileEditField {
  key: string;
  label: string;
  type?: ProfileEditFieldType;
  dataType?: ProfileDataType;
  maxLength?: number;
  required?: boolean;
  min?: number;
  max?: number;
  options?: string[];
  placeholder?: string;
  fullWidth?: boolean;
}

function inferFieldMeta(field: ProfileEditField): {
  dataType: ProfileDataType;
  maxLength: number;
  inputMode?: 'numeric' | 'decimal' | 'email' | 'url' | 'tel' | 'text';
} {
  const k = field.key.toLowerCase();
  if (field.dataType) {
    const ml =
      field.maxLength ??
      (field.dataType === 'phone'
        ? FIELD_LIMITS.phone
        : field.dataType === 'integer' || field.dataType === 'decimal'
          ? FIELD_LIMITS.amount
          : field.dataType === 'email'
            ? FIELD_LIMITS.email
            : field.dataType === 'url'
              ? FIELD_LIMITS.url
              : field.dataType === 'name'
                ? FIELD_LIMITS.personName
                : FIELD_LIMITS.shortText);
    const inputMode =
      field.dataType === 'phone' || field.dataType === 'integer'
        ? 'numeric'
        : field.dataType === 'decimal'
          ? 'decimal'
          : field.dataType === 'email'
            ? 'email'
            : field.dataType === 'url'
              ? 'url'
              : 'text';
    return { dataType: field.dataType, maxLength: ml, inputMode };
  }
  if (field.type === 'tel' || k.includes('phone') || k.includes('mobile')) {
    return { dataType: 'phone', maxLength: field.maxLength ?? FIELD_LIMITS.phone, inputMode: 'numeric' };
  }
  if (field.type === 'email' || k === 'email') {
    return { dataType: 'email', maxLength: field.maxLength ?? FIELD_LIMITS.email, inputMode: 'email' };
  }
  if (field.type === 'url' || k.includes('url')) {
    return { dataType: 'url', maxLength: field.maxLength ?? FIELD_LIMITS.url, inputMode: 'url' };
  }
  if (k === 'name' || k === 'studentname' || k === 'student_name') {
    return { dataType: 'name', maxLength: field.maxLength ?? FIELD_LIMITS.personName, inputMode: 'text' };
  }
  if (k.includes('passing_year') || k === 'year' || k.includes('backlogs') || k.includes('cfu_credits')) {
    const ml =
      field.maxLength ??
      (k.includes('year') ? FIELD_LIMITS.year : k.includes('backlogs') ? FIELD_LIMITS.backlogs : FIELD_LIMITS.credits);
    return { dataType: 'integer', maxLength: ml, inputMode: 'numeric' };
  }
  if (k.includes('amount') || k.includes('fee') || k.includes('budget') || k.includes('balance') || k.includes('paid')) {
    return { dataType: 'currency', maxLength: field.maxLength ?? FIELD_LIMITS.amount, inputMode: 'decimal' };
  }
  if (
    field.type === 'number' ||
    k.includes('percentage') ||
    k.includes('cgpa') ||
    k.includes('score') ||
    k.includes('listening') ||
    k.includes('reading') ||
    k.includes('writing') ||
    k.includes('speaking')
  ) {
    return { dataType: 'decimal', maxLength: field.maxLength ?? FIELD_LIMITS.percentage, inputMode: 'decimal' };
  }
  if (field.type === 'textarea') {
    return { dataType: 'text', maxLength: field.maxLength ?? FIELD_LIMITS.notes, inputMode: 'text' };
  }
  if (k.includes('address')) {
    return { dataType: 'text', maxLength: field.maxLength ?? FIELD_LIMITS.address, inputMode: 'text' };
  }
  return { dataType: 'text', maxLength: field.maxLength ?? FIELD_LIMITS.shortText, inputMode: 'text' };
}

interface ProfileEditModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  studentName?: string;
  country?: string;
  disabled?: boolean;
  fields: ProfileEditField[];
  initialValues: Record<string, any>;
  onClose: () => void;
  onSave: (values: Record<string, any>) => Promise<void>;
}

const toInputValue = (value: any): string => {
  if (value === undefined || value === null) return '';
  return String(value);
};

export const ProfileEditModal: React.FC<ProfileEditModalProps> = ({
  isOpen,
  title,
  subtitle,
  studentName,
  country,
  disabled = false,
  fields,
  initialValues,
  onClose,
  onSave,
}) => {
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isOpen) return;
    const next: Record<string, string> = {};
    fields.forEach((field) => {
      const raw = toInputValue(initialValues?.[field.key]);
      const meta = inferFieldMeta(field);
      if (meta.dataType === 'phone') {
        next[field.key] = raw.replace(/\D/g, '').slice(-FIELD_LIMITS.phone);
      } else if (meta.dataType === 'integer') {
        next[field.key] = sanitizeDigits(raw, meta.maxLength);
      } else if (meta.dataType === 'currency') {
        const parsed = splitCurrencyAmount(
          raw,
          inferDefaultCurrency(country || initialValues?.country, field.key),
          meta.maxLength
        );
        next[field.key] = parsed.numericValue ? formatCurrencyAmount(parsed.currencyCode, parsed.numericValue) : '';
      } else if (meta.dataType === 'decimal') {
        next[field.key] = sanitizeDecimal(raw, meta.maxLength);
      } else {
        next[field.key] = limitText(raw, meta.maxLength);
      }
    });
    setValues(next);
    setError(null);
    setSaving(false);
    setVisiblePasswords({});
  }, [isOpen, fields, initialValues, country]);

  if (!isOpen) return null;

  const handleChange = (field: ProfileEditField, raw: string) => {
    const meta = inferFieldMeta(field);
    let nextVal = raw;
    if (meta.dataType === 'phone') nextVal = sanitizePhone(raw);
    else if (meta.dataType === 'integer') nextVal = sanitizeDigits(raw, meta.maxLength);
    else if (meta.dataType === 'currency') nextVal = raw.slice(0, FIELD_LIMITS.amountWithCurrency);
    else if (meta.dataType === 'decimal') nextVal = sanitizeDecimal(raw, meta.maxLength);
    else nextVal = limitText(raw, meta.maxLength);
    setValues((prev) => ({ ...prev, [field.key]: nextVal }));
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled) return;

    for (const field of fields) {
      const meta = inferFieldMeta(field);
      const val = (values[field.key] || '').trim();
      if (field.required && !val) {
        setError(`${field.label} is required.`);
        return;
      }
      if (!val) continue;
      if (meta.dataType === 'phone' && !isValidPhone(val)) {
        setError(`${field.label} must be exactly 10 numeric digits.`);
        return;
      }
      if (meta.dataType === 'email' && !isValidEmail(val)) {
        setError(`${field.label} must be a valid email address.`);
        return;
      }
      if (meta.dataType === 'url' && !isValidUrl(val)) {
        setError(`${field.label} must be a valid URL.`);
        return;
      }
      if (meta.dataType === 'name' && !isValidPersonName(val)) {
        setError(`${field.label} must be 2–${meta.maxLength} letters.`);
        return;
      }
      if (field.key.toLowerCase().includes('passing_year') && !isValidYear(val)) {
        setError(`${field.label} must be a valid 4-digit year (1950–2035).`);
        return;
      }
      if (meta.dataType === 'currency' && !isValidNumericAmount(val)) {
        setError(`${field.label} must be a valid numeric amount.`);
        return;
      }
      if ((meta.dataType === 'integer' || meta.dataType === 'decimal') && !/^\d+(\.\d{1,2})?$/.test(val)) {
        setError(`${field.label} must contain numbers only.`);
        return;
      }
      const numeric =
        meta.dataType === 'currency'
          ? Number(splitCurrencyAmount(val).numericValue)
          : Number(val);
      if (field.min !== undefined && numeric < field.min) {
        setError(`${field.label} must be at least ${field.min}.`);
        return;
      }
      if (field.max !== undefined && numeric > field.max) {
        setError(`${field.label} cannot exceed ${field.max}.`);
        return;
      }
    }

    setSaving(true);
    setError(null);
    try {
      const payload: Record<string, any> = {};
      Object.entries(values).forEach(([key, value]) => {
        const field = fields.find((f) => f.key === key);
        payload[key] = value === '' ? null : field?.type === 'password' ? value : value.trim();
      });
      await onSave(payload);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Could not save changes to the student profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalOverlay className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-[10px] shadow-2xl border border-[#e5edf5] w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
      >
        <div className="px-5 py-3.5 border-b border-[#e5edf5] flex items-center justify-between bg-blue-50/70 shrink-0">
          <div>
            <h2 className="text-[14.5px] font-bold text-[#101d37]">{title}</h2>
            <p className="text-[11px] text-[#52627a]">
              {subtitle || 'Changes are saved directly to the shared PresumeData student profile.'}
              {studentName ? ` · ${studentName}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-[#64748b] hover:bg-slate-200/60"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border-b border-red-200 text-red-700 text-xs px-5 py-2 font-medium">
            {error}
          </div>
        )}

        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {fields.map((field) => {
            const meta = inferFieldMeta(field);
            const currentVal = values[field.key] || '';
            const inputType =
              field.type === 'password'
                ? visiblePasswords[field.key]
                  ? 'text'
                  : 'password'
                : field.type === 'date'
                  ? 'date'
                  : meta.dataType === 'email'
                    ? 'email'
                    : meta.dataType === 'phone'
                      ? 'tel'
                      : meta.dataType === 'url'
                        ? 'url'
                        : 'text';
            return (
              <fieldset
                disabled={disabled}
                style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
                key={field.key}
                className={field.fullWidth || field.type === 'textarea' ? 'sm:col-span-2' : ''}
              >
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor={`profile-edit-${field.key}`} className="font-semibold text-[#101d37]">
                    {field.label}
                    {field.required && <span className="text-red-500 ml-0.5">*</span>}
                  </label>
                  {(field.type === 'textarea' || meta.dataType === 'phone') && (
                    <span className="text-[10px] text-slate-400">
                      {currentVal.length}/{meta.maxLength}
                    </span>
                  )}
                </div>
                {field.type === 'textarea' ? (
                  <textarea
                    id={`profile-edit-${field.key}`}
                    rows={3}
                    value={currentVal}
                    maxLength={meta.maxLength}
                    onChange={(e) => handleChange(field, e.target.value)}
                    placeholder={field.placeholder}
                    className="w-full p-2 border border-slate-200 rounded text-xs outline-none focus:border-[#087cf5]"
                  />
                ) : field.type === 'select' ? (
                  <select
                    id={`profile-edit-${field.key}`}
                    value={currentVal}
                    required={field.required}
                    onChange={(e) => handleChange(field, e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded text-xs outline-none focus:border-[#087cf5] bg-white"
                  >
                    <option value="">— Select —</option>
                    {(field.options || []).map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                ) : meta.dataType === 'currency' ? (
                  <CurrencyAmountInput
                    disabled={disabled}
                    value={currentVal}
                    onChange={(formatted) => handleChange(field, formatted)}
                    defaultCurrency={inferDefaultCurrency(country || initialValues?.country, field.key)}
                    placeholder={field.placeholder || 'e.g. 50000'}
                    required={field.required}
                  />
                ) : (
                  <div className="relative">
                    <input
                      id={`profile-edit-${field.key}`}
                      type={inputType}
                      autoComplete={field.type === 'password' ? 'new-password' : undefined}
                      inputMode={meta.inputMode}
                      maxLength={inputType === 'date' ? undefined : meta.maxLength}
                      required={field.required}
                      value={currentVal}
                      onChange={(e) => handleChange(field, e.target.value)}
                      placeholder={field.placeholder}
                      className={`w-full p-2 border border-slate-200 rounded text-xs outline-none focus:border-[#087cf5] ${field.type === 'password' ? 'pr-9' : ''}`}
                    />
                    {field.type === 'password' && (
                      <button
                        type="button"
                        aria-label={`${visiblePasswords[field.key] ? 'Hide' : 'Show'} ${field.label}`}
                        onClick={() =>
                          setVisiblePasswords((previous) => ({
                            ...previous,
                            [field.key]: !previous[field.key],
                          }))
                        }
                        className="absolute right-2 top-2 text-slate-500"
                      >
                        {visiblePasswords[field.key] ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    )}
                  </div>
                )}
              </fieldset>
            );
          })}
        </div>

        <div className="px-5 py-3 border-t border-[#e5edf5] flex items-center justify-between gap-2 shrink-0 bg-slate-50">
          <span className="text-[10.5px] text-[#64748b]">
            Changes are saved to this student’s profile.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 rounded text-[#52627a] hover:bg-white font-medium text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || disabled}
              className="px-5 py-2 bg-[#087cf5] hover:bg-[#076ed9] text-white rounded font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 text-xs"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
      </form>
    </ModalOverlay>
  );
};
