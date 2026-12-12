import React, { useEffect, useState } from 'react';
import {
  CURRENCIES,
  CurrencyCode,
  FIELD_LIMITS,
  formatCurrencyAmount,
  sanitizeDecimal,
  splitCurrencyAmount,
} from '../../utils/docsHelpers';

interface CurrencyAmountInputProps {
  value: string;
  onChange: (formattedValue: string) => void;
  defaultCurrency?: CurrencyCode;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  maxLength?: number;
  className?: string;
  selectClassName?: string;
  inputClassName?: string;
}

export const CurrencyAmountInput: React.FC<CurrencyAmountInputProps> = ({
  value,
  onChange,
  defaultCurrency = 'INR',
  placeholder = 'e.g. 50000',
  required = false,
  disabled = false,
  maxLength = FIELD_LIMITS.amount,
  className = '',
  selectClassName = '',
  inputClassName = '',
}) => {
  const parsed = splitCurrencyAmount(value, defaultCurrency, maxLength);
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>(parsed.currencyCode);

  useEffect(() => {
    const next = splitCurrencyAmount(value, defaultCurrency, maxLength);
    if (String(value || '').trim()) {
      setSelectedCurrency(next.currencyCode);
    } else {
      setSelectedCurrency(defaultCurrency);
    }
  }, [value, defaultCurrency, maxLength]);

  const handleCurrencyChange = (nextCode: CurrencyCode) => {
    setSelectedCurrency(nextCode);
    if (parsed.numericValue) {
      onChange(formatCurrencyAmount(nextCode, parsed.numericValue));
    }
  };

  const handleNumberChange = (raw: string) => {
    const cleanNum = sanitizeDecimal(raw, maxLength);
    if (!cleanNum) {
      onChange('');
      return;
    }
    onChange(formatCurrencyAmount(selectedCurrency, cleanNum));
  };

  return (
    <div
      className={`flex items-stretch rounded-[6px] border border-slate-200 focus-within:border-[#087cf5] overflow-hidden bg-white ${className}`}
    >
      <select
        disabled={disabled}
        aria-label="Currency"
        value={selectedCurrency}
        onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
        className={`bg-slate-50 border-r border-slate-200 px-2 py-1.5 text-[11px] font-semibold text-[#101d37] outline-none shrink-0 cursor-pointer disabled:opacity-60 ${selectClassName}`}
      >
        {CURRENCIES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.label}
          </option>
        ))}
      </select>
      <input
        disabled={disabled}
        type="text"
        inputMode="decimal"
        required={required}
        maxLength={maxLength}
        value={parsed.numericValue}
        onChange={(e) => handleNumberChange(e.target.value)}
        placeholder={placeholder}
        className={`flex-1 min-w-0 px-2.5 py-1.5 text-xs text-[#101d37] outline-none bg-transparent disabled:opacity-60 ${inputClassName}`}
      />
    </div>
  );
};
