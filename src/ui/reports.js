// ui/reports.js
import store from '../data/store.js';
import { drawPie } from '../helpers/charts.js';
import { bn, fmtFull, fmtDate, escapeHtml } from '../helpers/formatters.js';
import { getCategoryIcon, getCategoryName } from '../constants/categories.js';
import { PIE_COLORS } from '../constants/config.js';
import { TRANSACTION_TYPES } from '../constants/config.js';

// ─── State ──────────────────────────────────────────────────

let reportMode = 'month';
let selectedPie = -1;

// ─── DOM Cache ──────────────────────────────────────────────

const DOM_CACHE = new Map();

function getElement(id) {
  if (!DOM_CACHE.has(id)) {
    DOM_CACHE.set(id, document.getElementById(id));
  }
  return DOM_CACHE.get(id);
}

// ─── Dashboard Calculation ──────────────────────────────────

function calculateReportData() {
  const txs = store.transactions || [];

  let income = 0;
  let expense = 0;
  let donation = 0;
  const categoryMap = new Map();
  const monthMap = new Map();

  for (const tx of txs) {
    if (tx.deleted) continue;
    const amt = Number(tx.amount) || 0;

    // Totals
    if (tx.type === TRANSACTION_TYPES.INCOME || tx.type === TRANSACTION_TYPES.DEBT_COLLECTED) {
      income += amt;
    } else if (tx.type === TRANSACTION_TYPES.EXPENSE || tx.type === TRANSACTION_TYPES.DEBT_GIVEN || tx.type === TRANSACTION_TYPES.DEBT_REPAID) {
      expense += amt;
      categoryMap.set(tx.category, (categoryMap.get(tx.category) || 0) + amt);
    } else if (tx.type === TRANSACTION_TYPES.DONATION) {
      donation += amt;
    }

    // Monthly
    const monthKey = String(tx.date || '').slice(0, 7);
    if (monthKey) {
      if (!monthMap.has(monthKey)) {
        monthMap.set(monthKey, { income: 0, expense: 0, donation: 0 });
      }
      const month = monthMap.get(monthKey);
      if (tx.type === TRANSACTION_TYPES.INCOME || tx.type === TRANSACTION_TYPES.DEBT_COLLECTED) {
        month.income += amt;
      } else if (tx.type === TRANSACTION_TYPES.EXPENSE || tx.type === TRANSACTION_TYPES.DEBT_GIVEN || tx.type === TRANSACTION_TYPES.DEBT_REPAID) {
        month.expense += amt;
      } else if (tx.type === TRANSACTION_TYPES.DONATION) {
        month.donation += amt;
      }
    }
  }

  const saving = Math.max(0, income - expense);
  const saveRate = income > 0 ? Math.round((saving / income) * 100) : 0;

  return {
    txs,
    income,
    expense,
    donation,
    saving,
    saveRate,
    categoryMap,
    monthMap
  };
}

// ─── Pie Data ──────────────────────────────────────────────

function buildPieData(categoryMap) {
  const total = [...categoryMap.values()].reduce((a, b) => a + b, 0);

  return [...categoryMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, amount]) => ({
      name: getCategoryName(name) || name,
      amt: amount,
      pct: total > 0 ? Math.round((amount / total) * 100) : 0
    }));
}

// ─── Monthly Chart Data ─────────────────────────────────────

function buildMonthlyChart(monthMap) {
  const keys = [...monthMap.keys()].sort();

  return {
    lbl: keys.map(k => k.slice(5)),
    inc: keys.map(k => monthMap.get(k).income),
    exp: keys.map(k => monthMap.get(k).expense)
  };
}

// ─── Budget Builder ─────────────────────────────────────────

function buildBudgetData(categoryMap) {
  const DEFAULT_BUDGETS = {
    'grocery': 7000,
    'food': 4000,
    'transport': 2000,
    'health': 2000,
    'clothing': 3000,
    'utility': 3000,
    'rent': 12000
  };

  return [...categoryMap.entries()].map(([name, spent]) => {
    const categoryName = getCategoryName(name) || name;
    const budget = DEFAULT_BUDGETS[name] || Math.ceil(spent * 1.2);
    return {
      name: categoryName,
      id: name,
      spent,
      budget,
      percent: Math.round((spent / budget) * 100),
      over: spent > budget
    };
  });
}

// ─── Report Chart ──────────────────────────────────────────

function drawReportChart(mode, data) {
  const titleEl = getElement('rpt-title');
  if (titleEl) {
    const titles = {
      month: 'মাসিক আয় ও ব্যয়',
      cat: 'বিভাগ অনুযায়ী ব্যয়',
      save: 'মাসিক সঞ্চয়'
    };
    titleEl.textContent = titles[mode] || 'আর্থিক বিশ্লেষণ';
  }

  const chartContainer = getElement('rpt-chart');
  const legendContainer = getElement('rpt-legend');
  if (!chartContainer) return;

  if (mode === 'month') {
    const chart = buildMonthlyChart(data.monthMap);
    const max = Math.max(...chart.inc, ...chart.exp, 1);

    chartContainer.innerHTML = chart.lbl.map((m, i) => `
      <div class="bc" data-rpt="${i}">
        <div class="bc-bars">
          <div class="bc-bar" style="height:${Math.round((chart.inc[i] / max) * 100)}%;background:var(--g5)"></div>
          <div class="bc-bar" style="height:${Math.round((chart.exp[i] / max) * 100)}%;background:var(--red)"></div>
        </div>
        <div class="bc-lbl">${m}</div>
      </div>
    `).join('');

    if (legendContainer) {
      legendContainer.innerHTML = `
        <div class="leg-item">
          <div class="leg-dot" style="background:var(--g5)"></div>
          আয়
        </div>
        <div class="leg-item">
          <div class="leg-dot" style="background:var(--red)"></div>
          ব্যয়
        </div>
      `;
    }
  } else if (mode === 'cat') {
    const pie = buildPieData(data.categoryMap);
    const max = Math.max(...pie.map(p => p.amt), 1);

    chartContainer.innerHTML = pie.map((p, i) => `
      <div class="bc">
        <div class="bc-bars">
          <div class="bc-bar" style="height:${Math.round((p.amt / max) * 100)}%;background:${PIE_COLORS[i % PIE_COLORS.length]}"></div>
        </div>
        <div class="bc-lbl">${escapeHtml(p.name)}</div>
      </div>
    `).join('');

    if (legendContainer) {
      legendContainer.innerHTML = '';
    }
  } else {
    // Savings mode
    const chart = buildMonthlyChart(data.monthMap);
    const saves = chart.inc.map((v, i) => Math.max(0, v - chart.exp[i]));
    const max = Math.max(...saves, 1);

    chartContainer.innerHTML = chart.lbl.map((m, i) => `
      <div class="bc">
        <div class="bc-bars">
          <div class="bc-bar" style="height:${Math.round((saves[i] / max) * 100)}%;background:var(--gold-medium)"></div>
        </div>
        <div class="bc-lbl">${m}</div>
      </div>
    `).join('');

    if (legendContainer) {
      legendContainer.innerHTML = `
        <div class="leg-item">
          <div class="leg-dot" style="background:var(--gold-medium)"></div>
          সঞ্চয়
        </div>
      `;
    }
  }
}

// ─── Pie Chart ─────────────────────────────────────────────

function drawPieChart(data) {
  const pie = buildPieData(data.categoryMap);

  drawPie(
    'pie-cv',
    pie.map(p => p.amt),
    PIE_COLORS,
    pie.map(p => p.name),
    'ব্যয়\nবিভাগ'
  );

  const legendContainer = getElement('pie-leg');
  if (!legendContainer) return;

  if (!pie.length) {
    legendContainer.innerHTML = `
      <div class="pie-row" style="justify-content:center;color:var(--n5);padding:8px;">
        কোন ব্যয়ের ডেটা নেই
      </div>
    `;
    return;
  }

  legendContainer.innerHTML = pie.map((p, i) => `
    <div class="pie-row" data-pie="${i}">
      <div class="pie-dot" style="background:${PIE_COLORS[i % PIE_COLORS.length]}"></div>
      <div class="pie-nm">${escapeHtml(p.name)}</div>
      <div>
        <div class="pie-pct">${bn(p.pct)}%</div>
        <div class="pie-amt">${fmtFull(p.amt)}</div>
      </div>
    </div>
  `).join('');
}

// ─── Budget UI ─────────────────────────────────────────────

function drawBudget(data) {
  const budgets = buildBudgetData(data.categoryMap);
  const container = getElement('budget-list');
  if (!container) return;

  if (!budgets.length) {
    container.innerHTML = `
      <div class="empty" style="padding:20px;">
        <div class="eico">📊</div>
        <h3>কোন বাজেট ডেটা নেই</h3>
        <p>ব্যয় যোগ করলে এখানে দেখাবে</p>
      </div>
    `;
    return;
  }

  container.innerHTML = budgets.map((b, index) => {
    const color = PIE_COLORS[index % PIE_COLORS.length];
    const pct = Math.min(100, b.percent);

    return `
      <div class="bitem">
        <div class="brow">
          <div class="bnm">${escapeHtml(b.name)}</div>
          <div class="bamt">${fmtFull(b.spent)} / ${fmtFull(b.budget)}</div>
        </div>
        <div class="pbar">
          <div class="pfill" style="width:${pct}%;background:${b.over ? 'var(--red)' : color}"></div>
        </div>
        <div class="bfoot">
          <span>${bn(b.percent)}%</span>
          <span style="color:${b.over ? 'var(--red)' : 'var(--g6)'}">
            ${b.over ? `⚠ ${fmtFull(b.spent - b.budget)} বেশি` : `✓ ${fmtFull(b.budget - b.spent)} বাকি`}
          </span>
        </div>
      </div>
    `;
  }).join('');
}

// ─── Monthly Table ──────────────────────────────────────────

function drawMonthlyTable(data) {
  const months = [...data.monthMap.entries()].sort();
  const container = getElement('monthly-tbl');
  if (!container) return;

  let totalIncome = 0;
  let totalExpense = 0;

  const rows = months.map(([month, value]) => {
    totalIncome += value.income;
    totalExpense += value.expense;
    const saving = value.income - value.expense;

    return `
      <div class="sumtbl-row">
        <div>${escapeHtml(month)}</div>
        <div style="text-align:right;color:var(--g6);font-weight:600;">+${fmtFull(value.income)}</div>
        <div style="text-align:right;color:var(--red);font-weight:600;">−${fmtFull(value.expense)}</div>
        <div style="text-align:right;font-weight:700;color:${saving >= 0 ? 'var(--g6)' : 'var(--red)'}">
          ${saving >= 0 ? '+' : '−'}${fmtFull(Math.abs(saving))}
        </div>
      </div>
    `;
  });

  rows.push(`
    <div class="sumtbl-row" style="background:var(--g0);font-weight:700;border-top:2px solid var(--n2);">
      <div>মোট</div>
      <div style="text-align:right;color:var(--g6);">+${fmtFull(totalIncome)}</div>
      <div style="text-align:right;color:var(--red);">−${fmtFull(totalExpense)}</div>
      <div style="text-align:right;color:var(--g6);">${fmtFull(totalIncome - totalExpense)}</div>
    </div>
  `);

  container.innerHTML = rows.join('');
}

// ─── Donation Report ────────────────────────────────────────

function drawDonationReport(data) {
  const donations = data.txs.filter(tx => tx.type === TRANSACTION_TYPES.DONATION);
  const container = getElement('don-rpt');
  if (!container) return;

  const total = donations.reduce((s, t) => s + (Number(t.amount) || 0), 0);

  const html = [];

  html.push(`
    <div class="cli" style="background:var(--teal-light)">
      <div class="cli-body">
        <div class="cli-nm">মোট দান</div>
      </div>
      <div class="cli-amt" style="color:var(--teal);font-size:17px;">
        ${fmtFull(total)}
      </div>
    </div>
  `);

  if (!donations.length) {
    html.push(`
      <div class="empty" style="padding:20px;">
        <div class="eico">🤲</div>
        <h3>কোন দান নেই</h3>
        <p>দান যোগ করলে এখানে দেখাবে</p>
      </div>
    `);
  } else {
    for (const tx of donations.slice(0, 20)) {
      const icon = getCategoryIcon(tx.category) || '🤲';
      html.push(`
        <div class="cli">
          <div class="cli-ico" style="background:var(--teal-light)">
            ${icon}
          </div>
          <div class="cli-body">
            <div class="cli-nm">${escapeHtml(tx.description || 'দান')}</div>
            <div class="cli-sub">${escapeHtml(getCategoryName(tx.category) || tx.category)} • ${fmtDate(tx.date)}</div>
          </div>
          <div class="cli-amt" style="color:var(--teal)">${fmtFull(tx.amount)}</div>
        </div>
      `);
    }
  }

  container.innerHTML = html.join('');
}

// ─── Donut Statistics ───────────────────────────────────────

function updateDonuts(data) {
  const saveEl = getElement('d-sv');
  if (saveEl) {
    saveEl.textContent = bn(data.saveRate) + '%';
  }
}

// ─── Event Binding ──────────────────────────────────────────

let reportsBound = false;

function bindReportEvents() {
  if (reportsBound) return;
  reportsBound = true;

  // Report tabs
  document.querySelectorAll('#s-reports .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const mode = tab.dataset.mode;
      if (mode) {
        reportMode = mode;
        document.querySelectorAll('#s-reports .tab').forEach(t => t.classList.remove('on'));
        tab.classList.add('on');
        renderReports();
      }
    });
  });

  // Monthly chart click
  document.addEventListener('click', (event) => {
    const chart = event.target.closest('.bc[data-rpt]');
    if (chart) {
      const data = calculateReportData();
      const monthly = buildMonthlyChart(data.monthMap);
      const index = Number(chart.dataset.rpt);

      if (!isNaN(index) && index < monthly.lbl.length) {
        const saving = monthly.inc[index] - monthly.exp[index];
        const tip = getElement('rpt-tip');
        if (tip) {
          tip.style.display = 'block';
          tip.textContent = `📅 ${monthly.lbl[index]} — আয় ${fmtFull(monthly.inc[index])} | ব্যয় ${fmtFull(monthly.exp[index])} | সঞ্চয় ${fmtFull(saving)}`;
          clearTimeout(tip._timer);
          tip._timer = setTimeout(() => { tip.style.display = 'none'; }, 3500);
        }
      }
      return;
    }

    // Pie legend click
    const pieRow = event.target.closest('.pie-row');
    if (pieRow) {
      selectedPie = Number(pieRow.dataset.pie);
      const data = calculateReportData();
      const pieData = buildPieData(data.categoryMap);
      const p = pieData[selectedPie];
      const tip = getElement('pie-tip');
      if (tip && p) {
        tip.style.display = 'block';
        tip.textContent = `${p.name} : ${bn(p.pct)}% (${fmtFull(p.amt)})`;
        clearTimeout(tip._timer);
        tip._timer = setTimeout(() => { tip.style.display = 'none'; }, 3000);
      }
    }
  });
}

// ─── Main Render ────────────────────────────────────────────

export function renderReports() {
  const data = calculateReportData();

  drawReportChart(reportMode, data);
  drawPieChart(data);
  drawBudget(data);
  drawMonthlyTable(data);
  drawDonationReport(data);
  updateDonuts(data);
  bindReportEvents();
}

// ─── Refresh API ────────────────────────────────────────────

export function refreshReports() {
  renderReports();
}

// ─── Subscribe to store changes ─────────────────────────────

store.subscribe(() => {
  const reportsScreen = document.getElementById('s-reports');
  if (reportsScreen && reportsScreen.classList.contains('active')) {
    renderReports();
  }
});

// ─── Global exports ─────────────────────────────────────────

window.switchRpt = (mode, el) => {
  if (el) {
    document.querySelectorAll('#s-reports .tab').forEach(t => t.classList.remove('on'));
    el.classList.add('on');
  }
  reportMode = mode || 'month';
  renderReports();
};

console.info('✓ reports.js loaded');