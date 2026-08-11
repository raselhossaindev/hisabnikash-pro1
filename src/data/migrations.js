// data/migrations.js
export function migrateV1ToV2(v1Data) {
  // Convert from v1 to v2 format
  
  const v2Data = {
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
        type: 'cash',
        icon: '💵',
        color: '#2D9E5F',
        openingBalance: 0,
        currentBalance: 0,
        currency: 'BDT',
        active: true,
        createdAt: new Date().toISOString()
      }
    ],
    transactions: [],
    debts: { persons: [], transactions: [] },
    assets: v1Data.assets || [],
    liabilities: v1Data.liabs || [],
    goals: v1Data.goals || [],
    bills: v1Data.bills || [],
    notifications: v1Data.notifs || [],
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
  
  // Convert v1 transactions
  if (v1Data.txs) {
    for (const tx of v1Data.txs) {
      const typeMap = {
        'আয়': 'income',
        'ব্যয়': 'expense',
        'দান': 'donation'
      };
      
      v2Data.transactions.push({
        id: tx.id || generateId(),
        type: typeMap[tx.type] || 'expense',
        amount: tx.amt || 0,
        accountId: 'acc_cash',
        category: tx.cat || 'other_expense',
        date: tx.date || new Date().toISOString().slice(0, 10),
        description: tx.desc || '',
        note: tx.note || '',
        halal: tx.halal !== undefined ? tx.halal : true,
        deleted: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
  }
  
  return v2Data;
}

export function migrateV2ToV3(v2Data) {
  // Future migration
  return v2Data;
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}