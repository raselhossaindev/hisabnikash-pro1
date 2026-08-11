// constants/config.js
export const APP_NAME = 'হিসাবনিকাশ Pro';
export const APP_VERSION = '2.0.0';
export const STORAGE_KEY = 'hisabnikash_v2';
export const BACKUP_KEY = 'hisabnikash_backup';
export const BACKUP_HISTORY_KEY = 'hisabnikash_backup_history';
export const PROFILE_KEY = 'hisabnikash_profile';

export const DEFAULT_PIN = null; // User must set their own PIN
export const PIN_LENGTH = 4;
export const MAX_PIN_ATTEMPTS = 5;
export const PIN_LOCK_DURATION = 300000; // 5 minutes

export const CURRENCY = 'BDT';
export const LOCALE = 'bn-BD';
export const CURRENCY_SYMBOL = '৳';

export const NISAB_AMOUNT = 112000;
export const ZAKAT_RATE = 0.025;
export const GOLD_GRAM_NISAB = 85;
export const SILVER_GRAM_NISAB = 595;

export const RECENT_TRANSACTION_LIMIT = 8;
export const PIE_CANVAS_SIZE = 140;

export const TRANSACTION_TYPES = {
  INCOME: 'income',
  EXPENSE: 'expense',
  DONATION: 'donation',
  DEBT_GIVEN: 'debt_given',
  DEBT_RECEIVED: 'debt_received',
  DEBT_REPAID: 'debt_repaid',
  DEBT_COLLECTED: 'debt_collected',
  TRANSFER: 'transfer',
  INVESTMENT: 'investment',
  WITHDRAWAL: 'withdrawal'
};

export const ACCOUNT_TYPES = {
  CASH: 'cash',
  BANK: 'bank',
  MOBILE_BANKING: 'mobile_banking',
  INVESTMENT: 'investment',
  CREDIT_CARD: 'credit_card'
};

export const MONTHS_BN = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
];

export const BENGALI_DIGITS = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];

export const PIE_COLORS = [
  '#2D9E5F', '#0B7285', '#D97706', '#C0392B', '#6D28D9', '#94A3B8',
  '#E67E22', '#1ABC9C', '#3498DB', '#9B59B6', '#E74C3C', '#F1C40F'
];

export const EXPORT_FILES = {
  csv: 'hisabnikash.csv',
  json: 'hisabnikash-backup.json',
  pdf: 'hisabnikash-report.pdf'
};

export const FREQUENCIES = {
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  YEARLY: 'yearly'
};