// ui/notifications.js
import store from '../data/store.js';
import { notifItem } from '../components/notification-item.js';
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

// ─── Render Functions ──────────────────────────────────────

export function renderNotifs() {
  const container = getElement('notif-list');
  if (!container) return;

  const notifs = store.notifications || [];

  if (!notifs.length) {
    container.innerHTML = `
      <div class="empty">
        <div class="eico">📭</div>
        <h3>কোন বিজ্ঞপ্তি নেই</h3>
        <p>সব পড়া হয়েছে</p>
      </div>
    `;
    return;
  }

  container.innerHTML = notifs.map((n, i) => notifItem(n, i)).join('');

  // Add click handlers for each notification
  container.querySelectorAll('.notif-item').forEach((el, idx) => {
    el.addEventListener('click', () => {
      haptic('tap');
      store.markNotificationRead(idx);
      renderNotifs();
      updateNdot();
    });
  });
}

// ─── Mark All Read ─────────────────────────────────────────

export function markAllRead() {
  const hasUnread = (store.notifications || []).some(n => n.unread);

  if (!hasUnread) {
    toast('সব পড়া হয়েছে', 'ok');
    return;
  }

  const notifs = store.notifications.map(n => ({ ...n, unread: false }));
  store.notifications = notifs;
  store.save();
  
  renderNotifs();
  updateNdot();
  toast('সব পড়া চিহ্নিত', 'ok');
}

// ─── Update Notification Dot ──────────────────────────────

function updateNdot() {
  const dot = getElement('ndot');
  if (!dot) return;

  const hasUnread = (store.notifications || []).some(n => n.unread);
  dot.style.display = hasUnread ? 'block' : 'none';
}

// ─── Add Notification ──────────────────────────────────────

export function addNotification(notif) {
  if (!notif || !notif.title || !notif.body) {
    console.warn('Invalid notification data');
    return;
  }

  const notifs = store.notifications || [];
  notifs.unshift({
    ...notif,
    unread: true,
    createdAt: new Date().toISOString()
  });
  
  store.notifications = notifs;
  store.save();
  
  renderNotifs();
  updateNdot();
}

// ─── Auto Generate Notifications ──────────────────────────

export function generateAutoNotifications() {
  const txs = store.transactions || [];
  const notifs = store.notifications || [];
  
  // Check for budget alerts
  const budgets = store.budgets || [];
  const expenseByCategory = {};
  
  const currentMonth = new Date().toISOString().slice(0, 7);
  for (const tx of txs) {
    if (tx.deleted) continue;
    if (tx.type === 'expense' && tx.date && tx.date.startsWith(currentMonth)) {
      expenseByCategory[tx.category] = (expenseByCategory[tx.category] || 0) + tx.amount;
    }
  }
  
  for (const budget of budgets) {
    const spent = expenseByCategory[budget.category] || 0;
    if (spent > budget.amount) {
      const existing = notifs.find(n => 
        n.title.includes('বাজেট সতর্কতা') && 
        n.body.includes(budget.category)
      );
      if (!existing) {
        addNotification({
          icon: '⚠️',
          color: '#FDECEA',
          title: 'বাজেট সতর্কতা',
          body: `${budget.category} বিভাগে বাজেট অতিক্রম করেছে (${Math.round((spent / budget.amount) * 100)}%)`,
          time: 'এখনই'
        });
      }
    }
  }
  
  // Check for upcoming bills
  const bills = store.bills || [];
  for (const bill of bills) {
    if (bill.paid) continue;
    if (bill.urgent && !bill.notified) {
      addNotification({
        icon: '📅',
        color: '#FEF3C7',
        title: 'বিল রিমাইন্ডার',
        body: `${bill.name} - ${bill.due}`,
        time: 'এখনই'
      });
      bill.notified = true;
    }
  }
  store.bills = bills;
}

// ─── Refresh API ────────────────────────────────────────────

export function refreshNotifs() {
  renderNotifs();
  updateNdot();
}

// ─── Global exports ─────────────────────────────────────────

window.markAllRead = markAllRead;

// ─── Subscribe to store changes ─────────────────────────────

store.subscribe(() => {
  updateNdot();

  const notifsScreen = document.getElementById('s-notifications');
  if (notifsScreen && notifsScreen.classList.contains('active')) {
    renderNotifs();
  }
});

// Run auto notifications periodically
setInterval(generateAutoNotifications, 60000); // Every minute

console.info('✓ notifications.js loaded');