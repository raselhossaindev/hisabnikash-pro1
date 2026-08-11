// security/pin.js
import store from '../data/store.js';
import { MAX_PIN_ATTEMPTS, PIN_LOCK_DURATION } from '../constants/config.js';
import { toast } from '../utils/toast.js';

/**
 * Simple hash function for PIN (not cryptographically secure, but sufficient for local storage)
 * For production, use bcrypt or similar
 * @param {string} str - String to hash
 * @returns {string}
 */
function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash.toString(36);
}

/**
 * Convert Bengali digits to English for PIN input
 * @param {string} pin - PIN with Bengali digits
 * @returns {string}
 */
function normalizePin(pin) {
  const b2e = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9'
  };
  return String(pin).split('').map(c => b2e[c] || c).join('');
}

export const pinManager = {
  /**
   * Check if PIN is set
   * @returns {boolean}
   */
  isPinSet() {
    return !!store.settings.pin;
  },

  /**
   * Set a new PIN
   * @param {string} pin - PIN to set
   * @returns {boolean}
   */
  setPin(pin) {
    const normalized = normalizePin(pin);
    if (normalized.length < 4) {
      toast('পিন কমপক্ষে ৪ ডিজিট হতে হবে', 'err');
      return false;
    }

    const hashed = simpleHash(normalized);
    store.settings.pin = hashed;
    store.settings.pinAttempts = 0;
    store.settings.lockedUntil = null;
    store.save();
    
    toast('✅ পিন সেট করা হয়েছে', 'ok');
    return true;
  },

  /**
   * Verify a PIN
   * @param {string} pin - PIN to verify
   * @returns {boolean}
   * @throws {Error} If locked or invalid
   */
  verifyPin(pin) {
    // Check if PIN is set
    if (!this.isPinSet()) {
      throw new Error('পিন সেট করা নেই');
    }

    // Check if locked
    if (store.settings.lockedUntil && new Date(store.settings.lockedUntil) > new Date()) {
      const remaining = Math.ceil((new Date(store.settings.lockedUntil) - new Date()) / 1000);
      const minutes = Math.floor(remaining / 60);
      const seconds = remaining % 60;
      throw new Error(`লক আছে। ${minutes}মি ${seconds}সে পরে চেষ্টা করুন`);
    }

    const normalized = normalizePin(pin);
    const hashed = simpleHash(normalized);

    if (hashed === store.settings.pin) {
      // Reset attempts on success
      store.settings.pinAttempts = 0;
      store.save();
      return true;
    }

    // Increment attempts
    store.settings.pinAttempts = (store.settings.pinAttempts || 0) + 1;

    if (store.settings.pinAttempts >= MAX_PIN_ATTEMPTS) {
      store.settings.lockedUntil = new Date(Date.now() + PIN_LOCK_DURATION).toISOString();
      store.save();
      throw new Error('৫ বার ভুল পিন। ৫ মিনিট লক হয়েছে');
    }

    const remaining = MAX_PIN_ATTEMPTS - store.settings.pinAttempts;
    store.save();
    throw new Error(`ভুল পিন। ${remaining} বার বাকি`);
  },

  /**
   * Change PIN
   * @param {string} oldPin - Current PIN
   * @param {string} newPin - New PIN
   * @returns {boolean}
   */
  changePin(oldPin, newPin) {
    try {
      this.verifyPin(oldPin);
      return this.setPin(newPin);
    } catch (error) {
      toast(error.message, 'err');
      return false;
    }
  },

  /**
   * Check if PIN is locked
   * @returns {boolean}
   */
  isLocked() {
    if (!store.settings.lockedUntil) return false;
    return new Date(store.settings.lockedUntil) > new Date();
  },

  /**
   * Get remaining lock time in seconds
   * @returns {number}
   */
  getLockRemaining() {
    if (!this.isLocked()) return 0;
    return Math.ceil((new Date(store.settings.lockedUntil) - new Date()) / 1000);
  },

  /**
   * Reset PIN (for recovery)
   * @param {string} recoveryKey - Recovery key (should be secure)
   * @returns {boolean}
   */
  resetPin(recoveryKey) {
    // In production, this should use a secure recovery mechanism
    if (recoveryKey === 'HISABNIKASH_RECOVERY') {
      store.settings.pin = null;
      store.settings.pinAttempts = 0;
      store.settings.lockedUntil = null;
      store.save();
      toast('✅ পিন রিসেট করা হয়েছে', 'ok');
      return true;
    }
    toast('❌ ভুল রিকভারি কী', 'err');
    return false;
  },

  /**
   * Get PIN status
   * @returns {Object}
   */
  getStatus() {
    return {
      isSet: this.isPinSet(),
      isLocked: this.isLocked(),
      attempts: store.settings.pinAttempts || 0,
      maxAttempts: MAX_PIN_ATTEMPTS,
      remainingAttempts: Math.max(0, MAX_PIN_ATTEMPTS - (store.settings.pinAttempts || 0)),
      lockRemaining: this.getLockRemaining()
    };
  }
};