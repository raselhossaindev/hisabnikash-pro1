// ui/ledger.js
import store from '../data/store.js';
import { txCard, groupTransactionsByDate, calculateGroupSummary } from '../components/tx-card.js';
import { fmtFull, bn, fmtDate, escapeHtml } from '../helpers/formatters.js';
import { openDet } from './modals.js';
import { haptic } from '../utils/effects.js';
import { TRANSACTION_TYPES } from '../constants/config.js';

// ─── State ──────────────────────────────────────────────────

let currentFilter = 'all';
let searchQuery = '';
let dateRange = { start: null, end: null };

// ─── DOM Cache ──────────────────────────────────────────────

const DOM_CACHE = new Map();

function getElement(id) {
  if (!DOM_CACHE.has(id)) {
    DOM_CACHE.set(id, document.getElementById(id));
  }
  return DOM_CACHE.get(id);
}

// ─── Filter API ─────────────────────────────────────────────

export function setFilter(filterName, button) {
  currentFilter = filterName || 'all';

  document.querySelectorAll('.fchip').forEach(chip => chip.classList.remove('on'));

  if (button) {
    button.classList.add('on');
  } else {
    document.querySelectorAll('.fchip').forEach(chip => {
      if (chip.dataset.filter === currentFilter) {
        chip.classList.add('on');
      }
    });
  }

  renderLedger();
}

export function setSearch(query) {
  searchQuery = (query || '').trim();
  renderLedger();
}

export function setDateRange(start, end) {
  dateRange.start = start;
  dateRange.end = end;
  renderLedger();
}

// ─── Filter Transactions ────────────────────────────────────

function getFilteredTransactions() {
  let list = [...(store.transactions || [])].filter(t => !t.deleted);

  // Sort by date (newest first)
  list.sort((a, b) => {
    const dateA = a.date || '';
    const dateB = b.date || '';
    return dateB.localeCompare(dateA);
  });

  // Apply filter
  if (currentFilter !== 'all') {
    list = list.filter(tx =>
      tx.type === currentFilter ||
      tx.category === currentFilter
    );
  }

  // Apply search
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    list = list.filter(tx =>
      (tx.description || '').toLowerCase().includes(q) ||
      (tx.category || '').toLowerCase().includes(q) ||
      (tx.note || '').toLowerCase().includes(q)
    );
  }

  // Apply date range
  if (dateRange.start) {
    list = list.filter(tx => tx.date >= dateRange.start);
  }
  if (dateRange.end) {
    list = list.filter(tx => tx.date <= dateRange.end);
  }

  return list;
}

// ─── Statistics ─────────────────────────────────────────────

function calculateStats(list) {
  let income = 0;
  let expense = 0;
  let donation = 0;

  for (const tx of list) {
    if (tx.type === TRANSACTION_TYPES.INCOME || tx.type === TRANSACTION_TYPES.DEBT_COLLECTED) {
      income += Number(tx.amount) || 0;
    } else if (tx.type === TRANSACTION_TYPES.EXPENSE || tx.type === TRANSACTION_TYPES.DEBT_GIVEN || tx.type === TRANSACTION_TYPES.DEBT_REPAID) {
      expense += Number(tx.amount) || 0;
    } else if (tx.type === TRANSACTION_TYPES.DONATION) {
      donation += Number(tx.amount) || 0;
    }
  }

  return {
    income,
    expense,
    donation,
    balance: income - expense - donation
  };
}

// ─── Render Functions ──────────────────────────────────────

function renderEmptyState() {
  const container = getElement('ldg-list');
  if (!container) return;

  container.innerHTML = `
    <div class="clist" style="margin:0 16px">
      <div class="empty">
        <div class="eico">🔍</div>
        <h3>কিছু পাওয়া যায়নি</h3>
        <p>অন্য ফিল্টার বা সার্চ ব্যবহার করুন</p>
      </div>
    </div>
  `;
}

function renderGroups(groups) {
  const container = getElement('ldg-list');
  if (!container) return;

  if (groups.size === 0) {
    renderEmptyState();
    return;
  }

  const html = [];

  for (const [date, txs] of groups) {
    const summary = calculateGroupSummary(txs);
    const dateDisplay = date ? fmtDate(date) : 'তারিখ নেই';

    html.push(`
      <div class="tx-grp">
        <div class="tx-grp-hdr">
          <span class="tx-grp-date">${escapeHtml(dateDisplay)}</span>
          <span class="tx-grp-sum">
            ${summary.income ? `আয় ${fmtFull(summary.income)}` : ''}
            ${summary.expense ? ` ব্যয় ${fmtFull(summary.expense)}` : ''}
            ${summary.donation ? ` দান ${fmtFull(summary.donation)}` : ''}
          </span>
        </div>
        ${txs.map(tx => txCard(tx)).join('')}
      </div>
    `);
  }

  container.innerHTML = html.join('');
}

function renderSummary(stats, count) {
  const incomeEl = getElement('ls-i');
  const expenseEl = getElement('ls-e');
  const balanceEl = getElement('ls-b');
  const countEl = getElement('ldg-count');

  if (incomeEl) incomeEl.textContent = fmtFull(stats.income);
  if (expenseEl) expenseEl.textContent = fmtFull(stats.expense);

  if (balanceEl) {
    const balance = stats.balance;
    balanceEl.textContent = (balance >= 0 ? '+' : '−') + fmtFull(Math.abs(balance));
    balanceEl.style.color = balance >= 0 ? 'var(--g6)' : 'var(--red)';
  }

  if (countEl) {
    countEl.textContent = `${bn(count)}টি রেকর্ড`;
  }
}

// ─── Event Binding ──────────────────────────────────────────

let eventsBound = false;

function bindLedgerEvents() {
  if (eventsBound) return;
  eventsBound = true;

  const list = getElement('ldg-list');
  if (!list) return;

  list.addEventListener('click', (event) => {
    const item = event.target.closest('.tx-item');
    if (!item) return;

    const id = Number(item.dataset.id);
    if (isNaN(id)) return;

    haptic('tap');
    openDet(id);
  });

  // Search input
  const searchInput = document.getElementById('tx-srch');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      setSearch(e.target.value);
    });
  }

  // Filter chips
  document.querySelectorAll('.fchip').forEach(chip => {
    chip.addEventListener('click', () => {
      setFilter(chip.dataset.filter, chip);
    });
  });
}

// ─── Main Render ────────────────────────────────────────────

export function renderLedger() {
  const list = getFilteredTransactions();
  const stats = calculateStats(list);
  const count = list.length;

  renderSummary(stats, count);

  if (count === 0) {
    renderEmptyState();
    return;
  }

  const groups = groupTransactionsByDate(list);
  renderGroups(groups);
  bindLedgerEvents();
}

// ─── Refresh API ────────────────────────────────────────────

export function refreshLedger() {
  renderLedger();
}

// ─── Reset Filters ──────────────────────────────────────────

export function resetLedger() {
  currentFilter = 'all';
  searchQuery = '';
  dateRange = { start: null, end: null };

  document.querySelectorAll('.fchip').forEach(chip => {
    chip.classList.remove('on');
    if (chip.dataset.filter === 'all') {
      chip.classList.add('on');
    }
  });

  const searchInput = document.getElementById('tx-srch');
  if (searchInput) {
    searchInput.value = '';
  }

  renderLedger();
}

// ─── Global Compatibility ──────────────────────────────────

window.setFilter = setFilter;
window.setSearch = setSearch;
window.resetLedger = resetLedger;

// ─── Subscribe to store changes ─────────────────────────────

store.subscribe(() => {
  const ledgerScreen = document.getElementById('s-ledger');
  if (ledgerScreen && ledgerScreen.classList.contains('active')) {
    renderLedger();
  }
});

console.info('✓ ledger.js loaded');