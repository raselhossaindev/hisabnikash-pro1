// src/data/store.js - Complete Fixed Version

import { STORAGE_KEY, APP_VERSION } from '../constants/config.js';
import { loadData, saveData } from '../utils/storage.js';
import { generateId } from '../utils/helpers.js';
import { SEED } from './seed.js';

export class DataStore {
  constructor() {
    this._data = null;
    this._listeners = [];
    this._saveTimeout = null;
    this._isSaving = false;
    this._load();
  }
  
  _load() {
    try {
      const stored = loadData(STORAGE_KEY);
      if (stored && this._validateData(stored)) {
        this._data = stored;
        this._ensureDataStructure();
        this._migrate();
        return;
      }
    } catch (error) {
      console.warn('Failed to load stored data:', error);
    }
    
    // Use seed data as fallback
    this._data = JSON.parse(JSON.stringify(SEED));
    this._ensureDataStructure();
    this.save();
  }
  
  _validateData(data) {
    return data && typeof data === 'object' && data.schemaVersion !== undefined;
  }
  
  _ensureDataStructure() {
    const defaults = {
      schemaVersion: 2,
      profile: {
        name: 'ব্যবহারকারী',
        email: '',
        avatar: null,
        currency: 'BDT',
        language: 'bn'
      },
      accounts: [],
      transactions: [],
      debt: {
        persons: []
      },
      assets: [],
      liabilities: [],
      goals: [],
      bills: [],
      notifications: [],
      budgets: [],
      recurring: [],
      zakat: {
        history: [],
        lastCalculated: null,
        nisabMethod: 'gold',
        nisabGold: 112000,
        nisabSilver: 84000,
        goldPrice: 8500,
        silverPrice: 140
      },
      settings: {
        theme: 'light',
        pin: null,
        pinAttempts: 0,
        lockedUntil: null,
        reminders: true,
        zakatReminder: true,
        currency: 'BDT',
        language: 'bn',
        firstRun: true
      }
    };
    
    for (const [key, defaultValue] of Object.entries(defaults)) {
      if (!this._data[key]) {
        this._data[key] = JSON.parse(JSON.stringify(defaultValue));
      }
    }
  }
  
  _migrate() {
    let currentVersion = this._data.schemaVersion || 1;
    const targetVersion = 2;
    
    if (currentVersion < 2) {
      // Convert v1 to v2 if needed
      currentVersion = 2;
    }
    
    this._data.schemaVersion = currentVersion;
    this.save();
  }
  
  /**
   * Public save method - saves data to localStorage
   * @returns {boolean}
   */
  save() {
    if (this._isSaving) return false;
    
    clearTimeout(this._saveTimeout);
    this._saveTimeout = setTimeout(() => {
      this._isSaving = true;
      try {
        const dataToSave = this._prepareDataForSave();
        saveData(STORAGE_KEY, dataToSave);
        this._notify();
      } catch (error) {
        console.error('Failed to save data:', error);
      } finally {
        this._isSaving = false;
        this._saveTimeout = null;
      }
    }, 200);
    return true;
  }
  
  /**
   * Save debt data specifically (alias for save)
   */
  saveDebtData() {
    return this.save();
  }
  
  _prepareDataForSave() {
    // Deep clone to avoid circular references
    return JSON.parse(JSON.stringify(this._data));
  }
  
  subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    
    this._listeners.push(fn);
    try {
      fn(this._data);
    } catch (error) {
      console.error('Listener error:', error);
    }
    
    return () => {
      this._listeners = this._listeners.filter(l => l !== fn);
    };
  }
  
  _notify() {
    for (const fn of this._listeners) {
      try {
        fn(this._data);
      } catch (error) {
        console.error('Listener error:', error);
      }
    }
  }
  
  // ─── Getters ────────────────────────────────────────────────
  
  get schemaVersion() {
    return this._data.schemaVersion || 1;
  }
  
  get profile() {
    return this._data.profile || { name: 'ব্যবহারকারী' };
  }
  
  set profile(value) {
    this._data.profile = { ...this._data.profile, ...value };
    this.save();
  }
  
  get accounts() {
    return this._data.accounts || [];
  }
  
  set accounts(value) {
    this._data.accounts = Array.isArray(value) ? value : [];
    this.save();
  }
  
  get transactions() {
    return this._data.transactions || [];
  }
  
  set transactions(value) {
    this._data.transactions = Array.isArray(value) ? value : [];
    this.save();
  }
  
  get debt() {
    if (!this._data.debt) {
      this._data.debt = { persons: [] };
    }
    return this._data.debt;
  }
  
  set debt(value) {
    this._data.debt = value || { persons: [] };
    this.save();
  }
  
  get assets() {
    return this._data.assets || [];
  }
  
  set assets(value) {
    this._data.assets = Array.isArray(value) ? value : [];
    this.save();
  }
  
  get liabilities() {
    return this._data.liabilities || [];
  }
  
  set liabilities(value) {
    this._data.liabilities = Array.isArray(value) ? value : [];
    this.save();
  }
  
  get goals() {
    return this._data.goals || [];
  }
  
  set goals(value) {
    this._data.goals = Array.isArray(value) ? value : [];
    this.save();
  }
  
  get bills() {
    return this._data.bills || [];
  }
  
  set bills(value) {
    this._data.bills = Array.isArray(value) ? value : [];
    this.save();
  }
  
  get notifications() {
    return this._data.notifications || [];
  }
  
  set notifications(value) {
    this._data.notifications = Array.isArray(value) ? value : [];
    this.save();
  }
  
  get budgets() {
    return this._data.budgets || [];
  }
  
  set budgets(value) {
    this._data.budgets = Array.isArray(value) ? value : [];
    this.save();
  }
  
  get recurring() {
    return this._data.recurring || [];
  }
  
  set recurring(value) {
    this._data.recurring = Array.isArray(value) ? value : [];
    this.save();
  }
  
  get zakat() {
    return this._data.zakat || { history: [], nisabMethod: 'gold' };
  }
  
  set zakat(value) {
    this._data.zakat = { ...this._data.zakat, ...value };
    this.save();
  }
  
  get settings() {
    return this._data.settings || {};
  }
  
  set settings(value) {
    this._data.settings = { ...this._data.settings, ...value };
    this.save();
  }
  
  // ─── Transaction Operations ─────────────────────────────────
  
  getTransaction(id) {
    return this._data.transactions.find(t => t.id === id) || null;
  }
  
  deleteTransaction(id) {
    const index = this._data.transactions.findIndex(t => t.id === id);
    if (index === -1) return false;
    this._data.transactions.splice(index, 1);
    this.save();
    return true;
  }
  
  addTransaction(tx) {
    const newTx = {
      id: tx.id || generateId(),
      ...tx,
      createdAt: tx.createdAt || new Date().toISOString()
    };
    this._data.transactions.push(newTx);
    this.save();
    return newTx;
  }
  
  // ─── Reset ──────────────────────────────────────────────────
  
  reset() {
    if (!confirm('সব ডেটা রিসেট করতে চান?')) return;
    
    this._data = JSON.parse(JSON.stringify(SEED));
    this._ensureDataStructure();
    this.save();
    this._notify();
    return true;
  }
  
  clear() {
    if (!confirm('সব ডেটা মুছে ফেলতে চান?')) return;
    
    this._data = {
      schemaVersion: 2,
      profile: { name: 'ব্যবহারকারী', email: '', avatar: null },
      accounts: [],
      transactions: [],
      debt: { persons: [] },
      assets: [],
      liabilities: [],
      goals: [],
      bills: [],
      notifications: [],
      budgets: [],
      recurring: [],
      zakat: { history: [], nisabMethod: 'gold' },
      settings: { theme: 'light', pin: null, pinAttempts: 0 }
    };
    this.save();
    this._notify();
    return true;
  }
  
  // ─── Export/Import ──────────────────────────────────────────
  
  exportData() {
    return this._prepareDataForSave();
  }
  
  importData(data) {
    if (!data || typeof data !== 'object') {
      throw new Error('Invalid data format');
    }
    this._data = data;
    this._ensureDataStructure();
    this.save();
    this._notify();
    return true;
  }
}

// Create singleton instance
export const store = new DataStore();
export default store;