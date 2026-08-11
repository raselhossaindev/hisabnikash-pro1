// helpers/insights.js
import { bn, fmtFull } from './formatters.js';
import { calcZakatAmount } from './zakat.js';

/**
 * Build smart insights based on user data
 * @param {Object[]} txs - Transactions
 * @param {number} inc - Total income
 * @param {number} exp - Total expense
 * @param {number} saveRate - Savings rate percentage
 * @param {Object} store - Data store instance
 * @returns {Object[]}
 */
export function buildInsights(txs, inc, exp, saveRate, store) {
  const insights = [];

  // 1. Top spending category
  const byCat = {};
  for (const tx of txs) {
    if (tx.deleted) continue;
    if (tx.type === 'expense') {
      byCat[tx.category] = (byCat[tx.category] || 0) + tx.amount;
    }
  }

  const top = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  if (top && exp > 0) {
    const pct = Math.round((top[1] / exp) * 100);
    insights.push({
      icon: '📊',
      bg: '#EEF9F4',
      fg: '#1A4731',
      title: 'সর্বোচ্চ খরচ: ' + top[0],
      body: `${top[0]}-এ ${fmtFull(top[1])} — ব্যয়ের ${bn(pct)}%`,
      cta: 'বিস্তারিত',
      action: "window.go('reports')"
    });
  }

  // 2. Savings insight
  if (saveRate >= 30) {
    insights.push({
      icon: '🎉',
      bg: '#E0F7E9',
      fg: '#1A4731',
      title: 'সঞ্চয় লক্ষ্য পূরণ!',
      body: `সঞ্চয় ${bn(saveRate)}% — ৩০% মানদণ্ড ছাড়িয়েছেন!`,
      cta: 'লক্ষ্য দেখুন',
      action: "window.go('goals')"
    });
  } else {
    insights.push({
      icon: '💡',
      bg: '#FDF3DC',
      fg: '#8B5E0A',
      title: 'সঞ্চয় বাড়ান',
      body: `মাত্র ${bn(saveRate)}% সঞ্চয় হচ্ছে। ৩০% লক্ষ্য রাখুন।`,
      cta: 'বাজেট দেখুন',
      action: "window.go('reports')"
    });
  }

  // 3. Zakat reminder
  const totalAssets = store.assets.reduce((s, a) => s + (a.value || 0), 0);
  const totalLiabs = store.liabilities.reduce((s, a) => s + (a.value || 0), 0);
  const zkDue = calcZakatAmount(totalAssets, 0, 0, 0, 0, 0, totalLiabs);

  if (zkDue > 0) {
    insights.push({
      icon: '🌙',
      bg: '#EDE9FE',
      fg: '#4C1D95',
      title: 'যাকাত স্মরণিকা',
      body: `আনুমানিক ${fmtFull(zkDue)} যাকাত প্রদেয়।`,
      cta: 'হিসাব করুন',
      action: "window.go('islamic')"
    });
  }

  // 4. Goal progress
  const lowGoals = store.goals.filter((g) => g.saved / g.target < 0.5);
  if (lowGoals.length > 0) {
    insights.push({
      icon: '🎯',
      bg: '#E0F5F7',
      fg: '#0B7285',
      title: 'লক্ষ্য পিছিয়ে আছে',
      body: `${bn(lowGoals.length)}টি লক্ষ্য ৫০%-এর নিচে। মাসিক সঞ্চয় বাড়ান।`,
      cta: 'আপডেট করুন',
      action: "window.go('goals')"
    });
  }

  // 5. Transaction count
  const activeTxs = txs.filter(t => !t.deleted);
  if (activeTxs.length < 5) {
    insights.push({
      icon: '📝',
      bg: '#F1F5F9',
      fg: '#475569',
      title: 'লেনদেন কম',
      body: 'নিয়মিত লেনদেন ট্র্যাক করুন। আরও নির্ভুল আর্থিক চিত্র পাবেন।',
      cta: 'যোগ করুন',
      action: "window.openAdd('expense')"
    });
  }

  // 6. Budget alert
  const budgets = store.budgets || [];
  let budgetAlerts = 0;
  for (const budget of budgets) {
    const spent = byCat[budget.category] || 0;
    if (spent > budget.amount) {
      budgetAlerts++;
    }
  }
  if (budgetAlerts > 0) {
    insights.push({
      icon: '⚠️',
      bg: '#FDECEA',
      fg: '#8B0000',
      title: 'বাজেট সতর্কতা',
      body: `${bn(budgetAlerts)}টি বিভাগে বাজেট অতিক্রম করেছে।`,
      cta: 'বাজেট দেখুন',
      action: "window.go('reports')"
    });
  }

  return insights.slice(0, 4);
}