// src/modules/debt.js - Fixed Imports

import store from '../data/store.js';
import { toast } from '../utils/toast.js';
import { haptic } from '../utils/effects.js';
import { formatCurrency, getToday, generateId } from '../utils/helpers.js';
import { fmtDate, escapeHtml } from '../helpers/formatters.js';

// ─── State ──────────────────────────────────────────────────

const state = {
  selectedPersonId: null,
  editingTxId: null,
  initialized: false,
  eventsBound: false,
  searchQuery: '',
  filterType: 'all'
};

// ─── DOM Cache ──────────────────────────────────────────────

function getEl(id) {
  return document.getElementById(id);
}

function setText(id, text) {
  const el = getEl(id);
  if (el) el.textContent = text;
}

// ─── Data Helpers ──────────────────────────────────────────

function getPersons() {
  if (!store.debt) {
    store.debt = { persons: [] };
  }
  return store.debt.persons || [];
}

function getPerson(id) {
  return getPersons().find(p => p.id === id) || null;
}

function getPersonByName(name) {
  const target = name.trim().toLowerCase();
  return getPersons().find(p => p.name.trim().toLowerCase() === target) || null;
}

function getPersonTransactions(personId) {
  return store.transactions.filter(t => 
    t.personId === personId && 
    (t.type === 'debt_given' || t.type === 'debt_received' || 
     t.type === 'debt_repaid' || t.type === 'debt_collected') &&
    !t.deleted
  );
}

function computePersonSummary(person) {
  const txs = getPersonTransactions(person.id);
  let lent = 0, borrowed = 0, repaid = 0, collected = 0;

  for (const tx of txs) {
    if (tx.type === 'debt_given') lent += tx.amount;
    else if (tx.type === 'debt_received') borrowed += tx.amount;
    else if (tx.type === 'debt_repaid') repaid += tx.amount;
    else if (tx.type === 'debt_collected') collected += tx.amount;
  }

  return {
    lent: lent - collected,
    borrowed: borrowed - repaid,
    net: (lent - collected) - (borrowed - repaid)
  };
}

function computeGlobalSummary() {
  const persons = getPersons();
  let totalLent = 0;
  let totalBorrowed = 0;

  for (const person of persons) {
    const summary = computePersonSummary(person);
    if (summary.lent > 0) totalLent += summary.lent;
    if (summary.borrowed > 0) totalBorrowed += summary.borrowed;
  }

  return {
    totalLent,
    totalBorrowed,
    net: totalLent - totalBorrowed,
    count: persons.length
  };
}

function getFilteredPersons() {
  let persons = getPersons();
  const query = state.searchQuery.trim().toLowerCase();

  if (query) {
    persons = persons.filter(p =>
      p.name.toLowerCase().includes(query) ||
      (p.phone || '').includes(query)
    );
  }

  if (state.filterType !== 'all') {
    persons = persons.filter(p => {
      const summary = computePersonSummary(p);
      if (state.filterType === 'receive') return summary.lent > 0;
      if (state.filterType === 'pay') return summary.borrowed > 0;
      return true;
    });
  }

  return persons;
}

// ─── Validation ────────────────────────────────────────────

function isValidMobile(mobile) {
  if (!mobile) return true;
  return /^(01[3-9]\d{8})$/.test(mobile.replace(/\D/g, ''));
}

// ─── Render Functions ─────────────────────────────────────

function renderDebtSummary() {
  const summary = computeGlobalSummary();

  const receiveEl = getEl('debtTotalReceivable');
  const payEl = getEl('debtTotalPayable');
  const netEl = getEl('debtNetBalance');
  const countEl = getEl('debtPeopleCount');

  if (receiveEl) receiveEl.textContent = formatCurrency(summary.totalLent);
  if (payEl) payEl.textContent = formatCurrency(summary.totalBorrowed);
  
  if (netEl) {
    netEl.textContent = formatCurrency(Math.abs(summary.net));
    netEl.className = summary.net > 0 ? 'positive' : summary.net < 0 ? 'negative' : 'neutral';
  }
  
  if (countEl) countEl.textContent = summary.count.toString();
}

function renderPersonSelector() {
  const container = getEl('personChips');
  if (!container) return;

  const persons = getPersons();
  if (!persons.length) {
    container.innerHTML = `<span style="font-size:13px;color:#64748B;">কোনো ব্যক্তি নেই</span>`;
    return;
  }

  container.innerHTML = persons.map(person => {
    const summary = computePersonSummary(person);
    const hasBalance = summary.net !== 0;
    const isActive = state.selectedPersonId === person.id;

    return `
      <button class="person-chip ${isActive ? 'active' : ''}" data-person-id="${person.id}">
        ${escapeHtml(person.name)}
        ${hasBalance ? `<span class="chip-badge">${formatCurrency(Math.abs(summary.net))}</span>` : ''}
      </button>
    `;
  }).join('');
}

function renderPersonList() {
  const tbody = getEl('personList');
  if (!tbody) return;

  const persons = getFilteredPersons();
  const countEl = getEl('personCount');
  if (countEl) countEl.textContent = `${persons.length} জন`;

  if (!persons.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center;padding:30px;color:#94A3B8;">
          <div style="font-size:40px;margin-bottom:10px;">📭</div>
          <h4 style="margin:0;">কোনো ব্যক্তি পাওয়া যায়নি</h4>
          <p style="margin:5px 0 0;">নতুন ব্যক্তি যোগ করুন</p>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = persons.map(person => {
    const summary = computePersonSummary(person);
    const isSelected = state.selectedPersonId === person.id;

    return `
      <tr class="${isSelected ? 'selected' : ''}">
        <td><strong>${escapeHtml(person.name)}</strong></td>
        <td>${escapeHtml(person.phone || '—')}</td>
        <td style="text-align:right;color:#227A48;font-weight:600;">
          ${summary.lent > 0 ? formatCurrency(summary.lent) : '—'}
        </td>
        <td style="text-align:right;color:#C0392B;font-weight:600;">
          ${summary.borrowed > 0 ? formatCurrency(summary.borrowed) : '—'}
        </td>
        <td style="text-align:right;font-weight:700;color:${summary.net >= 0 ? '#227A48' : '#C0392B'};">
          ${formatCurrency(Math.abs(summary.net))}
        </td>
        <td style="text-align:center;">
          <button class="btn-edit" data-action="select" data-id="${person.id}" style="padding:4px 8px;border-radius:6px;background:#FEF3C7;color:#B45309;border:none;cursor:pointer;font-size:12px;">📋</button>
          <button class="btn-delete" data-action="delete" data-id="${person.id}" style="padding:4px 8px;border-radius:6px;background:#FDECEA;color:#C0392B;border:none;cursor:pointer;font-size:12px;">🗑️</button>
        </td>
      </tr>
    `;
  }).join('');
}

function renderTransactions() {
  const container = getEl('transactionList');
  if (!container) return;

  const personId = state.selectedPersonId;
  if (!personId) {
    container.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center;padding:30px;color:#94A3B8;">
          <div style="font-size:40px;margin-bottom:10px;">👤</div>
          <h4 style="margin:0;">একটি ব্যক্তি নির্বাচন করুন</h4>
          <p style="margin:5px 0 0;">তালিকা থেকে ব্যক্তি নির্বাচন করুন</p>
        </td>
      </tr>
    `;
    return;
  }

  const person = getPerson(personId);
  if (!person) {
    container.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center;padding:30px;color:#94A3B8;">
          <div style="font-size:40px;margin-bottom:10px;">👤</div>
          <h4 style="margin:0;">ব্যক্তি পাওয়া যায়নি</h4>
        </td>
      </tr>
    `;
    return;
  }

  const txs = getPersonTransactions(personId);
  if (!txs.length) {
    container.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center;padding:30px;color:#94A3B8;">
          <div style="font-size:40px;margin-bottom:10px;">📭</div>
          <h4 style="margin:0;">কোন লেনদেন নেই</h4>
          <p style="margin:5px 0 0;">${escapeHtml(person.name)}-এর জন্য লেনদেন যোগ করুন</p>
        </td>
      </tr>
    `;
    return;
  }

  container.innerHTML = txs.map(tx => {
    const typeLabel = {
      'debt_given': 'ঋণ দেওয়া',
      'debt_received': 'ঋণ নেওয়া',
      'debt_repaid': 'পরিশোধ',
      'debt_collected': 'আদায়'
    }[tx.type] || tx.type;

    const typeIcon = {
      'debt_given': '📤',
      'debt_received': '📥',
      'debt_repaid': '💰',
      'debt_collected': '💰'
    }[tx.type] || '💳';

    return `
      <tr>
        <td><span style="padding:2px 10px;border-radius:12px;font-size:11px;font-weight:600;background:#E0F7E9;color:#227A48;">${typeIcon} ${typeLabel}</span></td>
        <td style="text-align:right;">${formatCurrency(tx.amount)}</td>
        <td>${fmtDate(tx.date)}</td>
        <td>${escapeHtml(tx.description || '')}</td>
        <td style="text-align:center;">
          <button class="btn-edit" data-action="editTx" data-id="${tx.id}" style="padding:4px 8px;border-radius:6px;background:#FEF3C7;color:#B45309;border:none;cursor:pointer;font-size:12px;">✏️</button>
          <button class="btn-delete" data-action="deleteTx" data-id="${tx.id}" style="padding:4px 8px;border-radius:6px;background:#FDECEA;color:#C0392B;border:none;cursor:pointer;font-size:12px;">🗑️</button>
        </td>
      </tr>
    `;
  }).join('');
}

// ─── Main Render ──────────────────────────────────────────

export function renderDebt() {
  renderDebtSummary();
  renderPersonSelector();
  renderPersonList();
  renderTransactions();
}

// ─── Event Binding ─────────────────────────────────────────

function bindDebtEvents() {
  if (state.eventsBound) return;
  state.eventsBound = true;

  // Person list events
  const personList = getEl('personList');
  if (personList) {
    personList.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;

      const id = button.dataset.id;
      if (button.classList.contains('btn-edit') || button.textContent.includes('📋')) {
        selectPerson(id);
      } else if (button.classList.contains('btn-delete') || button.textContent.includes('🗑️')) {
        if (confirm('এই ব্যক্তি মুছে ফেলবেন?')) deletePerson(id);
      }
    });
  }

  // Person selector events
  const selector = getEl('personChips');
  if (selector) {
    selector.addEventListener('click', (event) => {
      const chip = event.target.closest('.person-chip');
      if (chip) selectPerson(chip.dataset.personId);
    });
  }

  // Transaction events
  const txContainer = getEl('transactionList');
  if (txContainer) {
    txContainer.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;

      const id = button.dataset.id;
      if (button.classList.contains('btn-edit') || button.textContent.includes('✏️')) {
        editTransaction(id);
      } else if (button.classList.contains('btn-delete') || button.textContent.includes('🗑️')) {
        if (confirm('এই লেনদেন মুছে ফেলবেন?')) deleteTransaction(id);
      }
    });
  }

  // Search
  const search = getEl('debtSearchInput');
  if (search) {
    search.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderDebt();
    });
  }

  // Filter chips
  document.querySelectorAll('.debt-filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      state.filterType = chip.dataset.filter;
      document.querySelectorAll('.debt-filter-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      renderDebt();
    });
  });

  // Quick action buttons
  const newTxn = getEl('debtActionNewTxn');
  const newPerson = getEl('debtActionNewPerson');
  const people = getEl('debtActionPeople');
  const report = getEl('debtActionReport');

  if (newTxn) newTxn.addEventListener('click', () => openTransactionModal());
  if (newPerson) newPerson.addEventListener('click', () => openPersonModal());
  if (people) people.addEventListener('click', () => setDebtView('people'));
  if (report) report.addEventListener('click', () => showDebtToast('রিপোর্ট ফিচারটি শীঘ্রই আসছে'));

  // FAB
  const fab = getEl('debtFabAdd');
  if (fab) fab.addEventListener('click', () => openTransactionModal());

  // Save button
  const saveBtn = getEl('debtSaveBtn');
  if (saveBtn) saveBtn.addEventListener('click', () => {
    store.save();
    showDebtToast('সংরক্ষণ করা হয়েছে');
  });
}

// ─── Operations ───────────────────────────────────────────

function selectPerson(id) {
  state.selectedPersonId = state.selectedPersonId === id ? null : id;
  renderDebt();
}

function deletePerson(id) {
  const persons = getPersons();
  const index = persons.findIndex(p => p.id === id);
  if (index === -1) return;

  persons.splice(index, 1);
  if (state.selectedPersonId === id) state.selectedPersonId = null;

  store.save();
  renderDebt();
  toast('ব্যক্তি মুছে ফেলা হয়েছে', 'warn');
}

function deleteTransaction(txId) {
  const result = store.deleteTransaction(txId);
  if (result) {
    store.save();
    renderDebt();
    toast('লেনদেন মুছে ফেলা হয়েছে', 'warn');
  }
}

function editTransaction(txId) {
  const tx = store.getTransaction(txId);
  if (!tx) {
    toast('লেনদেন পাওয়া যায়নি', 'err');
    return;
  }

  state.editingTxId = txId;
  // Populate form with transaction data
  const nameField = getEl('personName');
  const typeField = getEl('transactionType');
  const totalField = getEl('totalAmount');
  const dateField = getEl('transactionDate');
  const remarksField = getEl('remarks');
  const editField = getEl('editTxId');

  const person = getPerson(tx.personId);
  if (nameField && person) nameField.value = person.name;
  if (typeField) typeField.value = tx.type;
  if (totalField) totalField.value = tx.amount;
  if (dateField) dateField.value = tx.date;
  if (remarksField) remarksField.value = tx.note || '';
  if (editField) editField.value = txId;

  const modeEl = getEl('formMode');
  const submitEl = getEl('formSubmitBtn');
  if (modeEl) modeEl.textContent = 'সম্পাদনা করুন';
  if (submitEl) submitEl.textContent = 'হালনাগাদ করুন';

  // Scroll to form
  const formWrap = getEl('debtForm')?.closest('.debt-form-wrap');
  if (formWrap) {
    setTimeout(() => formWrap.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
  }
}

// ─── Modal Operations ─────────────────────────────────────

function openTransactionModal(preselectPersonId) {
  const modal = getEl('debtTransactionModal');
  if (!modal) return;

  // Populate person select
  const select = getEl('debtPersonSelect');
  if (select) {
    select.innerHTML = '<option value="">ব্যক্তি নির্বাচন করুন</option>';
    getPersons().forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name + (p.phone ? ` (${p.phone})` : '');
      select.appendChild(opt);
    });
    if (preselectPersonId) select.value = preselectPersonId;
  }

  // Reset form
  const form = getEl('debtTxForm');
  if (form) form.reset();

  // Clear hints
  const personHint = getEl('debtPersonHint');
  const amountHint = getEl('debtAmountHint');
  if (personHint) personHint.classList.remove('show');
  if (amountHint) amountHint.classList.remove('show');

  // Set default date
  const dueDate = getEl('debtDueDateInput');
  if (dueDate) dueDate.value = getToday();

  // Set default type
  document.querySelectorAll('#txModal .ttbtn').forEach(btn => {
    btn.classList.remove('ti', 'te', 'td');
    if (btn.dataset.type === 'receive') btn.classList.add('ti');
  });

  modal.classList.add('show');
}

function openPersonModal() {
  const modal = getEl('debtPersonModal');
  if (!modal) return;

  const form = getEl('debtPersonForm');
  if (form) form.reset();

  const hint = getEl('debtNameHint');
  if (hint) hint.classList.remove('show');

  modal.classList.add('show');
}

function closeDebtModal(event, modalId) {
  const modal = getEl(modalId);
  if (!modal) return;

  if (!event || event.target === modal || event.target.closest('[data-close]')) {
    modal.classList.remove('show');
  }
}

function showDebtToast(message, isError) {
  const toastEl = getEl('debtToast');
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.toggle('error', !!isError);
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), 2200);
}

function setDebtView(view) {
  const homeView = getEl('debtHomeView');
  const peopleView = getEl('debtPeopleView');
  if (view === 'people') {
    if (homeView) homeView.style.display = 'none';
    if (peopleView) peopleView.style.display = 'block';
  } else {
    if (homeView) homeView.style.display = 'block';
    if (peopleView) peopleView.style.display = 'none';
  }
}

// ─── Initialization ──────────────────────────────────────

export function initDebt() {
  if (state.initialized) return;
  state.initialized = true;

  // Ensure debt structure exists
  if (!store.debt) {
    store.debt = { persons: [] };
  }

  // If no persons, add some sample data
  if (getPersons().length === 0) {
    const samplePersons = [
      { id: 'p1', name: 'আব্দুল্লাহ', phone: '০১৭১২-৩৪৫৬৭৮' },
      { id: 'p2', name: 'ফাতিমা', phone: '০১৭৯৮-৭৬৫৪৩২' },
      { id: 'p3', name: 'ইউসুফ', phone: '০১৮২২-৫৫৪৪৩৩' }
    ];
    store.debt.persons = samplePersons;
    store.save();
  }

  renderDebt();

  // Bind modal events
  const txForm = getEl('debtTxForm');
  if (txForm) {
    txForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const personId = getEl('debtPersonSelect')?.value;
      const amount = Number(getEl('debtAmountInput')?.value) || 0;
      const type = document.querySelector('#txModal .ttbtn.ti, #txModal .ttbtn.te')?.dataset?.type || 'receive';

      let valid = true;
      const personHint = getEl('debtPersonHint');
      const amountHint = getEl('debtAmountHint');

      if (!personId) {
        if (personHint) personHint.classList.add('show');
        valid = false;
      } else {
        if (personHint) personHint.classList.remove('show');
      }

      if (amount <= 0) {
        if (amountHint) amountHint.classList.add('show');
        valid = false;
      } else {
        if (amountHint) amountHint.classList.remove('show');
      }

      if (!valid) return;

      const person = getPerson(personId);
      if (!person) {
        toast('ব্যক্তি পাওয়া যায়নি', 'err');
        return;
      }

      const txType = type === 'receive' ? 'debt_received' : 'debt_given';

      // Add transaction
      const newTx = {
        id: generateId(),
        type: txType,
        amount: amount,
        personId: personId,
        date: getEl('debtDueDateInput')?.value || getToday(),
        description: getEl('debtRemarkInput')?.value?.trim() || '',
        note: '',
        halal: true,
        createdAt: new Date().toISOString()
      };

      store.transactions.push(newTx);
      store.save();

      closeDebtModal(null, 'txModal');
      renderDebt();
      toast(`✅ ${person.name}-এর লেনদেন সংরক্ষিত হয়েছে`, 'ok');
    });
  }

  // Person form
  const personForm = getEl('debtPersonForm');
  if (personForm) {
    personForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = getEl('debtPersonNameInput')?.value?.trim();
      if (!name) {
        const hint = getEl('debtNameHint');
        if (hint) hint.classList.add('show');
        return;
      }

      const hint = getEl('debtNameHint');
      if (hint) hint.classList.remove('show');

      const newPerson = {
        id: generateId(),
        name: name,
        phone: getEl('debtPersonPhoneInput')?.value?.trim() || ''
      };

      const persons = getPersons();
      persons.push(newPerson);
      store.debt.persons = persons;
      store.save();

      closeDebtModal(null, 'personModal');
      renderDebt();
      toast(`✅ ${name} যোগ করা হয়েছে`, 'ok');
    });
  }

  // Type toggle in modal
  document.querySelectorAll('#txModal .ttbtn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#txModal .ttbtn').forEach(b => {
        b.classList.remove('ti', 'te', 'td');
      });
      const type = btn.dataset.type;
      if (type === 'receive') btn.classList.add('ti');
      else if (type === 'pay') btn.classList.add('te');
    });
  });

  bindDebtEvents();

  console.info('✅ Debt Module Initialized');
}

// ─── Global Exports ──────────────────────────────────────

window.initDebt = initDebt;
window.renderDebt = renderDebt;
window.openTransactionModal = openTransactionModal;
window.openPersonModal = openPersonModal;
window.closeDebtModal = closeDebtModal;
window.showDebtToast = showDebtToast;

console.info('✓ debt.js loaded');