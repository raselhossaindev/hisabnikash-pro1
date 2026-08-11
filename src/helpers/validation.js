// helpers/validation.js
import { TRANSACTION_TYPES, ACCOUNT_TYPES } from '../constants/config.js';

/**
 * Validate a transaction object
 * @param {Object} tx - Transaction data
 * @returns {Object} { valid: boolean, errors: string[] }
 */
export function validateTransaction(tx) {
  const errors = [];

  if (!tx) {
    errors.push('Transaction data is required');
    return { valid: false, errors };
  }

  if (!Object.values(TRANSACTION_TYPES).includes(tx.type)) {
    errors.push(`Invalid transaction type: ${tx.type}`);
  }

  if (!tx.amount || typeof tx.amount !== 'number' || tx.amount <= 0) {
    errors.push('Amount must be a positive number');
  }

  if (tx.type === TRANSACTION_TYPES.TRANSFER) {
    if (!tx.fromAccount) errors.push('From account is required for transfer');
    if (!tx.toAccount) errors.push('To account is required for transfer');
    if (tx.fromAccount === tx.toAccount) {
      errors.push('From and To accounts cannot be the same');
    }
  }

  if (tx.type === TRANSACTION_TYPES.DEBT_GIVEN || 
      tx.type === TRANSACTION_TYPES.DEBT_RECEIVED ||
      tx.type === TRANSACTION_TYPES.DEBT_REPAID ||
      tx.type === TRANSACTION_TYPES.DEBT_COLLECTED) {
    if (!tx.personId) errors.push('Person is required for debt transactions');
  }

  if (tx.date && !isValidDate(tx.date)) {
    errors.push('Invalid date format');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate an account object
 * @param {Object} account - Account data
 * @returns {Object} { valid: boolean, errors: string[] }
 */
export function validateAccount(account) {
  const errors = [];

  if (!account) {
    errors.push('Account data is required');
    return { valid: false, errors };
  }

  if (!account.name || account.name.trim().length === 0) {
    errors.push('Account name is required');
  }

  if (!Object.values(ACCOUNT_TYPES).includes(account.type)) {
    errors.push(`Invalid account type: ${account.type}`);
  }

  if (account.openingBalance !== undefined && 
      (typeof account.openingBalance !== 'number' || account.openingBalance < 0)) {
    errors.push('Opening balance must be a positive number');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate a person object
 * @param {Object} person - Person data
 * @returns {Object} { valid: boolean, errors: string[] }
 */
export function validatePerson(person) {
  const errors = [];

  if (!person) {
    errors.push('Person data is required');
    return { valid: false, errors };
  }

  if (!person.name || person.name.trim().length === 0) {
    errors.push('Person name is required');
  }

  if (person.phone && !isValidPhone(person.phone)) {
    errors.push('Invalid phone number format');
  }

  if (person.email && !isValidEmail(person.email)) {
    errors.push('Invalid email format');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate a goal object
 * @param {Object} goal - Goal data
 * @returns {Object} { valid: boolean, errors: string[] }
 */
export function validateGoal(goal) {
  const errors = [];

  if (!goal) {
    errors.push('Goal data is required');
    return { valid: false, errors };
  }

  if (!goal.name || goal.name.trim().length === 0) {
    errors.push('Goal name is required');
  }

  if (!goal.target || typeof goal.target !== 'number' || goal.target <= 0) {
    errors.push('Target must be a positive number');
  }

  if (goal.saved !== undefined && (typeof goal.saved !== 'number' || goal.saved < 0)) {
    errors.push('Saved amount must be a positive number');
  }

  if (goal.saved > goal.target) {
    errors.push('Saved amount cannot exceed target');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Check if a date string is valid
 * @param {string} dateStr - Date string
 * @returns {boolean}
 */
export function isValidDate(dateStr) {
  if (!dateStr) return false;
  const date = new Date(dateStr);
  return !isNaN(date.getTime());
}

/**
 * Check if a phone number is valid (Bangladeshi format)
 * @param {string} phone - Phone number
 * @returns {boolean}
 */
export function isValidPhone(phone) {
  if (!phone) return true;
  return /^(01[3-9]\d{8})$/.test(phone.replace(/\D/g, ''));
}

/**
 * Check if an email is valid
 * @param {string} email - Email address
 * @returns {boolean}
 */
export function isValidEmail(email) {
  if (!email) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Sanitize user input
 * @param {string} input - User input
 * @returns {string}
 */
export function sanitizeInput(input) {
  if (!input) return '';
  return String(input)
    .trim()
    .replace(/[<>]/g, '') // Remove potentially harmful characters
    .slice(0, 500); // Limit length
}

/**
 * Check if an amount is valid
 * @param {number} amount - Amount to check
 * @returns {boolean}
 */
export function isValidAmount(amount) {
  return typeof amount === 'number' && !isNaN(amount) && isFinite(amount) && amount > 0;
}

/**
 * Validate backup data
 * @param {Object} data - Backup data
 * @returns {Object} { valid: boolean, errors: string[] }
 */
export function validateBackup(data) {
  const errors = [];

  if (!data) {
    errors.push('Backup data is required');
    return { valid: false, errors };
  }

  if (!data.schemaVersion) {
    errors.push('Missing schema version');
  }

  if (!data.timestamp) {
    errors.push('Missing timestamp');
  }

  if (!data.data || typeof data.data !== 'object') {
    errors.push('Invalid data format');
  }

  if (data.checksum) {
    // Verify checksum if present
    const calculated = generateChecksum(data.data);
    if (calculated !== data.checksum) {
      errors.push('Checksum verification failed');
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Generate a simple checksum
 * @param {Object} data - Data to checksum
 * @returns {string}
 */
function generateChecksum(data) {
  try {
    return btoa(JSON.stringify(data)).slice(0, 20);
  } catch {
    return '';
  }
}
