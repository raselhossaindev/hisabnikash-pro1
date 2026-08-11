// components/tx-card.js
import { getCategoryIcon, getCategoryColor, getCategoryName } from '../constants/categories.js';
import { fmtFull, fmtDate, escapeHtml } from '../helpers/formatters.js';
import { TRANSACTION_TYPES } from '../constants/config.js';

/**
 * Get transaction type configuration
 * @param {string} type - Transaction type
 * @returns {Object}
 */
function getTxConfig(type) {
  const configs = {
    [TRANSACTION_TYPES.INCOME]: { cls: 'c-inc', sign: '+', label: 'আয়' },
    [TRANSACTION_TYPES.EXPENSE]: { cls: 'c-exp', sign: '−', label: 'ব্যয়' },
    [TRANSACTION_TYPES.DONATION]: { cls: 'c-don', sign: '♥', label: 'দান' },
    [TRANSACTION_TYPES.DEBT_GIVEN]: { cls: 'c-exp', sign: '−', label: 'ঋণ দেওয়া' },
    [TRANSACTION_TYPES.DEBT_RECEIVED]: { cls: 'c-inc', sign: '+', label: 'ঋণ নেওয়া' },
    [TRANSACTION_TYPES.DEBT_REPAID]: { cls: 'c-exp', sign: '−', label: 'ঋণ পরিশোধ' },
    [TRANSACTION_TYPES.DEBT_COLLECTED]: { cls: 'c-inc', sign: '+', label: 'ঋণ আদায়' },
    [TRANSACTION_TYPES.TRANSFER]: { cls: 'c-transfer', sign: '↔', label: 'ট্রান্সফার' },
    [TRANSACTION_TYPES.INVESTMENT]: { cls: 'c-inv', sign: '+', label: 'বিনিয়োগ' },
    [TRANSACTION_TYPES.WITHDRAWAL]: { cls: 'c-exp', sign: '−', label: 'উত্তোলন' }
  };
  return configs[type] || { cls: '', sign: '', label: type };
}

/**
 * Generate a transaction card HTML
 * @param {Object} tx - Transaction object
 * @returns {string} HTML string
 */
export function txCard(tx) {
  if (!tx) return '';

  const cfg = getTxConfig(tx.type);
  const icon = getCategoryIcon(tx.category) || '💳';
  const color = getCategoryColor(tx.category) || '#F1F5F9';
  const categoryName = getCategoryName(tx.category) || tx.category;
  const date = tx.date ? fmtDate(tx.date) : '';
  const amount = tx.amount || 0;
  
  // For transfers, show from/to
  let transferInfo = '';
  if (tx.type === TRANSACTION_TYPES.TRANSFER) {
    transferInfo = ` • ${escapeHtml(tx.fromAccount || '')} → ${escapeHtml(tx.toAccount || '')}`;
  }

  return `
    <div class="tx-item" data-id="${tx.id}">
      <div class="tx-ico" style="background:${color}">${icon}</div>
      <div class="tx-body">
        <div class="tx-nm">${escapeHtml(tx.description || 'লেনদেন')}</div>
        <div class="tx-meta">
          <span class="tx-cat">${escapeHtml(categoryName)}</span>
          ${transferInfo}
          ${tx.note ? `<span class="tx-note">• ${escapeHtml(tx.note)}</span>` : ''}
          ${tx.halal ? '<span class="htag">হালাল</span>' : ''}
          ${tx.recurring ? '<span class="htag">🔄 পুনরাবৃত্ত</span>' : ''}
        </div>
      </div>
      <div class="tx-r">
        <div class="tx-amt ${cfg.cls}">${cfg.sign}${fmtFull(amount)}</div>
        <div class="tx-dt">${escapeHtml(date)}</div>
      </div>
    </div>
  `;
}

/**
 * Generate a list of transaction cards
 * @param {Object[]} transactions - Array of transaction objects
 * @returns {string} HTML string
 */
export function txCardList(transactions) {
  if (!transactions || transactions.length === 0) {
    return '<div class="empty-state"><p>কোন লেনদেন নেই</p></div>';
  }

  // Filter out deleted transactions
  const active = transactions.filter(t => !t.deleted);
  if (active.length === 0) {
    return '<div class="empty-state"><p>কোন লেনদেন নেই</p></div>';
  }

  return active.map(tx => txCard(tx)).join('');
}

/**
 * Group transactions by date
 * @param {Object[]} transactions - Array of transaction objects
 * @returns {Map} Grouped transactions
 */
export function groupTransactionsByDate(transactions) {
  const groups = new Map();
  
  for (const tx of transactions) {
    if (tx.deleted) continue;
    const date = tx.date || '';
    if (!groups.has(date)) {
      groups.set(date, []);
    }
    groups.get(date).push(tx);
  }
  
  // Sort groups by date (newest first)
  return new Map([...groups.entries()].sort((a, b) => b[0].localeCompare(a[0])));
}

/**
 * Calculate summary for a group of transactions
 * @param {Object[]} transactions - Array of transaction objects
 * @returns {Object}
 */
export function calculateGroupSummary(transactions) {
  let income = 0;
  let expense = 0;
  let donation = 0;
  
  for (const tx of transactions) {
    if (tx.deleted) continue;
    if (tx.type === TRANSACTION_TYPES.INCOME || tx.type === TRANSACTION_TYPES.DEBT_COLLECTED) {
      income += tx.amount;
    } else if (tx.type === TRANSACTION_TYPES.EXPENSE || tx.type === TRANSACTION_TYPES.DEBT_GIVEN || tx.type === TRANSACTION_TYPES.DEBT_REPAID) {
      expense += tx.amount;
    } else if (tx.type === TRANSACTION_TYPES.DONATION) {
      donation += tx.amount;
    }
  }
  
  return { income, expense, donation };
}