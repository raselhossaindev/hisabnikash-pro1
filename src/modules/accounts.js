// modules/accounts.js
import store from '../data/store.js';
import { Account } from '../models/Account.js';
import { toast } from '../utils/toast.js';
import { haptic } from '../utils/effects.js';

export const accountManager = {
  /**
   * Get all accounts
   * @returns {Account[]}
   */
  getAccounts() {
    return store.accounts.map(a => Account.fromJSON(a));
  },

  /**
   * Get active accounts
   * @returns {Account[]}
   */
  getActiveAccounts() {
    return this.getAccounts().filter(a => a.active);
  },

  /**
   * Get an account by ID
   * @param {string} id - Account ID
   * @returns {Account|null}
   */
  getAccount(id) {
    const data = store.accounts.find(a => a.id === id);
    return data ? Account.fromJSON(data) : null;
  },

  /**
   * Get account by name
   * @param {string} name - Account name
   * @returns {Account|null}
   */
  getAccountByName(name) {
    const data = store.accounts.find(a => a.name === name);
    return data ? Account.fromJSON(data) : null;
  },

  /**
   * Get account balance
   * @param {string} id - Account ID
   * @returns {number}
   */
  getBalance(id) {
    return store.getAccountBalance(id);
  },

  /**
   * Get all account balances
   * @returns {Object}
   */
  getAllBalances() {
    const accounts = this.getActiveAccounts();
    const balances = {};
    for (const account of accounts) {
      balances[account.id] = this.getBalance(account.id);
    }
    return balances;
  },

  /**
   * Get total balance across all accounts
   * @returns {number}
   */
  getTotalBalance() {
    const accounts = this.getActiveAccounts();
    let total = 0;
    for (const account of accounts) {
      total += this.getBalance(account.id);
    }
    return total;
  },

  /**
   * Add a new account
   * @param {Object} data - Account data
   * @returns {Account|null}
   */
  addAccount(data) {
    try {
      const account = store.addAccount(data);
      haptic('success');
      toast(`✅ ${account.name} অ্যাকাউন্ট যোগ করা হয়েছে`, 'ok');
      return account;
    } catch (error) {
      console.error('Failed to add account:', error);
      toast('অ্যাকাউন্ট যোগ করতে ব্যর্থ', 'err');
      return null;
    }
  },

  /**
   * Update an account
   * @param {string} id - Account ID
   * @param {Object} updates - Updates to apply
   * @returns {boolean}
   */
  updateAccount(id, updates) {
    try {
      const result = store.updateAccount(id, updates);
      if (result) {
        haptic('light');
        toast('✅ অ্যাকাউন্ট আপডেট করা হয়েছে', 'ok');
      }
      return result;
    } catch (error) {
      console.error('Failed to update account:', error);
      toast('অ্যাকাউন্ট আপডেট করতে ব্যর্থ', 'err');
      return false;
    }
  },

  /**
   * Delete an account (soft delete)
   * @param {string} id - Account ID
   * @returns {boolean}
   */
  deleteAccount(id) {
    if (!confirm('এই অ্যাকাউন্ট মুছে ফেলতে চান?')) return false;
    
    try {
      const result = store.updateAccount(id, { active: false });
      if (result) {
        haptic('medium');
        toast('🗑️ অ্যাকাউন্ট মুছে ফেলা হয়েছে', 'warn');
      }
      return result;
    } catch (error) {
      console.error('Failed to delete account:', error);
      toast('অ্যাকাউন্ট মুছতে ব্যর্থ', 'err');
      return false;
    }
  },

  /**
   * Restore a deleted account
   * @param {string} id - Account ID
   * @returns {boolean}
   */
  restoreAccount(id) {
    try {
      const result = store.updateAccount(id, { active: true });
      if (result) {
        haptic('light');
        toast('✅ অ্যাকাউন্ট পুনরুদ্ধার করা হয়েছে', 'ok');
      }
      return result;
    } catch (error) {
      console.error('Failed to restore account:', error);
      toast('অ্যাকাউন্ট পুনরুদ্ধার করতে ব্যর্থ', 'err');
      return false;
    }
  },

  /**
   * Get account summary
   * @returns {Object}
   */
  getSummary() {
    const accounts = this.getAccounts();
    const totalBalance = this.getTotalBalance();
    const byType = {};
    
    for (const account of accounts) {
      const balance = this.getBalance(account.id);
      if (!byType[account.type]) {
        byType[account.type] = { count: 0, balance: 0 };
      }
      byType[account.type].count++;
      byType[account.type].balance += balance;
    }

    return {
      total: accounts.length,
      active: accounts.filter(a => a.active).length,
      totalBalance,
      byType
    };
  },

  /**
   * Update account balance after transaction
   * @param {string} accountId - Account ID
   * @param {number} amount - Transaction amount
   * @param {string} type - 'add' or 'subtract'
   * @returns {boolean}
   */
  updateBalance(accountId, amount, type) {
    const account = this.getAccount(accountId);
    if (!account) return false;

    const currentBalance = this.getBalance(accountId);
    const newBalance = type === 'add' 
      ? currentBalance + amount 
      : currentBalance - amount;

    return store.updateAccount(accountId, { currentBalance: newBalance });
  },

  /**
   * Get account transaction history
   * @param {string} accountId - Account ID
   * @param {number} limit - Max transactions
   * @returns {Object[]}
   */
  getAccountTransactions(accountId, limit = 50) {
    const transactions = store.transactions
      .filter(t => 
        !t.deleted && 
        (t.accountId === accountId || 
         t.fromAccount === accountId || 
         t.toAccount === accountId)
      )
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, limit);
    
    return transactions;
  }
};

// Make globally accessible
window.accountManager = accountManager;