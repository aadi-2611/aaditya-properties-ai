export const AGENCY_NAME = 'Aaditya Properties';
export const PRINCIPAL_BROKER = 'Aaditya';
export const BROKER_PHONE_DISPLAY = '+91 7217753925';
export const BROKER_PHONE_RAW = '917217753925';
export const AUTHORIZED_ADMIN_EMAIL = 'jhaa70250@gmail.com';

export const COOLDOWN_MS = 30_000;

/**
 * Strictly sanitize user-supplied plain text to neutralize XSS payloads.
 * Strips HTML tags and raw '<' / '>' angle brackets, control chars, and trims length.
 */
export function sanitizeText(input: string, maxLength = 200): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Normalize and validate a 10-digit Indian mobile number (must start with 6-9).
 */
export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidIndianPhone(raw: string): boolean {
  const normalized = normalizeIndianPhone(raw);
  return /^[6-9]\d{9}$/.test(normalized);
}

/**
 * Validate positive finite numeric values (price, area).
 */
export function parsePositiveNumber(value: string | number, max = 5_000_000_000): number | null {
  const num = typeof value === 'number' ? value : Number(String(value).replace(/,/g, '').trim());
  if (!Number.isFinite(num) || num <= 0 || num > max) {
    return null;
  }
  return Math.round(num);
}

/**
 * Strictly validate an external image URL:
 * - Must be HTTPS only (blocks javascript:, data:, http:, vbscript:, file:)
 * - Blocks loopback, private, and link-local addresses
 */
export function validateHttpsImageUrl(raw: string): { valid: boolean; url: string; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, url: '' };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { valid: false, url: '', error: 'Image URL must start with https://' };
    }

    const host = parsed.hostname.toLowerCase();
    const blockedHostPatterns = [
      /^localhost$/,
      /^127\./,
      /^0\.0\.0\.0$/,
      /^10\./,
      /^192\.168\./,
      /^169\.254\./,
      /^172\.(1[6-9]|2\d|3[0-1])\./,
      /^\[?::1\]?$/,
    ];

    if (blockedHostPatterns.some((pattern) => pattern.test(host))) {
      return { valid: false, url: '', error: 'Please provide a public https:// image URL.' };
    }

    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, url: '', error: 'Enter a valid https:// image URL.' };
  }
}

/**
 * Verify email strictly matches the authorized Principal Broker Admin email.
 */
export function isAuthorizedAdminEmail(email: string): boolean {
  return email.trim().toLowerCase() === AUTHORIZED_ADMIN_EMAIL.toLowerCase();
}

/**
 * Client-side 30-second rate-limit tracker per form key (in-memory + sessionStorage).
 */
const memoryCooldowns: Record<string, number> = {};

export function getCooldownRemainingSeconds(actionKey: 'post_property' | 'site_visit'): number {
  const storageKey = `aaditya_cooldown_${actionKey}`;
  let lastSubmitted = memoryCooldowns[actionKey] || 0;

  try {
    const stored = sessionStorage.getItem(storageKey);
    if (stored) {
      const parsed = Number(stored);
      if (Number.isFinite(parsed) && parsed > lastSubmitted) {
        lastSubmitted = parsed;
      }
    }
  } catch {
    // Ignore storage access errors in restricted iframes
  }

  if (!lastSubmitted) return 0;
  const elapsed = Date.now() - lastSubmitted;
  if (elapsed >= COOLDOWN_MS) return 0;
  return Math.ceil((COOLDOWN_MS - elapsed) / 1000);
}

export function recordSubmissionCooldown(actionKey: 'post_property' | 'site_visit'): void {
  const now = Date.now();
  memoryCooldowns[actionKey] = now;
  try {
    sessionStorage.setItem(`aaditya_cooldown_${actionKey}`, String(now));
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Build a safe WhatsApp link targeting Aaditya (+91 7217753925) or a lead's 10-digit phone.
 */
export function buildWhatsAppUrl(phoneWithCountryCode: string, message: string): string {
  const cleanDigits = phoneWithCountryCode.replace(/\D/g, '');
  const fullNumber = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}

/**
 * Format INR currency in authentic Indian Real Estate notation (Cr / Lakhs / monthly).
 */
export function formatIndianPrice(amount: number, listingType: 'sale' | 'rent'): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'Price on Request';

  if (listingType === 'rent') {
    if (amount >= 100_000) {
      const lakhs = amount / 100_000;
      const formatted = Number.isInteger(lakhs) ? lakhs.toString() : lakhs.toFixed(2).replace(/\.?0+$/, '');
      return `₹${formatted} Lakh/mo`;
    }
    return `₹${amount.toLocaleString('en-IN')}/mo`;
  }

  if (amount >= 10_000_000) {
    const cr = amount / 10_000_000;
    const formatted = cr.toFixed(2).replace(/\.?0+$/, '');
    return `₹${formatted} Cr`;
  }

  if (amount >= 100_000) {
    const lakhs = amount / 100_000;
    const formatted = Number.isInteger(lakhs) ? lakhs.toString() : lakhs.toFixed(1).replace(/\.0$/, '');
    return `₹${formatted} Lakhs`;
  }

  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatExactINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
