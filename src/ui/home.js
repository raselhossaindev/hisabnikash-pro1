// ui/home.js
import store from '../data/store.js';
import { bn, fmt, fmtFull, escapeHtml } from '../helpers/formatters.js';
import { calcZakatAmount } from '../helpers/zakat.js';
import { buildInsights } from '../helpers/insights.js';
import { renderSparkline } from '../helpers/charts.js';
import { txCard } from '../components/tx-card.js';
import { goalCard } from '../components/goal-card.js';
import { bindGoalEvents } from './goals.js';
import { openDet } from './modals.js';
import { toast } from '../utils/toast.js';
import { haptic, animateCount } from '../utils/effects.js';
import { MONTHS_BN, TRANSACTION_TYPES } from '../constants/config.js';

// ─── DOM Cache ───────────────────────────────────────────────

const DOM_CACHE = new Map();

function getElement(id) {
  if (!DOM_CACHE.has(id)) {
    DOM_CACHE.set(id, document.getElementById(id));
  }
  return DOM_CACHE.get(id);
}

// ─── Constants ──────────────────────────────────────────────

const CHART_DATA = Object.freeze({
  month: {
    lbl: ['জান', 'ফেব', 'মার', 'এপ্র', 'মে', 'জুন'],
    inc: [38000, 42000, 45000, 39000, 48000, 52000],
    exp: [28000, 31000, 29000, 33000, 27000, 31450]
  },
  week: {
    lbl: ['সো', 'মঙ্গ', 'বুধ', 'বৃহ', 'শুক্র', 'শনি', 'রবি'],
    inc: [0, 0, 2000, 0, 50000, 0, 0],
    exp: [1200, 800, 3500, 0, 12000, 2200, 700]
  }
});

// ─── Dashboard Data ──────────────────────────────────────────

let cachedData = null;
let dataVersion = 0;

function calculateDashboard() {
  const txs = store.transactions || [];
  const assets = store.assets || [];
  const liabs = store.liabilities || [];
  const goals = store.goals || [];
  const bills = store.bills || [];
  const notifs = store.notifications || [];

  let income = 0, expense = 0, donation = 0;

  for (const tx of txs) {
    if (tx.deleted) continue;
    if (tx.type === TRANSACTION_TYPES.INCOME || tx.type === TRANSACTION_TYPES.DEBT_COLLECTED) {
      income += Number(tx.amount) || 0;
    } else if (tx.type === TRANSACTION_TYPES.EXPENSE || tx.type === TRANSACTION_TYPES.DEBT_GIVEN || tx.type === TRANSACTION_TYPES.DEBT_REPAID) {
      expense += Number(tx.amount) || 0;
    } else if (tx.type === TRANSACTION_TYPES.DONATION) {
      donation += Number(tx.amount) || 0;
    }
  }

  const assetTotal = assets.reduce((s, a) => s + (Number(a.value) || 0), 0);
  const liabilityTotal = liabs.reduce((s, a) => s + (Number(a.value) || 0), 0);
  const netWorth = assetTotal - liabilityTotal;
  const saveRate = income > 0 ? Math.round(((income - expense) / income) * 100) : 0;

  return {
    txs: txs.filter(t => !t.deleted),
    assets,
    liabs,
    goals,
    bills,
    notifs,
    income,
    expense,
    donation,
    assetTotal,
    liabilityTotal,
    netWorth,
    saveRate
  };
}

function getDashboardData() {
  const newData = calculateDashboard();
  const newVersion = JSON.stringify(newData);
  if (newVersion !== dataVersion) {
    dataVersion = newVersion;
    cachedData = newData;
  }
  return cachedData || newData;
}

// ─── Render Functions ───────────────────────────────────────

function currentMonth() {
  const d = new Date();
  return MONTHS_BN[d.getMonth()] + ' ' + bn(d.getFullYear());
}

function animateWidth(element, width) {
  if (!element) return;
  requestAnimationFrame(() => {
    element.style.width = Math.min(100, Math.max(0, width)) + '%';
  });
}

function animateRing(element, score) {
  if (!element) return;
  const circumference = 2 * Math.PI * 31;
  requestAnimationFrame(() => {
    element.style.strokeDashoffset = Math.round((1 - Math.min(1, score / 100)) * circumference);
  });
}

function renderHero(data) {
  animateCount(getElement('hero-nw'), data.netWorth, v => fmtFull(v).replace('৳', ''));
  animateCount(getElement('h-inc'), data.income, v => '+' + fmtFull(v));
  animateCount(getElement('h-exp'), data.expense, v => '−' + fmtFull(v));
  animateCount(getElement('fc-assets'), data.assetTotal, fmt);
  animateCount(getElement('fc-liab'), data.liabilityTotal, fmt);
  animateCount(getElement('fc-save'), data.saveRate, v => bn(Math.round(v)) + '%');
  animateCount(getElement('fc-don'), data.donation, fmtFull);

  const month = currentMonth();
  const homeSub = getElement('home-sub');
  const heroDate = getElement('hero-date');

  if (homeSub) homeSub.textContent = month;
  if (heroDate) heroDate.textContent = month;

  // Update greeting based on time
  const greeting = getElement('heroGreeting');
  if (greeting) {
    const hour = new Date().getHours();
    if (hour < 12) greeting.textContent = 'সুপ্রভাত ☀️';
    else if (hour < 18) greeting.textContent = 'শুভ অপরাহ্ন 🌤️';
    else greeting.textContent = 'শুভ সন্ধ্যা 🌙';
  }
}

function renderHealthScore(data) {
  const ringNum = getElement('ring-num');
  const healthRing = getElement('health-ring');
  const hcBadge = getElement('hc-badge');
  const hcDesc = getElement('hc-desc');
  const hcMetrics = getElement('hc-metrics');
  const heroTipTxt = getElement('hero-tip-txt');

  if (!ringNum || !healthRing || !hcBadge || !hcDesc || !hcMetrics || !heroTipTxt) return;

  const score = Math.min(100, Math.max(10, Math.round(
    35 + data.saveRate * 0.5 + data.goals.length * 3 + (data.txs.length > 5 ? 10 : 0)
  )));

  ringNum.textContent = bn(Math.round(score));
  animateRing(healthRing, score);

  let badgeText, badgeBg, badgeColor;
  if (score >= 80) {
    badgeText = '✓ চমৎকার';
    badgeBg = 'var(--g1)';
    badgeColor = 'var(--g6)';
    hcDesc.textContent = `আপনার আর্থিক অবস্থা চমৎকার। সঞ্চয় ${bn(data.saveRate)}%।`;
  } else if (score >= 60) {
    badgeText = '✓ ভালো';
    badgeBg = 'var(--amber-light)';
    badgeColor = 'var(--amber)';
    hcDesc.textContent = 'আপনি ভালো অবস্থায় আছেন।';
  } else {
    badgeText = '⚠ উন্নতি করুন';
    badgeBg = 'var(--red-light)';
    badgeColor = 'var(--red)';
    hcDesc.textContent = 'ব্যয় নিয়ন্ত্রণের চেষ্টা করুন।';
  }

  hcBadge.textContent = badgeText;
  hcBadge.style.background = badgeBg;
  hcBadge.style.color = badgeColor;

  hcMetrics.innerHTML = `
    <div class="hcm"><div class="hcm-val" style="color:var(--g6)">${bn(data.saveRate)}%</div><div class="hcm-lbl">সঞ্চয়</div></div>
    <div class="hcm"><div class="hcm-val" style="color:var(--amber)">${bn(data.goals.length)}</div><div class="hcm-lbl">লক্ষ্য</div></div>
    <div class="hcm"><div class="hcm-val" style="color:var(--purple)">${bn(score)}</div><div class="hcm-lbl">স্কোর</div></div>
  `;

  heroTipTxt.textContent = data.saveRate >= 30 ?
    `চমৎকার! সঞ্চয়ের হার ${bn(data.saveRate)}%।` :
    `সঞ্চয়ের হার ${bn(data.saveRate)}%। আরও বাড়ানোর চেষ্টা করুন।`;
}

function renderInsights(data) {
  const insights = buildInsights(data.txs, data.income, data.expense, data.saveRate, store);
  const container = getElement('ins-row');
  if (!container) return;

  if (!insights || insights.length === 0) {
    container.innerHTML = `
      <div class="ins-card" style="background:var(--n1);color:var(--n6)">
        <div class="ins-icon">💡</div>
        <div class="ins-title">পরামর্শ</div>
        <div class="ins-body">আরও ডেটা যোগ করলে স্মার্ট পরামর্শ পাবেন।</div>
      </div>
    `;
    return;
  }

  container.innerHTML = insights.map(i => `
    <div class="ins-card" style="background:${i.bg};color:${i.fg}" data-action="${escapeHtml(i.action || '')}">
      <div class="ins-icon">${i.icon}</div>
      <div class="ins-title">${escapeHtml(i.title)}</div>
      <div class="ins-body">${escapeHtml(i.body)}</div>
      <div class="ins-cta">${escapeHtml(i.cta)} →</div>
    </div>
  `).join('');
}

function renderStatCards(data) {
  animateCount(getElement('sc-a'), data.assetTotal, fmt);
  animateCount(getElement('sc-l'), data.liabilityTotal, fmt);
  animateCount(getElement('sc-sv'), data.saveRate, v => bn(Math.round(v)) + '%');

  const svSub = getElement('sc-sv-sub');
  if (svSub) {
    svSub.textContent = fmtFull(Math.max(0, data.income - data.expense)) + ' সঞ্চিত';
  }

  animateWidth(getElement('sc-sv-bar'), Math.min(100, data.saveRate));

  animateCount(getElement('sc-dn'), data.donation, fmtFull);

  const dnPct = data.income > 0 ? Math.round((data.donation / data.income) * 100) : 0;
  animateCount(getElement('sc-dn-pct'), dnPct, v => bn(Math.round(v)));
  animateWidth(getElement('sc-dn-bar'), Math.min(100, dnPct * 3));

  renderSparkline('spk-a', [800000, 810000, 825000, 835000, 850000, data.assetTotal], 'var(--g5)');
  renderSparkline('spk-l', [90000, 85000, 82000, 79000, 77000, data.liabilityTotal], 'var(--red)');
}

function renderGoalsPreview(data) {
  const container = getElement('home-goals');
  if (!container) return;

  if (!data.goals || data.goals.length === 0) {
    container.innerHTML = `
      <div class="empty" style="padding:20px">
        <div class="eico">🎯</div>
        <h3>কোন লক্ষ্য নেই</h3>
        <p>নতুন লক্ষ্য যোগ করুন</p>
      </div>
    `;
    return;
  }

  container.innerHTML = data.goals.map((goal, index) => goalCard(goal, index)).join('');
  bindGoalEvents(container);
}

function renderBills(data) {
  const container = getElement('home-bills');
  if (!container) return;

  if (!data.bills || data.bills.length === 0) {
    container.innerHTML = `
      <div class="cli" style="justify-content:center;color:var(--n5);font-size:13px;padding:16px;">
        📭 কোন বিল নেই
      </div>
    `;
    return;
  }

  container.innerHTML = data.bills.map((bill, index) => `
    <div class="cli">
      <div class="cli-ico" style="background:${bill.urgent && !bill.paid ? 'var(--red-light)' : 'var(--n1)'}">
        ${bill.icon || '📄'}
      </div>
      <div class="cli-body">
        <div class="cli-nm">${escapeHtml(bill.name || 'বিল')}</div>
        <div class="cli-sub" style="color:${bill.paid ? 'var(--g6)' : bill.urgent ? 'var(--red)' : 'var(--n5)'}">
          ${bill.paid ? '✓ পরিশোধিত' : escapeHtml(bill.due || '')}
        </div>
      </div>
      <div class="cli-r">
        <div class="cli-amt" style="color:${bill.paid ? 'var(--g6)' : bill.urgent ? 'var(--red)' : 'var(--n8)'}">
          ${fmtFull(bill.amount)}
        </div>
        ${!bill.paid && bill.urgent ? `<button class="pay-chip" data-bill="${index}">পরিশোধ করুন</button>` : ''}
      </div>
    </div>
  `).join('');
}

function renderZakatBanner() {
  const assetTotal = store.assets.reduce((s, item) => s + (Number(item.value) || 0), 0);
  const liabilityTotal = store.liabilities.reduce((s, item) => s + (Number(item.value) || 0), 0);
  const zakat = calcZakatAmount(assetTotal, 0, 0, 0, 0, 0, liabilityTotal);

  const el = getElement('home-zk-amt');
  if (el) el.textContent = fmtFull(zakat);
}

function renderMiniChart() {
  const modeEl = document.querySelector('#s-home .tab.on');
  const mode = modeEl?.dataset?.mode || 'month';
  const chart = CHART_DATA[mode];
  if (!chart) return;

  const max = Math.max(...chart.inc, ...chart.exp, 1);
  const container = getElement('mini-chart');
  if (!container) return;

  container.innerHTML = chart.lbl.map((label, index) => {
    const incomeHeight = Math.round((chart.inc[index] / max) * 100);
    const expenseHeight = Math.round((chart.exp[index] / max) * 100);
    const savingHeight = Math.max(0, incomeHeight - expenseHeight);

    return `
      <div class="bc" data-index="${index}" data-mode="${mode}">
        <div class="bc-bars">
          <div class="bc-bar" style="height:${incomeHeight}%;background:var(--g5);opacity:.85;"></div>
          <div class="bc-bar" style="height:${expenseHeight}%;background:var(--red);opacity:.8;"></div>
          <div class="bc-bar" style="height:${savingHeight}%;background:var(--gold-medium);opacity:.9;"></div>
        </div>
        <div class="bc-lbl">${label}</div>
      </div>
    `;
  }).join('');
}

function renderRecentTransactions(data) {
  const container = getElement('home-tx');
  if (!container) return;

  const txs = data.txs.slice(0, 6);
  if (!txs || txs.length === 0) {
    container.innerHTML = `
      <div class="clist">
        <div class="empty">
          <div class="eico">📭</div>
          <h3>কোনো লেনদেন নেই</h3>
          <p>+ বোতামে চাপ দিন</p>
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = `<div class="tx-grp">${txs.map(tx => txCard(tx)).join('')}</div>`;
}

// ─── Event Binding ──────────────────────────────────────────

let eventsBound = false;

function bindHomeEvents() {
  if (eventsBound) return;
  eventsBound = true;

  // Transaction click
  document.addEventListener('click', (event) => {
    const tx = event.target.closest('.tx-item');
    if (tx) {
      haptic('tap');
      const id = Number(tx.dataset.id);
      if (!isNaN(id)) openDet(id);
      return;
    }

    // Mini chart click
    const chart = event.target.closest('.bc');
    if (chart) {
      haptic('tap');
      const mode = chart.dataset.mode;
      const index = Number(chart.dataset.index);
      const cd = CHART_DATA[mode];
      if (!cd || isNaN(index)) return;

      const saving = cd.inc[index] - cd.exp[index];
      const tip = getElement('mini-tip');
      if (tip) {
        tip.style.display = 'block';
        tip.textContent = `📅 ${cd.lbl[index]} — আয়: ${fmtFull(cd.inc[index])} | ব্যয়: ${fmtFull(cd.exp[index])} | সঞ্চয়: ${saving >= 0 ? '+' : '−'}${fmtFull(Math.abs(saving))}`;
        clearTimeout(tip._timer);
        tip._timer = setTimeout(() => { tip.style.display = 'none'; }, 3500);
      }
      return;
    }

    // Insight card click
    const card = event.target.closest('.ins-card');
    if (card) {
      const action = card.dataset.action;
      if (action) {
        try {
          const fn = new Function(action);
          fn();
        } catch (e) {
          console.warn('Failed to execute insight action:', action);
        }
      }
      return;
    }

    // Bill payment
    const payBtn = event.target.closest('.pay-chip');
    if (payBtn) {
      haptic('success');
      const index = Number(payBtn.dataset.bill);
      if (!isNaN(index)) payBill(index);
    }
  });

  // Tab switching
  document.querySelectorAll('#s-home .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#s-home .tab').forEach(t => t.classList.remove('on'));
      tab.classList.add('on');
      renderMiniChart();
    });
  });
}

function payBill(index) {
  const bills = store.bills || [];
  const bill = bills[index];
  if (!bill || bill.paid) return;

  store.addTransaction({
    type: TRANSACTION_TYPES.EXPENSE,
    amount: Number(bill.amount) || 0,
    category: 'utility',
    date: new Date().toISOString().slice(0, 10),
    description: bill.name || 'বিল পরিশোধ',
    note: 'বিল পরিশোধ',
    halal: true
  });

  bill.paid = true;
  bill.urgent = false;
  store.bills = bills;
  store.save();

  toast(`✓ ${bill.name || 'বিল'} পরিশোধিত হয়েছে`, 'ok');
  renderHome();
}

// ─── Main Render ────────────────────────────────────────────

export function renderHome() {
  const data = getDashboardData();

  renderHero(data);
  renderHealthScore(data);
  renderInsights(data);
  renderStatCards(data);
  renderGoalsPreview(data);
  renderBills(data);
  renderZakatBanner();
  renderMiniChart();
  renderRecentTransactions(data);
  bindHomeEvents();

  // Update notification dot
  const dot = getElement('ndot');
  if (dot) {
    const hasUnread = data.notifs && data.notifs.some(n => n.unread);
    dot.style.display = hasUnread ? 'block' : 'none';
  }
}

// ─── Subscribe to store changes ─────────────────────────────

store.subscribe(() => {
  const homeScreen = document.getElementById('s-home');
  if (homeScreen && homeScreen.classList.contains('active')) {
    renderHome();
  }
});

console.info('✓ home.js loaded');