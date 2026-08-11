// ui/modals.js
import store from '../data/store.js';
import { getCategoriesByType, getCategoryName, getCategoryIcon } from '../constants/categories.js';
import { fmtFull, escapeHtml } from '../helpers/formatters.js';
import { toast } from '../utils/toast.js';
import { haptic } from '../utils/effects.js';
import { TRANSACTION_TYPES } from '../constants/config.js';

// ─── State ──────────────────────────────────────────────────

let curType = TRANSACTION_TYPES.EXPENSE;
let selCat = '';

// ─── DOM Cache ──────────────────────────────────────────────

const DOM_CACHE = new Map();

function getElement(id) {
  if (!DOM_CACHE.has(id)) {
    DOM_CACHE.set(id, document.getElementById(id));
  }
  return DOM_CACHE.get(id);
}

// ─── Helpers ──────────────────────────────────────────────

function today() {
  return new Date().toISOString().slice(0, 10);
}

function resetForm() {
  const amt = getElement('f-amt');
  const desc = getElement('f-desc');
  const note = getElement('f-note');
  const date = getElement('f-date');

  if (amt) amt.value = '';
  if (desc) desc.value = '';
  if (note) note.value = '';
  if (date) date.value = today();

  selCat = '';
  const grid = getElement('cat-grid');
  if (grid) {
    grid.querySelectorAll('.cchip').forEach(btn => btn.classList.remove('sel'));
  }
}

function isValidAmount(value) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 && amount < 999999999;
}

function validateTransaction() {
  const amount = Number(getElement('f-amt')?.value || 0);
  const desc = getElement('f-desc')?.value?.trim() || '';
  const date = getElement('f-date')?.value || '';
  const note = getElement('f-note')?.value?.trim() || '';

  if (!isValidAmount(amount)) {
    toast('সঠিক পরিমাণ লিখুন', 'err');
    return null;
  }

  if (!desc) {
    toast('বিবরণ লিখুন', 'err');
    return null;
  }

  if (!selCat) {
    toast('বিভাগ নির্বাচন করুন', 'err');
    return null;
  }

  if (!date) {
    toast('তারিখ নির্বাচন করুন', 'err');
    return null;
  }

  return {
    type: curType,
    description: desc,
    category: selCat,
    amount: amount,
    date: date,
    note: note,
    halal: true
  };
}

// ─── Modal Control ─────────────────────────────────────────

export function openAdd(type = TRANSACTION_TYPES.EXPENSE) {
  haptic('tap');
  curType = type;
  selCat = '';
  resetForm();
  buildTypeUI();

  const overlay = getElement('add-overlay');
  if (overlay) {
    overlay.classList.add('open');
    setTimeout(() => {
      const amt = getElement('f-amt');
      if (amt) amt.focus();
    }, 300);
  }
}

export function closeModal(event, overlayId) {
  const overlay = getElement(overlayId);
  if (!overlay) return;

  if (!event || event.target === overlay) {
    overlay.classList.remove('open');
  }
}

export function setType(type) {
  curType = type;
  selCat = '';
  buildTypeUI();
}

// ─── Category UI ──────────────────────────────────────────

function buildTypeUI() {
  const typeMap = {
    [TRANSACTION_TYPES.INCOME]: 'আয়',
    [TRANSACTION_TYPES.EXPENSE]: 'ব্যয়',
    [TRANSACTION_TYPES.DONATION]: 'দান'
  };

  const btnIds = {
    [TRANSACTION_TYPES.INCOME]: 'tp-আয়',
    [TRANSACTION_TYPES.EXPENSE]: 'tp-ব্যয়',
    [TRANSACTION_TYPES.DONATION]: 'tp-দান'
  };

  // Update type buttons
  for (const [type, label] of Object.entries(typeMap)) {
    const btn = getElement(`tp-${label}`);
    if (!btn) continue;

    btn.className = 'ttbtn';
    if (type === curType) {
      if (type === TRANSACTION_TYPES.INCOME) btn.classList.add('ti');
      else if (type === TRANSACTION_TYPES.EXPENSE) btn.classList.add('te');
      else btn.classList.add('td');
    }
  }

  // Build category grid
  const grid = getElement('cat-grid');
  if (!grid) return;

  const categories = getCategoriesByType(curType) || [];
  grid.innerHTML = categories.map(cat => `
    <button type="button" class="cchip" data-cat="${escapeHtml(cat.id)}">
      <span>${cat.icon}</span>
      ${escapeHtml(cat.name)}
    </button>
  `).join('');
}

// ─── Category Selection ────────────────────────────────────

document.addEventListener('click', (event) => {
  const chip = event.target.closest('.cchip');
  if (!chip) return;

  const grid = getElement('cat-grid');
  if (!grid || !grid.contains(chip)) return;

  selCat = chip.dataset.cat;
  grid.querySelectorAll('.cchip').forEach(btn => btn.classList.remove('sel'));
  chip.classList.add('sel');
  
  haptic('light');
});

// ─── Save Transaction ──────────────────────────────────────

export function saveTx() {
  const tx = validateTransaction();
  if (!tx) return;

  try {
    haptic('success');
    store.addTransaction(tx);

    const overlay = getElement('add-overlay');
    if (overlay) overlay.classList.remove('open');

    toast('✓ লেনদেন সফলভাবে সংরক্ষণ হয়েছে', 'ok');
    
    // Refresh home if active
    const homeScreen = document.getElementById('s-home');
    if (homeScreen && homeScreen.classList.contains('active')) {
      import('./home.js').then(module => module.renderHome());
    }
  } catch (err) {
    console.error('Save error:', err);
    toast('লেনদেন সংরক্ষণ করা যায়নি', 'err');
  }
}

// ─── Keyboard Shortcut ─────────────────────────────────────

document.addEventListener('keydown', (event) => {
  const overlay = getElement('add-overlay');
  if (!overlay || !overlay.classList.contains('open')) return;

  if (event.key === 'Escape') {
    overlay.classList.remove('open');
  }

  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    saveTx();
  }
});

// ─── Transaction Detail ──────────────────────────────────

export function openDet(id) {
  const tx = store.getTransaction(id);
  if (!tx) {
    toast('লেনদেন পাওয়া যায়নি', 'err');
    return;
  }

  const typeMap = {
    [TRANSACTION_TYPES.INCOME]: { cls: 'c-inc', sign: '+', label: 'আয়', badge: 'bg-green' },
    [TRANSACTION_TYPES.EXPENSE]: { cls: 'c-exp', sign: '−', label: 'ব্যয়', badge: 'bg-red' },
    [TRANSACTION_TYPES.DONATION]: { cls: 'c-don', sign: '♥', label: 'দান', badge: 'bg-teal' },
    [TRANSACTION_TYPES.DEBT_GIVEN]: { cls: 'c-exp', sign: '−', label: 'ঋণ দেওয়া', badge: 'bg-red' },
    [TRANSACTION_TYPES.DEBT_RECEIVED]: { cls: 'c-inc', sign: '+', label: 'ঋণ নেওয়া', badge: 'bg-green' },
    [TRANSACTION_TYPES.DEBT_REPAID]: { cls: 'c-exp', sign: '−', label: 'ঋণ পরিশোধ', badge: 'bg-red' },
    [TRANSACTION_TYPES.DEBT_COLLECTED]: { cls: 'c-inc', sign: '+', label: 'ঋণ আদায়', badge: 'bg-green' },
    [TRANSACTION_TYPES.TRANSFER]: { cls: 'c-transfer', sign: '↔', label: 'ট্রান্সফার', badge: 'bg-blue' },
    [TRANSACTION_TYPES.INVESTMENT]: { cls: 'c-inv', sign: '+', label: 'বিনিয়োগ', badge: 'bg-purple' },
    [TRANSACTION_TYPES.WITHDRAWAL]: { cls: 'c-exp', sign: '−', label: 'উত্তোলন', badge: 'bg-red' }
  };

  const cfg = typeMap[tx.type] || { cls: '', sign: '', label: tx.type, badge: '' };
  const icon = getCategoryIcon(tx.category) || '💳';
  const categoryName = getCategoryName(tx.category) || tx.category;

  const noteHtml = tx.note ? `
    <div class="det-row">
      <span class="det-k">নোট</span>
      <span class="det-v">${escapeHtml(tx.note)}</span>
    </div>
  ` : '';

  const content = getElement('det-content');
  if (!content) return;

  content.innerHTML = `
    <div class="det-hdr">
      <div class="det-em">${icon}</div>
      <div class="det-amt ${cfg.cls}">${cfg.sign}${fmtFull(tx.amount)}</div>
      <div class="det-desc">${escapeHtml(tx.description)}</div>
    </div>

    <div class="det-grid">
      <div class="det-row">
        <span class="det-k">ধরন</span>
        <span class="det-v"><span class="badge ${cfg.badge}">${cfg.label}</span></span>
      </div>
      <div class="det-row">
        <span class="det-k">বিভাগ</span>
        <span class="det-v">${escapeHtml(categoryName)}</span>
      </div>
      <div class="det-row">
        <span class="det-k">তারিখ</span>
        <span class="det-v">${escapeHtml(tx.date)}</span>
      </div>
      ${noteHtml}
      <div class="det-row">
        <span class="det-k">হালাল</span>
        <span class="det-v">${tx.halal ? '✓ হ্যাঁ' : '✗ না'}</span>
      </div>
    </div>

    <div class="btn2">
      <button class="sbtn" data-action="delete" data-id="${tx.id}">🗑️ মুছুন</button>
      <button class="pbtn" data-action="duplicate" data-id="${tx.id}">📋 কপি করুন</button>
    </div>
  `;

  const overlay = getElement('det-overlay');
  if (overlay) overlay.classList.add('open');
}

// ─── Delete Transaction ──────────────────────────────────

export function delTx(id) {
  if (!confirm('আপনি কি এই লেনদেনটি মুছে ফেলতে চান?')) return;

  const tx = store.getTransaction(id);
  if (!tx) {
    toast('লেনদেন পাওয়া যায়নি', 'err');
    return;
  }

  haptic('medium');
  store.deleteTransaction(id);

  const overlay = getElement('det-overlay');
  if (overlay) overlay.classList.remove('open');

  toast('✓ লেনদেন সফলভাবে মুছে ফেলা হয়েছে', 'warn');
}

// ─── Duplicate Transaction ──────────────────────────────

export function dupTx(id) {
  try {
    const tx = store.getTransaction(id);
    if (!tx) {
      toast('লেনদেন পাওয়া যায়নি', 'err');
      return;
    }

    const { id: _, ...rest } = tx;
    const newTx = store.addTransaction({
      ...rest,
      date: today()
    });

    if (newTx) {
      haptic('success');
      const overlay = getElement('det-overlay');
      if (overlay) overlay.classList.remove('open');
      toast('✓ লেনদেন কপি করা হয়েছে', 'ok');
    }
  } catch (err) {
    console.error('Duplicate error:', err);
    toast('কপি করা যায়নি', 'err');
  }
}

// ─── Detail Modal Events ──────────────────────────────────

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;

  const action = button.dataset.action;
  const id = button.dataset.id;

  if (action === 'delete') {
    delTx(id);
  } else if (action === 'duplicate') {
    dupTx(id);
  }
});

// ─── Overlay Click Close ──────────────────────────────────

document.addEventListener('click', (event) => {
  const overlay = event.target.closest('.overlay');
  if (!overlay) return;
  if (event.target !== overlay) return;
  overlay.classList.remove('open');
});

// ─── Global exports ──────────────────────────────────────

window.openAdd = openAdd;
window.closeModal = closeModal;
window.setType = setType;
window.saveTx = saveTx;
window.openDet = openDet;
window.delTx = delTx;
window.dupTx = dupTx;

console.info('✓ modals.js loaded');