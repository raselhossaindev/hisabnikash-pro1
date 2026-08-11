// helpers/zakat.js
import { NISAB_AMOUNT, ZAKAT_RATE, GOLD_GRAM_NISAB, SILVER_GRAM_NISAB } from '../constants/config.js';

/**
 * Calculate zakat amount based on assets and debts
 * @param {number} cash - Cash on hand
 * @param {number} bank - Bank deposits
 * @param {number} gold - Gold value
 * @param {number} silver - Silver value
 * @param {number} inv - Investments
 * @param {number} biz - Business inventory
 * @param {number} debt - Debts to subtract
 * @param {number} nisab - Nisab threshold
 * @returns {number}
 */
export function calcZakatAmount(
  cash = 0,
  bank = 0,
  gold = 0,
  silver = 0,
  inv = 0,
  biz = 0,
  debt = 0,
  nisab = NISAB_AMOUNT
) {
  // Ensure all values are numbers
  const values = [cash, bank, gold, silver, inv, biz, debt].map(v =>
    typeof v === 'number' && !isNaN(v) ? v : 0
  );

  const [c, b, g, s, i, bi, d] = values;

  const totalAssets = c + b + g + s + i + bi;
  const netAssets = Math.max(0, totalAssets - d);

  if (netAssets >= nisab) {
    return Math.round(netAssets * ZAKAT_RATE);
  }

  return 0;
}

/**
 * Calculate zakat with detailed breakdown
 * @param {Object} assets - Asset categories
 * @param {number} assets.cash - Cash on hand
 * @param {number} assets.bank - Bank deposits
 * @param {number} assets.gold - Gold value
 * @param {number} assets.silver - Silver value
 * @param {number} assets.investment - Investments
 * @param {number} assets.business - Business inventory
 * @param {number} debts - Total debts
 * @param {Object} nisabInfo - Nisab information
 * @returns {Object}
 */
export function calculateZakatDetailed(assets, debts, nisabInfo) {
  const {
    cash = 0,
    bank = 0,
    gold = 0,
    silver = 0,
    investment = 0,
    business = 0
  } = assets;

  const totalDebts = Math.max(0, debts || 0);
  const totalAssets = cash + bank + gold + silver + investment + business;
  const netWealth = Math.max(0, totalAssets - totalDebts);

  const nisabAmount = nisabInfo?.nisabGold || NISAB_AMOUNT;
  const isEligible = netWealth >= nisabAmount;
  const dueAmount = isEligible ? Math.round(netWealth * ZAKAT_RATE) : 0;

  return {
    totalAssets,
    totalDebts,
    netWealth,
    nisab: nisabAmount,
    isEligible,
    dueAmount,
    breakdown: {
      cash,
      bank,
      gold,
      silver,
      investment,
      business
    }
  };
}

/**
 * Check if zakat is due
 * @param {number} netAssets - Net assets
 * @param {number} nisab - Nisab threshold
 * @returns {boolean}
 */
export function isZakatDue(netAssets, nisab = NISAB_AMOUNT) {
  return netAssets >= nisab;
}

/**
 * Get zakat status message
 * @param {number} netAssets - Net assets
 * @param {number} due - Zakat due amount
 * @param {number} nisab - Nisab threshold
 * @returns {Object}
 */
export function getZakatStatus(netAssets, due, nisab = NISAB_AMOUNT) {
  if (netAssets === 0) {
    return {
      status: 'no_assets',
      message: 'যাকাতযোগ্য সম্পদ নেই',
      emoji: '📭',
      color: '#94A3B8'
    };
  }

  if (netAssets < nisab) {
    return {
      status: 'below_nisab',
      message: `নিসাব সীমার নিচে (নিসাব: ৳${nisab.toLocaleString()})`,
      emoji: '📊',
      color: '#B45309'
    };
  }

  if (due === 0) {
    return {
      status: 'no_due',
      message: 'যাকাত প্রদেয় নেই',
      emoji: '✅',
      color: '#2D9E5F'
    };
  }

  return {
    status: 'due',
    message: `যাকাত প্রদেয়: ৳${due.toLocaleString()}`,
    emoji: '🌙',
    color: '#6D28D9'
  };
}

/**
 * Calculate Nisab based on gold or silver
 * @param {string} method - 'gold' or 'silver'
 * @param {number} goldPrice - Price per gram of gold
 * @param {number} silverPrice - Price per gram of silver
 * @returns {number}
 */
export function calculateNisab(method = 'gold', goldPrice = 8500, silverPrice = 140) {
  if (method === 'silver') {
    return silverPrice * SILVER_GRAM_NISAB;
  }
  return goldPrice * GOLD_GRAM_NISAB;
}