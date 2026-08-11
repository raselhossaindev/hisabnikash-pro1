// data/seed.js - v2.0 Seed Data
import { TRANSACTION_TYPES, ACCOUNT_TYPES } from '../constants/config.js';

export const SEED = {
  schemaVersion: 2,
  
  profile: {
    name: 'ব্যবহারকারী',
    email: '',
    avatar: null,
    currency: 'BDT',
    language: 'bn'
  },
  
  accounts: [
    {
      id: 'acc_cash',
      name: 'নগদ',
      type: ACCOUNT_TYPES.CASH,
      icon: '💵',
      color: '#2D9E5F',
      openingBalance: 25000,
      currentBalance: 25000,
      currency: 'BDT',
      active: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'acc_bkash',
      name: 'bKash',
      type: ACCOUNT_TYPES.MOBILE_BANKING,
      icon: '📱',
      color: '#E91E63',
      openingBalance: 15000,
      currentBalance: 15000,
      currency: 'BDT',
      accountNumber: '017XXXXXXXX',
      active: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'acc_bank',
      name: 'ডাচ-বাংলা ব্যাংক',
      type: ACCOUNT_TYPES.BANK,
      icon: '🏦',
      color: '#0B7285',
      openingBalance: 192000,
      currentBalance: 192000,
      currency: 'BDT',
      accountNumber: 'XXX-XXX-XXX',
      bankName: 'ডাচ-বাংলা ব্যাংক',
      active: true,
      createdAt: new Date().toISOString()
    }
  ],
  
  transactions: [
    // Income
    {
      id: 'tx_1',
      type: TRANSACTION_TYPES.INCOME,
      amount: 50000,
      accountId: 'acc_bank',
      category: 'salary',
      date: new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10),
      description: 'মাসিক বেতন',
      halal: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'tx_2',
      type: TRANSACTION_TYPES.INCOME,
      amount: 2000,
      accountId: 'acc_bkash',
      category: 'business',
      date: new Date(Date.now() - 25 * 86400000).toISOString().slice(0, 10),
      description: 'ফ্রিল্যান্স প্রজেক্ট',
      halal: true,
      createdAt: new Date().toISOString()
    },
    // Expenses
    {
      id: 'tx_3',
      type: TRANSACTION_TYPES.EXPENSE,
      amount: 12000,
      accountId: 'acc_cash',
      category: 'rent',
      date: new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10),
      description: 'মাসিক বাড়িভাড়া',
      halal: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'tx_4',
      type: TRANSACTION_TYPES.EXPENSE,
      amount: 3500,
      accountId: 'acc_cash',
      category: 'grocery',
      date: new Date(Date.now() - 23 * 86400000).toISOString().slice(0, 10),
      description: 'সাপ্তাহিক বাজার',
      halal: true,
      createdAt: new Date().toISOString()
    },
    // Donation
    {
      id: 'tx_5',
      type: TRANSACTION_TYPES.DONATION,
      amount: 500,
      accountId: 'acc_cash',
      category: 'mosque',
      date: new Date(Date.now() - 21 * 86400000).toISOString().slice(0, 10),
      description: 'মসজিদে দান',
      halal: true,
      createdAt: new Date().toISOString()
    },
    // Debt
    {
      id: 'tx_6',
      type: TRANSACTION_TYPES.DEBT_GIVEN,
      amount: 6000,
      accountId: 'acc_cash',
      personId: 'p1',
      category: 'other_expense',
      date: new Date(Date.now() - 12 * 86400000).toISOString().slice(0, 10),
      description: 'বন্ধুকে ধার',
      halal: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'tx_7',
      type: TRANSACTION_TYPES.DEBT_COLLECTED,
      amount: 2000,
      accountId: 'acc_cash',
      personId: 'p1',
      category: 'other_income',
      date: new Date(Date.now() - 5 * 86400000).toISOString().slice(0, 10),
      description: 'আংশিক পরিশোধ পেলাম',
      halal: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'tx_8',
      type: TRANSACTION_TYPES.DEBT_RECEIVED,
      amount: 10000,
      accountId: 'acc_cash',
      personId: 'p2',
      category: 'other_income',
      date: new Date(Date.now() - 8 * 86400000).toISOString().slice(0, 10),
      description: 'বন্ধুর কাছ থেকে ধার নিলাম',
      halal: true,
      createdAt: new Date().toISOString()
    }
  ],
  
  debts: {
    persons: [
      {
        id: 'p1',
        name: 'আব্দুল্লাহ',
        phone: '০১৭১২-৩৪৫৬৭৮',
        color: 'green',
        active: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 'p2',
        name: 'ফাতিমা',
        phone: '০১৭৯৮-৭৬৫৪৩২',
        color: 'purple',
        active: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 'p3',
        name: 'ইউসুফ',
        phone: '০১৮২২-৫৫৪৪৩৩',
        color: 'blue',
        active: true,
        createdAt: new Date().toISOString()
      }
    ],
    transactions: []
  },
  
  assets: [
    {
      id: 'ast_1',
      name: 'স্বর্ণ (৩৫ গ্রাম)',
      type: 'gold',
      value: 297500,
      icon: '🥇',
      color: '#FDF3DC',
      createdAt: new Date().toISOString()
    }
  ],
  
  liabilities: [
    {
      id: 'liab_1',
      name: 'বাড়ি সংস্কার ঋণ',
      type: 'personal_loan',
      value: 55000,
      icon: '🏠',
      color: '#FDECEA',
      createdAt: new Date().toISOString()
    }
  ],
  
  goals: [
    {
      id: 'goal_1',
      emoji: '🕌',
      name: 'হজ ফান্ড',
      target: 500000,
      saved: 200000,
      monthly: 10000,
      color: '#6D28D9',
      createdAt: new Date().toISOString()
    },
    {
      id: 'goal_2',
      emoji: '🚨',
      name: 'জরুরি তহবিল',
      target: 150000,
      saved: 95000,
      monthly: 11000,
      color: '#B45309',
      createdAt: new Date().toISOString()
    }
  ],
  
  bills: [
    {
      id: 'bill_1',
      icon: '📶',
      name: 'ইন্টারনেট বিল',
      due: '৩ দিন বাকি',
      amount: 700,
      urgent: true,
      paid: false,
      createdAt: new Date().toISOString()
    },
    {
      id: 'bill_2',
      icon: '⚡',
      name: 'বিদ্যুৎ বিল',
      due: '৭ দিন বাকি',
      amount: 1800,
      urgent: false,
      paid: false,
      createdAt: new Date().toISOString()
    }
  ],
  
  notifications: [
    {
      id: 'notif_1',
      icon: '⚠️',
      color: '#FEF3C7',
      title: 'বাজেট সতর্কতা',
      body: 'খাবার বিভাগে বাজেটের ১১৩% ব্যয় হয়েছে।',
      time: 'আজ, ১০:৩০',
      unread: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'notif_2',
      icon: '🌙',
      color: '#EDE9FE',
      title: 'যাকাত স্মরণিকা',
      body: '৪২ দিনের মধ্যে যাকাত প্রদেয়।',
      time: 'গতকাল',
      unread: true,
      createdAt: new Date().toISOString()
    }
  ],
  
  budgets: [
    { category: 'grocery', amount: 7000, period: 'monthly' },
    { category: 'food', amount: 4000, period: 'monthly' },
    { category: 'transport', amount: 2000, period: 'monthly' },
    { category: 'utility', amount: 3000, period: 'monthly' }
  ],
  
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