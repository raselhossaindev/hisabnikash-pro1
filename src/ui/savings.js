// ui/savings.js - Savings & Investment Module
import store from '../data/store.js';
import { fmtFull, bn, escapeHtml } from '../helpers/formatters.js';
import { toast } from '../utils/toast.js';
import { TRANSACTION_TYPES } from '../constants/config.js';

// ─── DOM Cache ──────────────────────────────────────────────

const DOM_CACHE = new Map();

function getElement(id) {
  if (!DOM_CACHE.has(id)) {
    DOM_CACHE.set(id, document.getElementById(id));
  }
  return DOM_CACHE.get(id);
}

// ─── Calculate Savings Data ────────────────────────────────

function calculateSavingsData() {
  const txs = store.transactions || [];
  const assets = store.assets || [];
  
  // Calculate total savings from transactions
  let totalIncome = 0;
  let totalExpense = 0;
  let totalDonation = 0;
  
  for (const tx of txs) {
    if (tx.deleted) continue;
    if (tx.type === TRANSACTION_TYPES.INCOME || tx.type === TRANSACTION_TYPES.DEBT_COLLECTED) {
      totalIncome += Number(tx.amount) || 0;
    } else if (tx.type === TRANSACTION_TYPES.EXPENSE || tx.type === TRANSACTION_TYPES.DEBT_GIVEN || tx.type === TRANSACTION_TYPES.DEBT_REPAID) {
      totalExpense += Number(tx.amount) || 0;
    } else if (tx.type === TRANSACTION_TYPES.DONATION) {
      totalDonation += Number(tx.amount) || 0;
    }
  }
  
  const totalSavings = Math.max(0, totalIncome - totalExpense);
  const savingsRate = totalIncome > 0 ? Math.round((totalSavings / totalIncome) * 100) : 0;
  
  // Calculate investments from assets
  const investments = assets.filter(a => 
    a.type === 'investment' || 
    a.type === 'fixed_deposit' || 
    a.type === 'stock' ||
    a.type === 'mutual_fund'
  );
  const totalInvestment = investments.reduce((s, a) => s + (Number(a.value) || 0), 0);
  
  // Calculate growth (mock data for demo - can be enhanced with actual data)
  const growthRate = totalInvestment > 0 ? Math.round((totalSavings / (totalInvestment || 1)) * 100) : 0;

  // Savings breakdown by account
  const savingsByAccount = {};
  for (const tx of txs) {
    if (tx.deleted) continue;
    if (tx.type === TRANSACTION_TYPES.INCOME || tx.type === TRANSACTION_TYPES.DEBT_COLLECTED) {
      const account = tx.accountId || 'cash';
      savingsByAccount[account] = (savingsByAccount[account] || 0) + tx.amount;
    }
  }
  
  return {
    totalSavings,
    savingsRate,
    totalInvestment,
    growthRate,
    investments,
    totalIncome,
    totalExpense,
    totalDonation,
    savingsByAccount
  };
}

// ─── Render Functions ──────────────────────────────────────

function renderSavingsHero(data) {
  const totalEl = getElement('savingsTotal');
  const rateEl = getElement('savingsRate');
  const investmentEl = getElement('investmentTotal');
  const growthEl = getElement('savingsGrowth');
  
  if (totalEl) totalEl.textContent = fmtFull(data.totalSavings);
  if (rateEl) rateEl.textContent = bn(data.savingsRate) + '%';
  if (investmentEl) investmentEl.textContent = fmtFull(data.totalInvestment);
  if (growthEl) growthEl.textContent = '+' + bn(data.growthRate) + '%';
}

function renderSavingsList(data) {
  const container = getElement('savings-list');
  if (!container) return;
  
  // Show savings breakdown
  const savingsItems = [
    { name: 'মোট আয়', value: data.totalIncome, color: 'var(--g6)', icon: '📈' },
    { name: 'মোট ব্যয়', value: data.totalExpense, color: 'var(--red)', icon: '📉' },
    { name: 'মোট দান', value: data.totalDonation, color: 'var(--teal)', icon: '🤲' },
    { name: 'মোট সঞ্চয়', value: data.totalSavings, color: 'var(--gold-medium)', icon: '💰' }
  ];
  
  container.innerHTML = savingsItems.map(item => `
    <div class="cli">
      <div class="cli-ico" style="background:${item.color}20">
        ${item.icon}
      </div>
      <div class="cli-body">
        <div class="cli-nm">${item.name}</div>
      </div>
      <div class="cli-amt" style="color:${item.color}">
        ${fmtFull(item.value)}
      </div>
    </div>
  `).join('');
}

function renderInvestmentList(data) {
  const container = getElement('investment-list');
  if (!container) return;
  
  if (!data.investments || data.investments.length === 0) {
    container.innerHTML = `
      <div class="empty">
        <div class="eico">📈</div>
        <h3>কোন বিনিয়োগ নেই</h3>
        <p>বিনিয়োগ যোগ করলে এখানে দেখাবে</p>
      </div>
    `;
    return;
  }
  
  container.innerHTML = data.investments.map(inv => `
    <div class="aitem">
      <div class="aico" style="background:${inv.color || 'var(--purple-light)'}">
        ${inv.icon || '📈'}
      </div>
      <div class="a-body">
        <div class="a-nm">${escapeHtml(inv.name)}</div>
        <div class="a-type">${escapeHtml(inv.type || 'বিনিয়োগ')}</div>
        <div class="a-bar">
          <div class="a-fill" style="width:100%;background:var(--purple);opacity:0.3;"></div>
        </div>
      </div>
      <div class="a-r">
        <div class="a-val" style="color:var(--purple)">${fmtFull(inv.value)}</div>
      </div>
    </div>
  `).join('');
}

function renderSavingsStats(data) {
  const container = getElement('savings-stats');
  if (!container) return;

  // Additional stats like monthly savings trend
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const date = new Date(now);
    date.setMonth(date.getMonth() - i);
    months.push(date.toISOString().slice(0, 7));
  }

  const monthlySavings = months.map(month => {
    const monthTxs = store.transactions.filter(t => 
      !t.deleted && 
      t.date && 
      t.date.startsWith(month)
    );
    
    let income = 0, expense = 0;
    for (const tx of monthTxs) {
      if (tx.type === TRANSACTION_TYPES.INCOME || tx.type === TRANSACTION_TYPES.DEBT_COLLECTED) {
        income += tx.amount;
      } else if (tx.type === TRANSACTION_TYPES.EXPENSE || tx.type === TRANSACTION_TYPES.DEBT_GIVEN || tx.type === TRANSACTION_TYPES.DEBT_REPAID) {
        expense += tx.amount;
      }
    }
    return Math.max(0, income - expense);
  });

  // Render mini chart
  const max = Math.max(...monthlySavings, 1);
  const chartContainer = getElement('savings-chart');
  if (chartContainer) {
    chartContainer.innerHTML = monthlySavings.map((v, i) => `
      <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;">
        <div style="width:100%;border-radius:2px 2px 0 0;background:var(--gold-medium);height:${Math.max(4, Math.round((v / max) * 60))}px;opacity:0.7;"></div>
        <div style="font-size:8px;color:var(--n5);">${months[i].slice(5)}</div>
      </div>
    `).join('');
  }
}

// ─── Main Render ────────────────────────────────────────────

export function renderSavings() {
  const data = calculateSavingsData();
  renderSavingsHero(data);
  renderSavingsList(data);
  renderInvestmentList(data);
  renderSavingsStats(data);
}

// ─── Refresh API ────────────────────────────────────────────

export function refreshSavings() {
  renderSavings();
}

// ─── Subscribe to store changes ─────────────────────────────

store.subscribe(() => {
  const savingsScreen = document.getElementById('s-savings');
  if (savingsScreen && savingsScreen.classList.contains('active')) {
    renderSavings();
  }
});

console.info('✓ savings.js loaded');