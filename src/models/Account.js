// models/Account.js
import { generateId } from '../utils/helpers.js';
import { ACCOUNT_TYPES } from '../constants/config.js';

export class Account {
  constructor(data) {
    this.id = data.id || generateId();
    this.name = data.name || '';
    this.type = data.type || ACCOUNT_TYPES.CASH;
    this.icon = data.icon || this.getDefaultIcon();
    this.color = data.color || '#64748B';
    this.openingBalance = Number(data.openingBalance) || 0;
    this.currentBalance = Number(data.currentBalance) || this.openingBalance;
    this.currency = data.currency || 'BDT';
    this.accountNumber = data.accountNumber || '';
    this.bankName = data.bankName || '';
    this.notes = data.notes || '';
    this.active = data.active !== undefined ? data.active : true;
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = new Date().toISOString();
  }
  
  getDefaultIcon() {
    const icons = {
      [ACCOUNT_TYPES.CASH]: '💵',
      [ACCOUNT_TYPES.BANK]: '🏦',
      [ACCOUNT_TYPES.MOBILE_BANKING]: '📱',
      [ACCOUNT_TYPES.INVESTMENT]: '📈',
      [ACCOUNT_TYPES.CREDIT_CARD]: '💳'
    };
    return icons[this.type] || '💰';
  }
  
  get typeName() {
    const names = {
      [ACCOUNT_TYPES.CASH]: 'নগদ',
      [ACCOUNT_TYPES.BANK]: 'ব্যাংক',
      [ACCOUNT_TYPES.MOBILE_BANKING]: 'মোবাইল ব্যাংকিং',
      [ACCOUNT_TYPES.INVESTMENT]: 'বিনিয়োগ',
      [ACCOUNT_TYPES.CREDIT_CARD]: 'ক্রেডিট কার্ড'
    };
    return names[this.type] || this.type;
  }
  
  updateBalance(amount, type) {
    if (type === 'add') {
      this.currentBalance += amount;
    } else if (type === 'subtract') {
      this.currentBalance -= amount;
    }
    this.updatedAt = new Date().toISOString();
    return this.currentBalance;
  }
  
  toJSON() {
    return {
      id: this.id,
      name: this.name,
      type: this.type,
      icon: this.icon,
      color: this.color,
      openingBalance: this.openingBalance,
      currentBalance: this.currentBalance,
      currency: this.currency,
      accountNumber: this.accountNumber,
      bankName: this.bankName,
      notes: this.notes,
      active: this.active,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
  
  static fromJSON(data) {
    return new Account(data);
  }
}