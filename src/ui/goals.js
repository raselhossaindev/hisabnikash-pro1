// ui/goals.js
import store from '../data/store.js';
import { fmt, fmtFull, bn } from '../helpers/formatters.js';
import { goalCard } from '../components/goal-card.js';
import { toast } from '../utils/toast.js';
import { haptic } from '../utils/effects.js';

// ─── DOM Cache ──────────────────────────────────────────────

const DOM_CACHE = new Map();

function getElement(id) {
  if (!DOM_CACHE.has(id)) {
    DOM_CACHE.set(id, document.getElementById(id));
  }
  return DOM_CACHE.get(id);
}

// ─── Goal Summary ──────────────────────────────────────────

function calculateGoalSummary() {
  const goals = store.goals || [];

  const totalSaved = goals.reduce((sum, goal) => sum + (Number(goal.saved) || 0), 0);
  const totalTarget = goals.reduce((sum, goal) => sum + (Number(goal.target) || 0), 0);

  const averageProgress = goals.length > 0
    ? Math.round(goals.reduce((sum, goal) => {
        if (!goal.target) return sum;
        return sum + ((Number(goal.saved) || 0) / Number(goal.target));
      }, 0) / goals.length * 100)
    : 0;

  const completed = goals.filter(goal => Number(goal.saved) >= Number(goal.target)).length;

  return {
    goals,
    totalSaved,
    totalTarget,
    averageProgress,
    count: goals.length,
    completed
  };
}

// ─── Render Functions ──────────────────────────────────────

function renderGoalSummary(summary) {
  const countEl = getElement('g-cnt');
  const totalEl = getElement('g-tot');
  const avgEl = getElement('g-avg');

  if (countEl) countEl.textContent = bn(summary.count);
  if (totalEl) totalEl.textContent = fmt(summary.totalSaved);
  if (avgEl) avgEl.textContent = bn(summary.averageProgress) + '%';
}

function renderEmptyGoals() {
  const container = getElement('goals-list');
  if (!container) return;

  container.innerHTML = `
    <div class="empty">
      <div class="eico">🎯</div>
      <h3>কোন লক্ষ্য নেই</h3>
      <p>নতুন একটি সঞ্চয় লক্ষ্য যোগ করুন</p>
    </div>
  `;
}

function renderGoalList(summary) {
  const container = getElement('goals-list');
  if (!container) return;

  if (!summary.goals || summary.goals.length === 0) {
    renderEmptyGoals();
    return;
  }

  container.innerHTML = summary.goals
    .map((goal, index) => goalCard(goal, index))
    .join('');

  bindGoalEvents(container);
}

// ─── Goal Operations ──────────────────────────────────────

export function addGoalMonthly(index) {
  const goal = store.goals[index];
  if (!goal) {
    toast('লক্ষ্য পাওয়া যায়নি', 'err');
    return;
  }

  const target = Number(goal.target) || 0;
  const monthly = Number(goal.monthly) || 0;
  const addAmount = monthly;

  if (addAmount <= 0) {
    toast('মাসিক সঞ্চয়ের পরিমাণ ০', 'warn');
    return;
  }

  const currentSaved = Number(goal.saved) || 0;
  const newSaved = Math.min(target, currentSaved + addAmount);

  // Update goal
  const goals = store.goals;
  goals[index] = {
    ...goals[index],
    saved: newSaved,
    months: Math.max(0, (goal.months || 0) - 1)
  };
  store.goals = goals;
  store.save();

  haptic('light');
  toast(`✓ ${goal.name}-এ ${fmtFull(addAmount)} যোগ হয়েছে`, 'ok');
  renderGoals();
}

export function boostGoal(index) {
  const goal = store.goals[index];
  if (!goal) {
    toast('লক্ষ্য পাওয়া যায়নি', 'err');
    return;
  }

  const target = Number(goal.target) || 0;
  const monthly = Number(goal.monthly) || 0;
  const addAmount = monthly * 2;

  if (addAmount <= 0) {
    toast('মাসিক সঞ্চয়ের পরিমাণ ০', 'warn');
    return;
  }

  const currentSaved = Number(goal.saved) || 0;
  const newSaved = Math.min(target, currentSaved + addAmount);

  const goals = store.goals;
  goals[index] = {
    ...goals[index],
    saved: newSaved,
    months: Math.max(0, (goal.months || 0) - 2)
  };
  store.goals = goals;
  store.save();

  haptic('success');
  toast(`⚡ ${goal.name}-এ ${fmtFull(addAmount)} বুস্ট যোগ হয়েছে`, 'ok');
  renderGoals();
}

// ─── Event Binding ──────────────────────────────────────────

let goalEventsBound = false;

export function bindGoalEvents(container) {
  const el = container || getElement('goals-list');
  if (!el || el.dataset.goalBound) return;

  el.dataset.goalBound = '1';

  el.addEventListener('click', (event) => {
    const button = event.target.closest('.gc-btn');
    if (!button) return;

    event.preventDefault();
    event.stopPropagation();

    const index = Number(button.dataset.index);
    if (isNaN(index)) return;

    const action = button.dataset.action;
    if (action === 'addGoal') {
      addGoalMonthly(index);
    } else if (action === 'boostGoal') {
      boostGoal(index);
    }
  });
}

// ─── Main Render ────────────────────────────────────────────

export function renderGoals() {
  const summary = calculateGoalSummary();
  renderGoalSummary(summary);
  renderGoalList(summary);
}

// ─── Refresh API ────────────────────────────────────────────

export function refreshGoals() {
  renderGoals();
}

// ─── API Functions ──────────────────────────────────────────

export function addGoal(goal) {
  if (!goal || !goal.name || !goal.target) {
    toast('সঠিক তথ্য দিন', 'err');
    return;
  }

  const goals = store.goals || [];
  const newGoal = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    emoji: goal.emoji || '🎯',
    name: goal.name,
    target: Number(goal.target) || 0,
    saved: Number(goal.saved) || 0,
    color: goal.color || '#2D9E5F',
    monthly: Number(goal.monthly) || Math.ceil((Number(goal.target) || 0) / 12),
    months: goal.months || 12,
    createdAt: new Date().toISOString()
  };

  goals.push(newGoal);
  store.goals = goals;
  store.save();

  toast(`✓ ${newGoal.name} যোগ করা হয়েছে`, 'ok');
  renderGoals();
}

export function editGoal(index, updates) {
  if (index < 0 || index >= store.goals.length) {
    toast('লক্ষ্য পাওয়া যায়নি', 'err');
    return;
  }

  const goals = store.goals;
  goals[index] = { ...goals[index], ...updates };
  store.goals = goals;
  store.save();

  toast('✓ লক্ষ্য আপডেট করা হয়েছে', 'ok');
  renderGoals();
}

export function deleteGoal(index) {
  if (index < 0 || index >= store.goals.length) {
    toast('লক্ষ্য পাওয়া যায়নি', 'err');
    return;
  }

  if (!confirm('এই লক্ষ্য মুছে ফেলতে চান?')) return;

  const goals = store.goals.filter((_, i) => i !== index);
  store.goals = goals;
  store.save();

  toast('✓ লক্ষ্য মুছে ফেলা হয়েছে', 'warn');
  renderGoals();
}

// ─── Helper Functions ──────────────────────────────────────

export function getGoalProgress(goal) {
  if (!goal || Number(goal.target) <= 0) return 0;
  return Math.min(100, Math.round((Number(goal.saved) / Number(goal.target)) * 100));
}

export function getRemainingAmount(goal) {
  if (!goal) return 0;
  return Math.max(0, Number(goal.target) - Number(goal.saved));
}

export function isGoalCompleted(goal) {
  return goal ? Number(goal.saved) >= Number(goal.target) : false;
}

// ─── Subscribe to store changes ─────────────────────────────

store.subscribe(() => {
  const goalsScreen = document.getElementById('s-goals');
  if (goalsScreen && goalsScreen.classList.contains('active')) {
    renderGoals();
  }
});

console.info('✓ goals.js loaded');