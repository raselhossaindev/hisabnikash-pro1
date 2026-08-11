// models/Transaction.js
import { generateId } from '../utils/helpers.js';
import { TRANSACTION_TYPES } from '../constants/config.js';
import { getCategory } from '../constants/categories.js';

export class Transaction {
  constructor(data) {
    this.id = data.id || generateId();
    this.type = data.type; // TRANSACTION_TYPES-এর যেকোনো একটি
    this.amount = Number(data.amount) || 0;
    this.currency = data.currency || 'BDT';
    this.accountId = data.accountId || null;
    this.fromAccount = data.fromAccount || null;
    this.toAccount = data.toAccount || null;
    this.personId = data.personId || null;
    this.category = data.category || null;
    this.date = data.date || new Date().toISOString().slice(0, 10);
    this.description = data.description || '';
    this.note = data.note || '';
    this.paymentMethod = data.paymentMethod || '';
    this.reference = data.reference || '';
    this.attachments = data.attachments || [];
    this.tags = data.tags || [];
    this.halal = data.halal !== undefined ? data.halal : true;
    this.recurring = data.recurring || false;
    this.recurringId = data.recurringId || null;
    this.deleted = data.deleted || false;
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = new Date().toISOString();
    
    // Validate
    this.validate();
  }
  
  validate() {
    if (!Object.values(TRANSACTION_TYPES).includes(this.type)) {
      throw new Error(`Invalid transaction type: ${this.type}`);
    }
    if (this.amount <= 0) {
      throw new Error('Amount must be greater than 0');
    }
    if (!this.date) {
      throw new Error('Date is required');
    }
  }
  
  get isIncome() {
    return this.type === TRANSACTION_TYPES.INCOME ||
           this.type === TRANSACTION_TYPES.DEBT_COLLECTED;
  }
  
  get isExpense() {
    return this.type === TRANSACTION_TYPES.EXPENSE ||
           this.type === TRANSACTION_TYPES.DEBT_REPAID ||
           this.type === TRANSACTION_TYPES.DEBT_GIVEN;
  }
  
  get isDebt() {
    return this.type === TRANSACTION_TYPES.DEBT_GIVEN ||
           this.type === TRANSACTION_TYPES.DEBT_RECEIVED ||
           this.type === TRANSACTION_TYPES.DEBT_REPAID ||
           this.type === TRANSACTION_TYPES.DEBT_COLLECTED;
  }
  
  get isTransfer() {
    return this.type === TRANSACTION_TYPES.TRANSFER;
  }
  
  get categoryName() {
    const cat = getCategory(this.category);
    return cat ? cat.name : this.category || 'অন্যান্য';
  }
  
  get categoryIcon() {
    const cat = getCategory(this.category);
    return cat ? cat.icon : '💳';
  }
  
  get categoryColor() {
    const cat = getCategory(this.category);
    return cat ? cat.color : '#94A3B8';
  }
  
  toJSON() {
    return {
      id: this.id,
      type: this.type,
      amount: this.amount,
      currency: this.currency,
      accountId: this.accountId,
      fromAccount: this.fromAccount,
      toAccount: this.toAccount,
      personId: this.personId,
      category: this.category,
      date: this.date,
      description: this.description,
      note: this.note,
      paymentMethod: this.paymentMethod,
      reference: this.reference,
      attachments: this.attachments,
      tags: this.tags,
      halal: this.halal,
      recurring: this.recurring,
      recurringId: this.recurringId,
      deleted: this.deleted,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
  
  static fromJSON(data) {
    return new Transaction(data);
  }
}