// modules/budget.js
import store from '../data/store.js';
import { TRANSACTION_TYPES } from '../constants/config.js';
import { getCategory, getCategoryName } from '../constants/categories.js';
import { toast } from '../utils/toast.js';
import { haptic } from '../utils/effects.js';
import { fmtFull } from '../helpers/formatters.js';

export const budgetManager = {
  /**
   * Get all budgets
   * @returns {Object[]}
   */
  getBudgets() {
    return store.budgets || [];
  },

  /**
   * Get a budget by category
   * @param {string} category - Category ID
   * @returns {Object|null}
   */
  getBudget(category) {
    return this.getBudgets().find(b => b.category === category) || null;
  },

  /**
   * Set or update a budget
   * @param {Object} data - Budget data
   * @param {string} data.category - Category ID
   * @param {number} data.amount - Budget amount
   * @param {string} data.period - 'monthly' | 'weekly' | 'yearly'
   * @returns {Object}
   */
  setBudget(data) {
    const { category, amount, period = 'monthly' } = data;

    if (!category) {
      toast('বিভাগ নির্বাচন করুন', 'err');
      return null;
    }

    if (!amount || amount <= 0) {
      toast('সঠিক পরিমাণ লিখুন', 'err');
      return null;
    }

    const budgets = this.getBudgets();
    const existing = budgets.find(b => b.category === category);

    if (existing) {
      existing.amount = amount;
      existing.period = period;
      existing.updatedAt = new Date().toISOString();
      toast(`✅ ${getCategoryName(category)} বাজেট আপডেট করা হয়েছে`, 'ok');
    } else {
      budgets.push({
        category,
        amount,
        period,
        spent: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      toast(`✅ ${getCategoryName(category)} বাজেট তৈরি করা হয়েছে`, 'ok');
    }

    store.budgets = budgets;
    haptic('success');
    return this.getBudget(category);
  },

  /**
   * Delete a budget
   * @param {string} category - Category ID
   * @returns {boolean}
   */
  deleteBudget(category) {
    if (!confirm(`${getCategoryName(category)} বাজেট মুছে ফেলতে চান?`)) {
      return false;
    }

    const budgets = this.getBudgets().filter(b => b.category !== category);
    store.budgets = budgets;
    haptic('medium');
    toast('🗑️ বাজেট মুছে ফেলা হয়েছে', 'warn');
    return true;
  },

  /**
   * Get spent amount for a category in current period
   * @param {string} category - Category ID
   * @param {string} period - 'monthly' | 'weekly' | 'yearly'
   * @returns {number}
   */
  getSpent(category, period = 'monthly') {
    const transactions = store.transactions.filter(t => 
      t.category === category &&
      t.type === TRANSACTION_TYPES.EXPENSE &&
      !t.deleted
    );

    const now = new Date();
    let startDate;

    switch (period) {
      case 'weekly':
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'yearly':
        startDate = new Date(now);
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
      default: // monthly
        startDate = new Date(now);
        startDate.setMonth(startDate.getMonth() - 1);
    }

    return transactions
      .filter(t => t.date >= startDate.toISOString().slice(0, 10))
      .reduce((sum, t) => sum + t.amount, 0);
  },

  /**
   * Get budget status for a category
   * @param {string} category - Category ID
   * @returns {Object|null}
   */
  getBudgetStatus(category) {
    const budget = this.getBudget(category);
    if (!budget) return null;

    const spent = this.getSpent(category, budget.period);
    const remaining = budget.amount - spent;
    const percentUsed = budget.amount > 0 ? Math.round((spent / budget.amount) * 100) : 0;

    return {
      ...budget,
      spent,
      remaining,
      percentUsed,
      isOverBudget: spent > budget.amount,
      status: spent > budget.amount ? 'over' : spent > budget.amount * 0.8 ? 'warning' : 'good'
    };
  },

  /**
   * Get all budget statuses
   * @returns {Object[]}
   */
  getAllBudgetStatuses() {
    const budgets = this.getBudgets();
    return budgets.map(b => this.getBudgetStatus(b.category)).filter(Boolean);
  },

  /**
   * Get budget summary
   * @returns {Object}
   */
  getSummary() {
    const statuses = this.getAllBudgetStatuses();
    
    let totalBudget = 0;
    let totalSpent = 0;
    let overBudgetCount = 0;
    let warningCount = 0;

    for (const status of statuses) {
      totalBudget += status.amount;
      totalSpent += status.spent;
      if (status.isOverBudget) overBudgetCount++;
      if (status.percentUsed >= 80 && !status.isOverBudget) warningCount++;
    }

    return {
      total: statuses.length,
      totalBudget,
      totalSpent,
      remainingBudget: totalBudget - totalSpent,
      overBudgetCount,
      warningCount,
      averageUsage: totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0,
      statuses
    };
  },

  /**
   * Check for budget alerts
   * @returns {Object[]}
   */
  checkAlerts() {
    const statuses = this.getAllBudgetStatuses();
    const alerts = [];

    for (const status of statuses) {
      if (status.isOverBudget) {
        alerts.push({
          category: status.category,
          type: 'over_budget',
          message: `${getCategoryName(status.category)}: বাজেট অতিক্রম করেছে (${status.percentUsed}%)`,
          severity: 'danger'
        });
      } else if (status.percentUsed >= 80) {
        alerts.push({
          category: status.category,
          type: 'near_budget',
          message: `${getCategoryName(status.category)}: বাজেটের ${status.percentUsed}% ব্যবহার হয়েছে`,
          severity: 'warning'
        });
      }
    }

    return alerts;
  },

  /**
   * Get monthly budget summary for charts
   * @param {string} category - Category ID (optional)
   * @returns {Object}
   */
  getMonthlyData(category = null) {
    const budgets = category ? [this.getBudget(category)] : this.getBudgets();
    const months = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const date = new Date(now);
      date.setMonth(date.getMonth() - i);
      const monthKey = date.toISOString().slice(0, 7);
      months.push(monthKey);
    }

    const data = {};
    for (const budget of budgets) {
      if (!budget) continue;
      const categoryName = getCategoryName(budget.category);
      data[categoryName] = {
        budget: budget.amount,
        spent: []
      };

      for (const month of months) {
        const spent = store.transactions
          .filter(t => 
            t.category === budget.category &&
            t.type === TRANSACTION_TYPES.EXPENSE &&
            !t.deleted &&
            t.date &&
            t.date.startsWith(month)
          )
          .reduce((sum, t) => sum + t.amount, 0);
        data[categoryName].spent.push(spent);
      }
    }

    return { months, data };
  }
};

// Make globally accessible
window.budgetManager = budgetManager;