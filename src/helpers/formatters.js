// helpers/formatters.js
import { BENGALI_DIGITS, MONTHS_BN, CURRENCY_SYMBOL } from '../constants/config.js';
import { englishToBengali, formatNumber } from '../utils/helpers.js';

/**
 * Convert numbers to Bengali digits
 * @param {number|string} x - Number to convert
 * @returns {string}
 */
export function bn(x) {
  if (x === undefined || x === null || isNaN(x)) return '০';
  return String(Math.round(Number(x)) || 0)
    .replace(/[0-9]/g, (d) => BENGALI_DIGITS[+d]);
}

/**
 * Escape HTML special characters to prevent XSS
 * @param {string} value - String to escape
 * @returns {string}
 */
export function escapeHtml(value = '') {
  if (!value) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Format a number as full currency (e.g., ৳৮,৪৫,২০০)
 * @param {number} n - Amount
 * @returns {string}
 */
export function fmtFull(n) {
  if (n === undefined || n === null || isNaN(n)) return '৳০';
  return CURRENCY_SYMBOL + formatNumber(n);
}

/**
 * Format a number in abbreviated form (e.g., ৳১.৫ লক্ষ)
 * @param {number} n - Amount
 * @returns {string}
 */
export function fmt(n) {
  if (n === undefined || n === null || isNaN(n)) return '৳০';

  const absN = Math.abs(Math.round(n));

  if (absN >= 10000000) {
    const crore = absN / 10000000;
    const formatted = String(Math.round(crore * 100) / 100).replace('.', ',');
    return '৳' + englishToBengali(formatted) + ' কোটি';
  }

  if (absN >= 100000) {
    const lakh = absN / 100000;
    const formatted = String(Math.round(lakh * 100) / 100).replace('.', ',');
    return '৳' + englishToBengali(formatted) + ' লক্ষ';
  }

  return fmtFull(n);
}

/**
 * Parse Bengali number string to number
 * @param {string} s - Bengali number string
 * @returns {number}
 */
export function parseBn(s) {
  if (!s) return 0;

  const cleaned = String(s)
    .replace(/[^\d০-৯]/g, '')
    .split('')
    .map((c) => {
      const idx = BENGALI_DIGITS.indexOf(c);
      return idx >= 0 ? idx : c;
    })
    .join('');

  return parseInt(cleaned, 10) || 0;
}

/**
 * Convert any stored date to strict ASCII ISO format
 * @param {string} d - Date string
 * @returns {string}
 */
export function toIsoDate(d) {
  if (!d) return '';

  return String(d)
    .split('')
    .map((c) => {
      const idx = BENGALI_DIGITS.indexOf(c);
      return idx >= 0 ? idx : c;
    })
    .join('');
}

/**
 * Format an ISO date as Bengali date
 * @param {string} iso - ISO date string (YYYY-MM-DD)
 * @returns {string}
 */
export function fmtDate(iso) {
  if (!iso) return '';

  const parts = String(iso).split('-');
  if (parts.length < 3) return iso;

  const y = parts[0];
  const m = parseInt(parts[1], 10) || 1;
  const day = parts[2];

  const monthName = MONTHS_BN[Math.min(Math.max(m - 1, 0), 11)] || parts[1];

  return `${bn(parseInt(day, 10))} ${monthName} ${bn(parseInt(y, 10))}`;
}

/**
 * Format a date as a relative time string
 * @param {string} dateStr - ISO date string
 * @returns {string}
 */
export function formatRelativeTime(dateStr) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'এখনই';
  if (diffMins < 60) return `${bn(diffMins)} মিনিট আগে`;
  if (diffHours < 24) return `${bn(diffHours)} ঘন্টা আগে`;
  if (diffDays < 7) return `${bn(diffDays)} দিন আগে`;
  if (diffDays < 30) return `${bn(Math.floor(diffDays / 7))} সপ্তাহ আগে`;
  if (diffDays < 365) return `${bn(Math.floor(diffDays / 30))} মাস আগে`;
  return fmtDate(dateStr);
}

/**
 * Get Bengali month name from month number
 * @param {number} month - Month (1-12)
 * @returns {string}
 */
export function getBengaliMonth(month) {
  const idx = Math.min(Math.max(month - 1, 0), 11);
  return MONTHS_BN[idx];
}


/**
 * Format currency with proper symbol
 * @param {number} amount
 * @param {string} symbol - Currency symbol
 * @returns {string}
 */
export function formatCurrency(amount, symbol = CURRENCY_SYMBOL) {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return symbol + '০';
  }
  return symbol + formatNumber(amount);
}