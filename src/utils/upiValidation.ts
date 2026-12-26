export interface UpiAppFormatRule {
  label: string;
  placeholder: string;
  hint: string;
  maxLength: number;
  inputMode: 'numeric' | 'text';
  pattern: RegExp;
  errorMessage: string;
  sanitize: (raw: string) => string;
}

const digitsOnly = (maxLen: number) => (raw: string) => raw.replace(/\D/g, '').slice(0, maxLen);

const phonePeSanitize = (raw: string) => {
  const cleaned = raw.toUpperCase().replace(/[^T0-9]/g, '');
  if (cleaned.startsWith('T')) {
    return `T${cleaned.slice(1).replace(/\D/g, '').slice(0, 22)}`;
  }
  return cleaned.replace(/\D/g, '').slice(0, 12);
};

const alphanumericUpper = (maxLen: number) => (raw: string) =>
  raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, maxLen);

export const UPI_APP_RULES: Record<string, UpiAppFormatRule> = {
  'Google Pay': {
    label: 'Google Pay',
    placeholder: 'e.g. 435912345678',
    hint: '12-digit numeric UPI Transaction ID / UTR shown in Google Pay receipt.',
    maxLength: 12,
    inputMode: 'numeric',
    pattern: /^\d{12}$/,
    errorMessage: 'Google Pay reference must be an exact 12-digit numeric UPI Transaction ID (e.g. 435912345678).',
    sanitize: digitsOnly(12),
  },
  PhonePe: {
    label: 'PhonePe',
    placeholder: 'e.g. T2412261234567890123456 or 435912345678',
    hint: 'PhonePe Transaction ID ("T" + 22 digits) or 12-digit numeric UTR.',
    maxLength: 23,
    inputMode: 'text',
    pattern: /^(T\d{22}|\d{12})$/,
    errorMessage: 'PhonePe reference must start with "T" followed by 22 digits, or be a 12-digit numeric UTR.',
    sanitize: phonePeSanitize,
  },
  Paytm: {
    label: 'Paytm',
    placeholder: 'e.g. 435912345678',
    hint: '12-digit numeric UPI Ref No. / UTR shown in Paytm payment details.',
    maxLength: 12,
    inputMode: 'numeric',
    pattern: /^\d{12}$/,
    errorMessage: 'Paytm UPI Ref No. must be exactly 12 digits (e.g. 435912345678).',
    sanitize: digitsOnly(12),
  },
  'BHIM UPI': {
    label: 'BHIM UPI',
    placeholder: 'e.g. 435912345678',
    hint: '12-digit numeric UPI Ref No. shown in BHIM transaction history.',
    maxLength: 12,
    inputMode: 'numeric',
    pattern: /^\d{12}$/,
    errorMessage: 'BHIM UPI reference must be exactly 12 digits (e.g. 435912345678).',
    sanitize: digitsOnly(12),
  },
  'Amazon Pay': {
    label: 'Amazon Pay',
    placeholder: 'e.g. 435912345678',
    hint: '12-digit numeric UPI Ref No. / Bank Reference from Amazon Pay.',
    maxLength: 12,
    inputMode: 'numeric',
    pattern: /^\d{12}$/,
    errorMessage: 'Amazon Pay UPI reference must be exactly 12 digits (e.g. 435912345678).',
    sanitize: digitsOnly(12),
  },
  CRED: {
    label: 'CRED',
    placeholder: 'e.g. 435912345678',
    hint: '12-digit numeric UPI Ref No. / UTR shown in CRED payment receipt.',
    maxLength: 12,
    inputMode: 'numeric',
    pattern: /^\d{12}$/,
    errorMessage: 'CRED UPI reference must be exactly 12 digits (e.g. 435912345678).',
    sanitize: digitsOnly(12),
  },
  Other: {
    label: 'Other UPI App',
    placeholder: 'e.g. 435912345678',
    hint: '12-digit numeric UTR or 12–26 character alphanumeric UPI reference ID.',
    maxLength: 26,
    inputMode: 'text',
    pattern: /^[A-Z0-9]{12,26}$/,
    errorMessage: 'UPI reference must be 12–26 alphanumeric characters (no spaces or symbols).',
    sanitize: alphanumericUpper(26),
  },
};

export function getUpiAppRule(app: string): UpiAppFormatRule {
  return UPI_APP_RULES[app] || UPI_APP_RULES.Other;
}

export function validateUpiReference(app: string, reference: string): { valid: boolean; message?: string } {
  if (!app) {
    return { valid: false, message: 'Please select the UPI app used for payment first.' };
  }
  const rule = getUpiAppRule(app);
  const cleaned = reference.trim().toUpperCase();
  if (!cleaned) {
    return { valid: false, message: `Please enter the ${rule.label} transaction / UTR reference number.` };
  }
  if (!rule.pattern.test(cleaned)) {
    return { valid: false, message: rule.errorMessage };
  }
  return { valid: true };
}
