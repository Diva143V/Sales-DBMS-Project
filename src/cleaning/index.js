/**
 * Pure data-cleaning, normalization, and classification rules for Resort Sales DBMS.
 * No database or I/O dependencies so every rule is fast and unit-testable.
 */

const LEGAL_SUFFIXES = new Set([
  'pvt', 'private', 'ltd', 'limited', 'inc', 'incorporated',
  'llc', 'llp', 'corp', 'corporation', 'co', 'company', 'pl'
]);

const CANONICAL_CITIES = new Map([
  ['bangalore', 'Bangalore'],
  ['bengaluru', 'Bangalore'],
  ['blr', 'Bangalore'],
  ['mumbai', 'Mumbai'],
  ['bombay', 'Mumbai'],
  ['delhi', 'New Delhi'],
  ['new delhi', 'New Delhi'],
  ['ncr', 'New Delhi'],
  ['hyderabad', 'Hyderabad'],
  ['chennai', 'Chennai'],
  ['madras', 'Chennai'],
  ['pune', 'Pune'],
  ['kolkata', 'Kolkata'],
  ['calcutta', 'Kolkata'],
  ['gurugram', 'Gurugram'],
  ['gurgaon', 'Gurugram'],
  ['noida', 'Noida'],
  ['kochi', 'Kochi'],
  ['cochin', 'Kochi'],
  ['jaipur', 'Jaipur'],
  ['ahmedabad', 'Ahmedabad'],
  ['chandigarh', 'Chandigarh'],
  ['mysore', 'Mysore'],
  ['mysuru', 'Mysore'],
  ['coimbatore', 'Coimbatore'],
  ['trivandrum', 'Trivandrum'],
  ['thiruvananthapuram', 'Trivandrum'],
  ['indore', 'Indore'],
  ['surat', 'Surat'],
  ['nagpur', 'Nagpur'],
  ['lucknow', 'Lucknow'],
  ['bhubaneswar', 'Bhubaneswar'],
  ['visakhapatnam', 'Visakhapatnam'],
  ['vizag', 'Visakhapatnam'],
  ['mangalore', 'Mangalore'],
  ['mangaluru', 'Mangalore'],
  ['udaipur', 'Udaipur'],
  ['goa', 'Goa'],
  ['panaji', 'Goa']
]);

const STATE_NAMES = new Set([
  'haryana', 'karnataka', 'maharashtra', 'tamil nadu', 'tamilnadu',
  'telangana', 'kerala', 'uttar pradesh', 'west bengal', 'rajasthan',
  'gujarat', 'punjab', 'andhra pradesh', 'madhya pradesh', 'bihar',
  'odisha', 'assam', 'jharkhand', 'chhattisgarh', 'uttarakhand',
  'himachal pradesh', 'jammu and kashmir'
]);

export const DEFAULT_WARNING_PREFIXES = [
  'caution',
  'do not',
  "don't",
  'do-not-call',
  'wrong number',
  'wrong no',
  'rude',
  'dnd',
  'blocked',
  'invalid number',
  'warning'
];

export const KNOWN_ACCOUNT_MANAGERS = ['Monica', 'Kavita', 'Kaushik'];

/**
 * Collapses whitespace and trims a string. Returns '' for null/undefined.
 */
export function cleanText(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\s+/g, ' ').trim();
}

/**
 * Normalizes a company name for matching: lowercase, strip punctuation and legal suffixes.
 */
export function normalizeCompanyName(name) {
  const cleaned = cleanText(name)
    .toLowerCase()
    .replace(/[.,'"()\[\]{}\-_/&]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  const tokens = cleaned.split(' ').filter((t) => t && !LEGAL_SUFFIXES.has(t));
  return tokens.join(' ').trim() || cleaned;
}

/**
 * Normalizes a person's name for duplicate detection.
 */
export function normalizePersonName(name) {
  return cleanText(name).toLowerCase();
}

/**
 * Splits a raw phone cell on '/' and validates each number (6-15 digits).
 * Fewer than 10 digits produces a warning rather than rejecting.
 */
export function splitPhones(raw) {
  const text = cleanText(raw);
  if (!text) return { phones: [], errors: [] };

  const parts = text.split('/');
  const phones = [];
  const errors = [];
  const seenDigits = new Set();

  for (const part of parts) {
    const rawPart = cleanText(part);
    if (!rawPart) continue;

    const digits = rawPart.replace(/\D/g, '');
    if (digits.length < 6 || digits.length > 15) {
      errors.push({
        raw: rawPart,
        digits,
        message: 'Phone number must have 6 to 15 digits'
      });
      continue;
    }

    if (seenDigits.has(digits)) continue;
    seenDigits.add(digits);

    const warning = digits.length < 10
      ? 'Fewer than 10 digits (landline without area code?)'
      : null;

    phones.push({
      phone_number: rawPart.replace(/[\s-]+/g, ''),
      phone_digits: digits,
      is_primary: phones.length === 0 ? 1 : 0,
      warning
    });
  }

  return { phones, errors };
}

/**
 * Normalizes city casing/spelling against a canonical list and flags states/unknowns for review.
 */
export function normalizeCity(raw) {
  const text = cleanText(raw);
  if (!text) {
    return { city: null, needsReview: false, reason: null };
  }

  const lower = text.toLowerCase();
  if (STATE_NAMES.has(lower)) {
    return { city: text, needsReview: true, reason: 'state_in_city_column' };
  }

  if (CANONICAL_CITIES.has(lower)) {
    return { city: CANONICAL_CITIES.get(lower), needsReview: false, reason: null };
  }

  const titleCased = lower.replace(/\b\w/g, (ch) => ch.toUpperCase());
  return { city: titleCased, needsReview: true, reason: 'unknown_city' };
}

/**
 * Lowercases and trims email; flags invalid addresses without dropping them.
 */
export function normalizeEmail(raw) {
  const text = cleanText(raw).toLowerCase();
  if (!text) return { email: null, invalid: false };
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
  return { email: text, invalid: !valid };
}

/**
 * Attempts to parse common spreadsheet date strings or Date instances into YYYY-MM-DD.
 */
export function tryParseDate(raw) {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return raw.toISOString().slice(0, 10);
  }
  const text = cleanText(raw);
  if (!text) return null;

  // ISO YYYY-MM-DD
  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) {
    const [, y, m, d] = iso;
    const dt = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    if (dt.getUTCFullYear() === Number(y) && dt.getUTCMonth() === Number(m) - 1 && dt.getUTCDate() === Number(d)) {
      return dt.toISOString().slice(0, 10);
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = text.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    const [, d, m, y] = dmy;
    const dt = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    if (dt.getUTCFullYear() === Number(y) && dt.getUTCMonth() === Number(m) - 1 && dt.getUTCDate() === Number(d)) {
      return dt.toISOString().slice(0, 10);
    }
  }

  // Named month e.g. "15 Jan 2026" or "Jan 15, 2026"
  if (/[a-zA-Z]{3,}/.test(text) && /\d{4}/.test(text)) {
    const parsed = new Date(text);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  }

  return null;
}

/**
 * Classifies Column2..Column4 cell content per proposal rules.
 */
export function classifyExtraColumn(raw, warningPrefixes = DEFAULT_WARNING_PREFIXES) {
  if (raw instanceof Date) {
    const isoDate = tryParseDate(raw);
    if (isoDate) {
      return { kind: 'followup_date', next_followup_at: isoDate, originalText: isoDate };
    }
  }

  const text = cleanText(raw);
  if (!text) return null;

  const isoDate = tryParseDate(text);
  if (isoDate) {
    return { kind: 'followup_date', next_followup_at: isoDate, originalText: text };
  }

  const lower = text.toLowerCase();
  const isWarning = warningPrefixes.some((prefix) => lower.startsWith(prefix));
  if (isWarning) {
    return {
      kind: 'caution',
      note_type: 'caution',
      is_pinned: 1,
      body: text,
      originalText: text
    };
  }

  if (/[a-zA-Z]/.test(text)) {
    return {
      kind: 'remark',
      note_type: 'remark',
      is_pinned: 0,
      body: text,
      originalText: text
    };
  }

  return {
    kind: 'legacy_import',
    note_type: 'legacy_import',
    is_pinned: 0,
    body: text,
    originalText: text
  };
}

/**
 * Levenshtein edit distance for detecting near-duplicate company names.
 */
export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

/**
 * Returns true when two normalized company names are distinct but close enough to flag for review.
 */
export function isNearDuplicateCompany(normA, normB) {
  if (!normA || !normB || normA === normB) return false;
  const maxLen = Math.max(normA.length, normB.length);
  if (maxLen < 4) return false;
  const dist = levenshtein(normA, normB);
  return dist <= (maxLen >= 8 ? 2 : 1);
}
