// src/utils/helpers.js
import { BENGALI_DIGITS, CURRENCY_SYMBOL } from '../constants/config.js';

/**
 * Generate a short random ID
 * @returns {string}
 */
export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/**
 * Generate a numeric ID
 * @returns {number}
 */
export function generateNumericId() {
  return Date.now() + Math.floor(Math.random() * 1000);
}

/**
 * Get today's date in YYYY-MM-DD format
 * @returns {string}
 */
export function getToday() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Get current month in YYYY-MM format
 * @returns {string}
 */
export function getCurrentMonth() {
  return new Date().toISOString().slice(0, 7);
}

/**
 * Check if a date is in the current month
 * @param {string} date - ISO date string
 * @returns {boolean}
 */
export function isCurrentMonth(date) {
  return date && date.startsWith(getCurrentMonth());
}

/**
 * Deep clone an object
 * @param {*} obj
 * @returns {*}
 */
export function deepClone(obj) {
  try {
    return JSON.parse(JSON.stringify(obj));
  } catch (error) {
    console.error('Failed to clone object:', error);
    return obj;
  }
}

/**
 * Check if a value is empty
 * @param {*} value
 * @returns {boolean}
 */
export function isEmpty(value) {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
}

/**
 * Safely access nested object properties
 * @param {Object} obj
 * @param {string} path
 * @param {*} defaultValue
 * @returns {*}
 */
export function get(obj, path, defaultValue = undefined) {
  const keys = path.split('.');
  let result = obj;
  for (const key of keys) {
    if (result === undefined || result === null) {
      return defaultValue;
    }
    result = result[key];
  }
  return result === undefined ? defaultValue : result;
}

/**
 * Debounce a function
 * @param {Function} fn
 * @param {number} delay
 * @returns {Function}
 */
export function debounce(fn, delay = 300) {
  let timeoutId;
  return function(...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn.apply(this, args), delay);
  };
}

/**
 * Throttle a function
 * @param {Function} fn
 * @param {number} limit
 * @returns {Function}
 */
export function throttle(fn, limit = 300) {
  let inThrottle = false;
  return function(...args) {
    if (!inThrottle) {
      fn.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

/**
 * Convert Bengali digits to English
 * @param {string} str
 * @returns {string}
 */
export function bengaliToEnglish(str) {
  const map = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9'
  };
  return String(str).replace(/[০-৯]/g, d => map[d] || d);
}

/**
 * Convert English digits to Bengali
 * @param {string} str
 * @returns {string}
 */
export function englishToBengali(str) {
  return String(str).replace(/[0-9]/g, d => BENGALI_DIGITS[+d]);
}

/**
 * Format a date to ISO string
 * @param {Date|string} date
 * @returns {string}
 */
export function toISO(date) {
  if (!date) return getToday();
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return getToday();
  return d.toISOString().slice(0, 10);
}

/**
 * Check if a value is a valid number
 * @param {*} value
 * @returns {boolean}
 */
export function isValidNumber(value) {
  const num = Number(value);
  return !isNaN(num) && isFinite(num) && num >= 0;
}

/**
 * Format a number with commas (Bengali style)
 * @param {number} num
 * @returns {string}
 */
export function formatNumber(num) {
  if (!isValidNumber(num)) return '০';
  const parts = String(Math.round(Math.abs(num))).split('.');
  let intPart = parts[0];
  const last3 = intPart.slice(-3);
  const other = intPart.slice(0, -3);
  if (other) {
    intPart = other.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3;
  }
  return englishToBengali(intPart);
}

/**
 * Format currency (Bangladeshi Taka)
 * @param {number} amount
 * @param {string} symbol - Currency symbol
 * @returns {string}
 */
export function formatCurrency(amount, symbol = CURRENCY_SYMBOL || '৳') {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return symbol + '০';
  }
  return symbol + formatNumber(amount);
}