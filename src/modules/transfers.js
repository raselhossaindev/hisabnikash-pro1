// modules/transfers.js
import store from '../data/store.js';
import { Transaction } from '../models/Transaction.js';
import { TRANSACTION_TYPES } from '../constants/config.js';
import { toast } from '../utils/toast.js';
import { haptic } from '../utils/effects.js';
import { accountManager } from './accounts.js';

export const transferManager = {
  /**
   * Create a transfer between accounts
   * @param {Object} data - Transfer data
   * @param {string} data.fromAccount - Source account ID
   * @param {string} data.toAccount - Destination account ID
   * @param {number} data.amount - Transfer amount
   * @param {string} data.date - Transfer date
   * @param {string} data.description - Transfer description
   * @param {string} data.note - Additional note
   * @returns {Object|null}
   */
  createTransfer(data) {
    try {
      const { fromAccount, toAccount, amount, date, description, note } = data;

      // Validate accounts
      const from = accountManager.getAccount(fromAccount);
      const to = accountManager.getAccount(toAccount);
      
      if (!from || !to) {
        toast('অ্যাকাউন্ট পাওয়া যায়নি', 'err');
        return null;
      }

      if (fromAccount === toAccount) {
        toast('একই অ্যাকাউন্টে ট্রান্সফার করা যায় না', 'err');
        return null;
      }

      // Check balance
      const fromBalance = accountManager.getBalance(fromAccount);
      if (fromBalance < amount) {
        toast('পর্যাপ্ত ব্যালেন্স নেই', 'err');
        return null;
      }

      // Create transfer transaction
      const transaction = new Transaction({
        type: TRANSACTION_TYPES.TRANSFER,
        amount: amount,
        fromAccount: fromAccount,
        toAccount: toAccount,
        date: date || new Date().toISOString().slice(0, 10),
        description: description || `Transfer from ${from.name} to ${to.name}`,
        note: note || '',
        halal: true
      });

      // Save transaction
      store.addTransaction(transaction.toJSON());
      
      // Update account balances
      accountManager.updateBalance(fromAccount, amount, 'subtract');
      accountManager.updateBalance(toAccount, amount, 'add');

      haptic('success');
      toast(`✅ ${from.name} → ${to.name} ট্রান্সফার সম্পন্ন`, 'ok');
      
      return transaction;
    } catch (error) {
      console.error('Failed to create transfer:', error);
      toast('ট্রান্সফার করতে ব্যর্থ', 'err');
      return null;
    }
  },

  /**
   * Get all transfer transactions
   * @param {boolean} includeDeleted - Include deleted transfers
   * @returns {Object[]}
   */
  getTransfers(includeDeleted = false) {
    const transfers = store.transactions.filter(t => 
      t.type === TRANSACTION_TYPES.TRANSFER
    );
    
    if (!includeDeleted) {
      return transfers.filter(t => !t.deleted);
    }
    return transfers;
  },

  /**
   * Get transfers for a specific account
   * @param {string} accountId - Account ID
   * @param {boolean} includeDeleted - Include deleted transfers
   * @returns {Object[]}
   */
  getAccountTransfers(accountId, includeDeleted = false) {
    const transfers = this.getTransfers(includeDeleted);
    return transfers.filter(t => 
      t.fromAccount === accountId || 
      t.toAccount === accountId
    );
  },

  /**
   * Get transfer summary
   * @param {string} accountId - Account ID (optional)
   * @returns {Object}
   */
  getTransferSummary(accountId = null) {
    let transfers = this.getTransfers();
    
    if (accountId) {
      transfers = transfers.filter(t => 
        t.fromAccount === accountId || 
        t.toAccount === accountId
      );
    }

    let totalSent = 0;
    let totalReceived = 0;

    for (const tx of transfers) {
      if (accountId) {
        if (tx.fromAccount === accountId) totalSent += tx.amount;
        if (tx.toAccount === accountId) totalReceived += tx.amount;
      } else {
        totalSent += tx.amount; // All transfers are sent from somewhere
      }
    }

    return {
      total: transfers.length,
      totalSent,
      totalReceived,
      netFlow: totalReceived - totalSent
    };
  },

  /**
   * Reverse a transfer (undo)
   * @param {string} transferId - Transfer transaction ID
   * @returns {boolean}
   */
  reverseTransfer(transferId) {
    const tx = store.getTransaction(transferId);
    if (!tx || tx.type !== TRANSACTION_TYPES.TRANSFER) {
      toast('ট্রান্সফার পাওয়া যায়নি', 'err');
      return false;
    }

    if (tx.deleted) {
      toast('এই ট্রান্সফার ইতিমধ্যে মুছে ফেলা হয়েছে', 'warn');
      return false;
    }

    if (!confirm('এই ট্রান্সফার রিভার্স করতে চান?')) return false;

    try {
      // Reverse the transfer
      const reverseTx = new Transaction({
        type: TRANSACTION_TYPES.TRANSFER,
        amount: tx.amount,
        fromAccount: tx.toAccount,
        toAccount: tx.fromAccount,
        date: new Date().toISOString().slice(0, 10),
        description: `রিভার্স: ${tx.description}`,
        note: `Original: ${tx.id}`,
        halal: true
      });

      store.addTransaction(reverseTx.toJSON());
      
      // Update balances
      accountManager.updateBalance(tx.toAccount, tx.amount, 'subtract');
      accountManager.updateBalance(tx.fromAccount, tx.amount, 'add');

      haptic('medium');
      toast('✅ ট্রান্সফার রিভার্স করা হয়েছে', 'ok');
      return true;
    } catch (error) {
      console.error('Failed to reverse transfer:', error);
      toast('রিভার্স করতে ব্যর্থ', 'err');
      return false;
    }
  },

  /**
   * Validate transfer data
   * @param {Object} data - Transfer data
   * @returns {Object} { valid: boolean, errors: string[] }
   */
  validateTransfer(data) {
    const errors = [];

    if (!data.fromAccount) errors.push('From account is required');
    if (!data.toAccount) errors.push('To account is required');
    if (data.fromAccount === data.toAccount) {
      errors.push('From and To accounts cannot be the same');
    }
    if (!data.amount || data.amount <= 0) {
      errors.push('Amount must be greater than 0');
    }
    if (data.amount > 999999999) {
      errors.push('Amount is too large');
    }

    return { valid: errors.length === 0, errors };
  },

  /**
   * Get transfer statistics
   * @param {string} period - 'day', 'week', 'month', 'year'
   * @returns {Object}
   */
  getTransferStats(period = 'month') {
    const transfers = this.getTransfers();
    const now = new Date();
    let startDate;

    switch (period) {
      case 'day':
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 1);
        break;
      case 'week':
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate = new Date(now);
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case 'year':
        startDate = new Date(now);
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
      default:
        startDate = new Date(now);
        startDate.setMonth(startDate.getMonth() - 1);
    }

    const filtered = transfers.filter(t => t.date >= startDate.toISOString().slice(0, 10));
    
    let totalAmount = 0;
    const byAccount = {};

    for (const tx of filtered) {
      totalAmount += tx.amount;
      
      if (!byAccount[tx.fromAccount]) {
        byAccount[tx.fromAccount] = { sent: 0, received: 0 };
      }
      if (!byAccount[tx.toAccount]) {
        byAccount[tx.toAccount] = { sent: 0, received: 0 };
      }
      
      byAccount[tx.fromAccount].sent += tx.amount;
      byAccount[tx.toAccount].received += tx.amount;
    }

    return {
      total: filtered.length,
      totalAmount,
      averageAmount: filtered.length > 0 ? totalAmount / filtered.length : 0,
      byAccount,
      period
    };
  }
};

// Make globally accessible
window.transferManager = transferManager;
