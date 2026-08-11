// modules/recurring.js
import store from '../data/store.js';
import { Transaction } from '../models/Transaction.js';
import { TRANSACTION_TYPES, FREQUENCIES } from '../constants/config.js';
import { toast } from '../utils/toast.js';
import { haptic } from '../utils/effects.js';
import { generateId, getToday } from '../utils/helpers.js';

export const recurringManager = {
  /**
   * Get all recurring transactions
   * @returns {Object[]}
   */
  getRecurring() {
    return store.recurring || [];
  },

  /**
   * Get active recurring transactions
   * @returns {Object[]}
   */
  getActiveRecurring() {
    return this.getRecurring().filter(r => r.active);
  },

  /**
   * Get a recurring transaction by ID
   * @param {string} id - Recurring ID
   * @returns {Object|null}
   */
  getRecurring(id) {
    return this.getRecurring().find(r => r.id === id) || null;
  },

  /**
   * Add a recurring transaction
   * @param {Object} data - Recurring data
   * @returns {Object|null}
   */
  addRecurring(data) {
    const {
      type,
      amount,
      category,
      description,
      frequency,
      startDate,
      endDate,
      accountId,
      personId,
      note
    } = data;

    // Validate
    if (!type || !Object.values(TRANSACTION_TYPES).includes(type)) {
      toast('সঠিক ধরন নির্বাচন করুন', 'err');
      return null;
    }

    if (!amount || amount <= 0) {
      toast('সঠিক পরিমাণ লিখুন', 'err');
      return null;
    }

    if (!description) {
      toast('বিবরণ লিখুন', 'err');
      return null;
    }

    if (!frequency || !Object.values(FREQUENCIES).includes(frequency)) {
      toast('সঠিক ফ্রিকোয়েন্সি নির্বাচন করুন', 'err');
      return null;
    }

    const recurring = {
      id: generateId(),
      type,
      amount,
      category,
      description,
      frequency,
      startDate: startDate || getToday(),
      endDate: endDate || null,
      accountId: accountId || null,
      personId: personId || null,
      note: note || '',
      active: true,
      lastProcessed: null,
      nextDate: startDate || getToday(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const recurringList = this.getRecurring();
    recurringList.push(recurring);
    store.recurring = recurringList;
    store.save();

    haptic('success');
    toast(`✅ পুনরাবৃত্ত লেনদেন যোগ করা হয়েছে`, 'ok');
    return recurring;
  },

  /**
   * Update a recurring transaction
   * @param {string} id - Recurring ID
   * @param {Object} updates - Updates to apply
   * @returns {boolean}
   */
  updateRecurring(id, updates) {
    const recurringList = this.getRecurring();
    const index = recurringList.findIndex(r => r.id === id);
    if (index === -1) {
      toast('পুনরাবৃত্ত লেনদেন পাওয়া যায়নি', 'err');
      return false;
    }

    recurringList[index] = {
      ...recurringList[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    store.recurring = recurringList;
    store.save();

    haptic('light');
    toast('✅ পুনরাবৃত্ত লেনদেন আপডেট করা হয়েছে', 'ok');
    return true;
  },

  /**
   * Delete a recurring transaction
   * @param {string} id - Recurring ID
   * @returns {boolean}
   */
  deleteRecurring(id) {
    if (!confirm('এই পুনরাবৃত্ত লেনদেন মুছে ফেলতে চান?')) return false;

    const recurringList = this.getRecurring().filter(r => r.id !== id);
    store.recurring = recurringList;
    store.save();

    haptic('medium');
    toast('🗑️ পুনরাবৃত্ত লেনদেন মুছে ফেলা হয়েছে', 'warn');
    return true;
  },

  /**
   * Process recurring transactions
   * @param {string} date - Date to process (default: today)
   * @returns {Object[]} Processed transactions
   */
  processRecurring(date = getToday()) {
    const recurringList = this.getActiveRecurring();
    const processed = [];

    for (const item of recurringList) {
      // Check if it's time to process
      if (item.nextDate && item.nextDate <= date) {
        // Check if end date is passed
        if (item.endDate && item.endDate < date) {
          this.updateRecurring(item.id, { active: false });
          continue;
        }

        // Create transaction
        const transaction = new Transaction({
          type: item.type,
          amount: item.amount,
          category: item.category,
          description: item.description + ' (অটো)',
          date: date,
          accountId: item.accountId,
          personId: item.personId,
          note: item.note ? `${item.note} (Recurring)` : 'Recurring',
          recurring: true,
          recurringId: item.id,
          halal: true
        });

        store.addTransaction(transaction.toJSON());

        // Update next date
        const nextDate = this.calculateNextDate(item.nextDate, item.frequency);
        this.updateRecurring(item.id, {
          lastProcessed: date,
          nextDate: nextDate
        });

        processed.push({
          recurring: item,
          transaction: transaction
        });
      }
    }

    if (processed.length > 0) {
      toast(`🔄 ${processed.length}টি পুনরাবৃত্ত লেনদেন প্রক্রিয়া করা হয়েছে`, 'info');
    }

    return processed;
  },

  /**
   * Calculate next date based on frequency
   * @param {string} currentDate - Current date
   * @param {string} frequency - Frequency type
   * @returns {string}
   */
  calculateNextDate(currentDate, frequency) {
    const date = new Date(currentDate);
    
    switch (frequency) {
      case FREQUENCIES.DAILY:
        date.setDate(date.getDate() + 1);
        break;
      case FREQUENCIES.WEEKLY:
        date.setDate(date.getDate() + 7);
        break;
      case FREQUENCIES.MONTHLY:
        date.setMonth(date.getMonth() + 1);
        break;
      case FREQUENCIES.YEARLY:
        date.setFullYear(date.getFullYear() + 1);
        break;
      default:
        date.setMonth(date.getMonth() + 1);
    }

    return date.toISOString().slice(0, 10);
  },

  /**
   * Get recurring summary
   * @returns {Object}
   */
  getSummary() {
    const recurring = this.getRecurring();
    const active = this.getActiveRecurring();
    
    let totalMonthly = 0;
    let totalYearly = 0;

    for (const item of active) {
      const monthlyAmount = this.getMonthlyAmount(item);
      totalMonthly += monthlyAmount;
      totalYearly += monthlyAmount * 12;
    }

    return {
      total: recurring.length,
      active: active.length,
      totalMonthly,
      totalYearly,
      byType: this.getByType()
    };
  },

  /**
   * Get monthly amount for a recurring item
   * @param {Object} item - Recurring item
   * @returns {number}
   */
  getMonthlyAmount(item) {
    switch (item.frequency) {
      case FREQUENCIES.DAILY:
        return item.amount * 30;
      case FREQUENCIES.WEEKLY:
        return item.amount * 4;
      case FREQUENCIES.MONTHLY:
        return item.amount;
      case FREQUENCIES.YEARLY:
        return item.amount / 12;
      default:
        return item.amount;
    }
  },

  /**
   * Get recurring by type
   * @returns {Object}
   */
  getByType() {
    const active = this.getActiveRecurring();
    const byType = {};

    for (const item of active) {
      if (!byType[item.type]) {
        byType[item.type] = { count: 0, amount: 0 };
      }
      byType[item.type].count++;
      byType[item.type].amount += this.getMonthlyAmount(item);
    }

    return byType;
  },

  /**
   * Get upcoming recurring transactions
   * @param {number} days - Number of days to look ahead
   * @returns {Object[]}
   */
  getUpcoming(days = 30) {
    const active = this.getActiveRecurring();
    const today = new Date();
    const future = new Date(today);
    future.setDate(future.getDate() + days);

    const upcoming = [];
    
    for (const item of active) {
      if (item.nextDate) {
        const nextDate = new Date(item.nextDate);
        if (nextDate >= today && nextDate <= future) {
          upcoming.push({
            ...item,
            daysUntil: Math.ceil((nextDate - today) / 86400000)
          });
        }
      }
    }

    return upcoming.sort((a, b) => a.daysUntil - b.daysUntil);
  }
};

// Make globally accessible
window.recurringManager = recurringManager;