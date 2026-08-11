// helpers/charts.js
import { bn } from './formatters.js';
import { PIE_COLORS } from '../constants/config.js';

/**
 * Render a sparkline chart
 * @param {string} elId - DOM element ID
 * @param {number[]} data - Data points
 * @param {string} color - Color for the sparkline
 */
export function renderSparkline(elId, data, color) {
  const el = document.getElementById(elId);
  if (!el) return;

  if (!data || data.length === 0) {
    el.innerHTML = '';
    return;
  }

  const mx = Math.max(...data, 1);
  const mn = Math.min(...data);

  el.innerHTML = data
    .map((v) => {
      const range = mx - mn || 1;
      const h = Math.max(3, Math.round(((v - mn) / range) * 100));
      const op = (0.2 + 0.8 * ((v - mn) / range)).toFixed(2);
      return `<div class="spk" style="height:${h}%;background:${color};opacity:${op}"></div>`;
    })
    .join('');
}

/**
 * Draw a pie chart on canvas
 * @param {string} canvasId - Canvas element ID
 * @param {number[]} data - Data values
 * @param {string[]} colors - Color array
 * @param {string[]} labels - Label array
 * @param {string} centerLabel - Label in center
 */
export function drawPie(canvasId, data, colors, labels, centerLabel) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const cx = 70;
  const cy = 70;
  const r = 54;

  // Clear canvas
  ctx.clearRect(0, 0, 140, 140);

  // If no data, show empty state
  const total = data.reduce((s, v) => s + Math.max(v, 0), 0);
  if (total === 0) {
    ctx.font = '13px Hind Siliguri, sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('কোন ডেটা নেই', cx, cy + 2);
    return;
  }

  let startAngle = -Math.PI / 2;

  data.forEach((val, i) => {
    if (val <= 0) return;

    const slice = (Math.max(val, 0) / total) * 2 * Math.PI;
    const endAngle = startAngle + slice;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, startAngle, endAngle);
    ctx.closePath();

    ctx.fillStyle = colors[i % colors.length] || '#CBD5E1';
    ctx.fill();

    startAngle = endAngle;
  });

  // Inner circle
  ctx.beginPath();
  ctx.arc(cx, cy, 28, 0, 2 * Math.PI);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  if (centerLabel) {
    ctx.font = 'bold 11px Hind Siliguri, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(centerLabel, cx, cy + 1);
  }
}

/**
 * Draw a progress ring
 * @param {string} elId - SVG element ID
 * @param {number} percent - Progress percentage (0-100)
 * @param {string} color - Color for the ring
 */
export function drawProgressRing(elId, percent, color = '#2D9E5F') {
  const el = document.getElementById(elId);
  if (!el) return;

  const circumference = 2 * Math.PI * 31;
  const offset = Math.round(((100 - Math.min(100, Math.max(0, percent))) / 100) * circumference);

  el.style.strokeDashoffset = offset;
  el.style.stroke = color;
}

/**
 * Generate chart data for monthly overview
 * @param {Object[]} transactions - Array of transactions
 * @param {number} months - Number of months to include
 * @returns {Object}
 */
export function generateMonthlyChartData(transactions, months = 6) {
  const now = new Date();
  const labels = [];
  const incomeData = [];
  const expenseData = [];

  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthKey = date.toISOString().slice(0, 7);
    const monthName = date.toLocaleString('bn-BD', { month: 'short' });

    labels.push(monthName);

    let income = 0;
    let expense = 0;

    for (const tx of transactions) {
      if (tx.deleted) continue;
      if (tx.date && tx.date.startsWith(monthKey)) {
        if (tx.type === 'income') income += tx.amount;
        else if (tx.type === 'expense') expense += tx.amount;
      }
    }

    incomeData.push(income);
    expenseData.push(expense);
  }

  return { labels, income: incomeData, expense: expenseData };
}

/**
 * Generate category breakdown data
 * @param {Object[]} transactions - Array of transactions
 * @param {string} type - 'expense' or 'income'
 * @returns {Object[]}
 */
export function generateCategoryData(transactions, type = 'expense') {
  const categoryMap = new Map();

  for (const tx of transactions) {
    if (tx.deleted) continue;
    if (tx.type === type) {
      const current = categoryMap.get(tx.category) || 0;
      categoryMap.set(tx.category, current + tx.amount);
    }
  }

  return Array.from(categoryMap.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

/**
 * Generate cash flow data
 * @param {Object[]} transactions - Array of transactions
 * @param {number} days - Number of days
 * @returns {Object}
 */
export function generateCashFlowData(transactions, days = 30) {
  const now = new Date();
  const labels = [];
  const data = [];

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().slice(0, 10);
    const dayName = date.toLocaleString('bn-BD', { weekday: 'short' });

    labels.push(dayName);

    let dailyIncome = 0;
    let dailyExpense = 0;

    for (const tx of transactions) {
      if (tx.deleted) continue;
      if (tx.date === dateStr) {
        if (tx.type === 'income' || tx.type === 'debt_collected') {
          dailyIncome += tx.amount;
        } else if (tx.type === 'expense' || tx.type === 'debt_given' || tx.type === 'debt_repaid') {
          dailyExpense += tx.amount;
        }
      }
    }

    data.push({ date: dateStr, income: dailyIncome, expense: dailyExpense });
  }

  return { labels, data };
}

/**
 * Generate net worth trend data
 * @param {Object[]} transactions - Array of transactions
 * @param {Object[]} assets - Array of assets
 * @param {Object[]} liabilities - Array of liabilities
 * @param {number} months - Number of months
 * @returns {Object}
 */
export function generateNetWorthTrend(transactions, assets, liabilities, months = 12) {
  const now = new Date();
  const labels = [];
  const data = [];

  const totalAssets = assets.reduce((s, a) => s + (a.value || 0), 0);
  const totalLiabilities = liabilities.reduce((s, a) => s + (a.value || 0), 0);

  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthKey = date.toISOString().slice(0, 7);
    const monthName = date.toLocaleString('bn-BD', { month: 'short' });

    labels.push(monthName);

    let income = 0;
    let expense = 0;

    for (const tx of transactions) {
      if (tx.deleted) continue;
      if (tx.date && tx.date.startsWith(monthKey)) {
        if (tx.type === 'income') income += tx.amount;
        else if (tx.type === 'expense') expense += tx.amount;
      }
    }

    const netWorth = totalAssets - totalLiabilities + income - expense;
    data.push(netWorth);
  }

  return { labels, data };
}