// helpers/hijri.js
import { MONTHS_BN } from '../constants/config.js';

// Hijri month names in Bengali
const HIJRI_MONTHS_BN = [
  'মুহাররম', 'সফর', 'রবিউল আউয়াল', 'রবিউস সানি',
  'জমাদিউল আউয়াল', 'জমাদিউস সানি', 'রজব', 'শাবান',
  'রমজান', 'শাওয়াল', 'যিলকদ', 'যিলহজ'
];

/**
 * Get Hijri year (approximate)
 * @returns {number}
 */
export function getHijriYear() {
  const gregorianYear = new Date().getFullYear();
  return gregorianYear - 622 + Math.floor((gregorianYear - 622) / 33);
}

/**
 * Get current Hijri date (approximate)
 * @returns {Object}
 */
export function getCurrentHijriDate() {
  const now = new Date();
  // Approximate conversion
  const hijriYear = getHijriYear();
  
  // Simple calculation - not astronomically accurate
  // For production, use a proper library like moment-hijri or API
  const daysSinceHijriEpoch = Math.floor((now - new Date(622, 6, 16)) / 86400000);
  const hijriMonth = Math.floor((daysSinceHijriEpoch % 354.367) / 29.53) + 1;
  const hijriDay = Math.floor((daysSinceHijriEpoch % 29.53)) + 1;
  
  return {
    year: hijriYear,
    month: Math.min(hijriMonth, 12),
    day: Math.min(hijriDay, 29),
    monthName: HIJRI_MONTHS_BN[Math.min(hijriMonth - 1, 11)]
  };
}

/**
 * Get Hijri month name in Bengali
 * @param {number} month - Hijri month number (1-12)
 * @returns {string}
 */
export function getHijriMonthName(month) {
  const idx = Math.min(Math.max(month - 1, 0), 11);
  return HIJRI_MONTHS_BN[idx];
}

/**
 * Format Hijri date as string
 * @param {Object} hijriDate - Hijri date object
 * @param {string} format - Format style
 * @returns {string}
 */
export function formatHijriDate(hijriDate, format = 'full') {
  const { day, month, year, monthName } = hijriDate || getCurrentHijriDate();
  
  if (format === 'short') {
    return `${day} ${monthName}`;
  }
  
  return `${day} ${monthName} ${year} হিজরি`;
}

/**
 * Check if current month is Ramadan
 * @returns {boolean}
 */
export function isRamadan() {
  const hijri = getCurrentHijriDate();
  return hijri.month === 9; // Ramadan is 9th month
}

/**
 * Get days remaining to Ramadan
 * @returns {number}
 */
export function getDaysToRamadan() {
  const hijri = getCurrentHijriDate();
  if (hijri.month === 9) return 0;
  
  // Simplified calculation
  const daysInMonth = 29.53;
  let days = 0;
  let month = hijri.month;
  
  while (month !== 9) {
    month = (month % 12) + 1;
    days += Math.floor(daysInMonth);
  }
  
  return Math.round(days - hijri.day);
}

/**
 * Get current Islamic year name
 * @returns {string}
 */
export function getIslamicYearName() {
  const year = getHijriYear();
  const names = [
    'Alif', 'Ba', 'Jeem', 'Dal', 'Ha', 'Waw', 'Zay',
    'Ha', 'Ta', 'Ya', 'Kaf', 'Lam', 'Meem', 'Noon',
    'Seen', 'Ain', 'Fa', 'Sad', 'Qaf', 'Ra', 'Sheen', 'Te'
  ];
  // Simple naming based on year
  const index = (year - 1) % names.length;
  return names[index] || year.toString();
}