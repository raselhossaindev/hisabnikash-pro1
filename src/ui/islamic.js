// ui/islamic.js
import store from '../data/store.js';
import { fmtFull, bn, parseBn, fmtDate, escapeHtml } from '../helpers/formatters.js';
import { calcZakatAmount, calculateZakatDetailed, calculateNisab } from '../helpers/zakat.js';
import { fetchNisabValues, updateNisabUI } from '../helpers/nisab.js';
import { getCurrentHijriDate, formatHijriDate, getHijriYear } from '../helpers/hijri.js';
import { getCategoryIcon } from '../constants/categories.js';
import { toast } from '../utils/toast.js';
import { haptic } from '../utils/effects.js';
import { TRANSACTION_TYPES } from '../constants/config.js';

// ─── DOM Cache ──────────────────────────────────────────────

const DOM_CACHE = new Map();

function getElement(id) {
  if (!DOM_CACHE.has(id)) {
    DOM_CACHE.set(id, document.getElementById(id));
  }
  return DOM_CACHE.get(id);
}

// ─── State ──────────────────────────────────────────────────

let nisabValues = null;

// ─── Zakat Calculation ─────────────────────────────────────

function calcZakatFromUI() {
  const cash = parseFloat(getElement('zc-cash')?.value) || 0;
  const bank = parseFloat(getElement('zc-bank')?.value) || 0;
  const gold = parseFloat(getElement('zc-gold')?.value) || 0;
  const silver = parseFloat(getElement('zc-silver')?.value) || 0;
  const inv = parseFloat(getElement('zc-inv')?.value) || 0;
  const biz = parseFloat(getElement('zc-biz')?.value) || 0;
  const debt = parseFloat(getElement('zc-debt')?.value) || 0;

  const total = Math.max(0, cash + bank + gold + silver + inv + biz - debt);
  
  const nisabAmount = nisabValues?.nisabGold || 112000;
  const due = calcZakatAmount(cash, bank, gold, silver, inv, biz, debt, nisabAmount);

  const totalEl = getElement('zc-total');
  const eligEl = getElement('zc-elig');
  const dueEl = getElement('zc-due');

  if (totalEl) totalEl.textContent = fmtFull(total);

  if (eligEl) {
    const isEligible = total >= nisabAmount;
    eligEl.textContent = isEligible ? '✓ হ্যাঁ' : '✗ না';
    eligEl.className = 'zc-v ' + (isEligible ? 'yes' : 'no');
  }

  if (dueEl) dueEl.textContent = fmtFull(due);

  // Update home banner if exists
  const hza = getElement('home-zk-amt');
  if (hza) hza.textContent = fmtFull(due);

  // Update zakat history
  const zakatData = store.zakat || {};
  zakatData.lastCalculated = new Date().toISOString();
  zakatData.lastAmount = due;
  store.zakat = zakatData;

  return { total, due, isEligible: total >= nisabAmount };
}

// ─── Render Donation History ──────────────────────────────

function renderDonationHistory() {
  const container = getElement('don-hist');
  if (!container) return;

  const donations = (store.transactions || []).filter(t => 
    t.type === TRANSACTION_TYPES.DONATION && !t.deleted
  );

  if (!donations.length) {
    container.innerHTML = `
      <div class="empty">
        <div class="eico">🤲</div>
        <h3>দানের রেকর্ড নেই</h3>
        <p>দান যোগ করলে এখানে দেখাবে</p>
      </div>
    `;
    return;
  }

  container.innerHTML = donations.slice(0, 8).map(t => {
    const icon = getCategoryIcon(t.category) || '🤲';
    return `
      <div class="don-item">
        <div class="don-ico">${icon}</div>
        <div>
          <div class="don-nm">${escapeHtml(t.description || 'দান')}</div>
          <div class="don-sub">${escapeHtml(t.category || '')} • ${fmtDate(t.date)}</div>
        </div>
        <div class="don-amt">${fmtFull(t.amount)}</div>
      </div>
    `;
  }).join('');
}

// ─── Pay Zakat ─────────────────────────────────────────────

export function payZakat() {
  const { due } = calcZakatFromUI();

  if (!due) {
    toast('যাকাতযোগ্য সম্পদ নেই', 'err');
    return;
  }

  haptic('success');

  const hijriYear = getHijriYear();
  const hijriDate = getCurrentHijriDate();

  store.addTransaction({
    type: TRANSACTION_TYPES.DONATION,
    amount: due,
    category: 'zakat',
    date: new Date().toISOString().slice(0, 10),
    description: `যাকাতুল মাল — ${hijriYear} হিজরি`,
    note: `যাকাত পরিশোধ • ${formatHijriDate(hijriDate)}`,
    halal: true
  });

  // Record zakat payment history
  const zakatData = store.zakat || {};
  if (!zakatData.history) zakatData.history = [];
  zakatData.history.push({
    amount: due,
    date: new Date().toISOString().slice(0, 10),
    hijriYear: hijriYear,
    hijriDate: formatHijriDate(hijriDate)
  });
  store.zakat = zakatData;

  toast('✓ যাকাত পরিশোধিত! জাযাকাল্লাহ খাইরান 🌙', 'ok');
  renderIslamic();
}

// ─── Update Zakat Calculator Values ────────────────────────

export function updateZakatValues(values) {
  const fields = ['zc-cash', 'zc-bank', 'zc-gold', 'zc-silver', 'zc-inv', 'zc-biz', 'zc-debt'];

  for (const [key, value] of Object.entries(values)) {
    const el = getElement(key);
    if (el) el.value = value;
  }

  calcZakatFromUI();
}

// ─── Load Nisab Values ─────────────────────────────────────

async function loadNisabValues() {
  try {
    nisabValues = await fetchNisabValues();
    updateNisabUI(nisabValues);
    
    // Update store
    const zakatData = store.zakat || {};
    zakatData.nisabGold = nisabValues.nisabGold;
    zakatData.nisabSilver = nisabValues.nisabSilver;
    zakatData.goldPrice = nisabValues.goldPrice;
    zakatData.silverPrice = nisabValues.silverPrice;
    zakatData.lastUpdated = nisabValues.lastUpdated;
    store.zakat = zakatData;
    
    return nisabValues;
  } catch (error) {
    console.warn('Failed to load nisab values:', error);
    return null;
  }
}

// ─── Main Render ────────────────────────────────────────────

export async function renderIslamic() {
  // Load nisab values if not loaded
  if (!nisabValues) {
    await loadNisabValues();
  }
  
  calcZakatFromUI();
  renderDonationHistory();
  
  // Update Hijri year display
  const hijriYear = getHijriYear();
  const hijriDate = getCurrentHijriDate();
  const yearEl = document.querySelector('.isl-hdr div:last-child');
  if (yearEl) {
    yearEl.textContent = `${hijriYear} হিজরি — স্বয়ংক্রিয় হিসাব`;
  }
}

// ─── Refresh API ────────────────────────────────────────────

export function refreshIslamic() {
  renderIslamic();
}

// ─── Global exports ─────────────────────────────────────────

window.payZakat = payZakat;
window.calcZ = calcZakatFromUI;
window.updateZakatValues = updateZakatValues;

// ─── Subscribe to store changes ─────────────────────────────

store.subscribe(() => {
  const islamicScreen = document.getElementById('s-islamic');
  if (islamicScreen && islamicScreen.classList.contains('active')) {
    renderIslamic();
  }
});

console.info('✓ islamic.js loaded');