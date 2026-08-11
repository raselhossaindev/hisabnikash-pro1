// components/notification-item.js
import { escapeHtml, formatRelativeTime } from '../helpers/formatters.js';

/**
 * Generate a notification item HTML
 * @param {Object} notif - Notification object
 * @param {number} index - Index in the notifications array
 * @returns {string} HTML string
 */
export function notifItem(notif, index) {
  if (!notif) return '';

  const time = notif.time || formatRelativeTime(notif.createdAt || new Date().toISOString());
  const icon = notif.icon || '📬';
  const color = notif.color || '#F1F5F9';

  return `
    <div class="notif-item${notif.unread ? ' unrd' : ''}" data-index="${index}">
      <div class="notif-ico" style="background:${color}">
        ${icon}
      </div>
      <div style="flex:1">
        <div class="notif-title">
          ${escapeHtml(notif.title || 'বিজ্ঞপ্তি')}
          ${notif.unread ? '<span class="undot"></span>' : ''}
        </div>
        <div class="notif-body">${escapeHtml(notif.body || '')}</div>
        <div class="notif-time">${escapeHtml(time)}</div>
      </div>
    </div>
  `;
}

/**
 * Generate a list of notification items
 * @param {Object[]} notifications - Array of notification objects
 * @returns {string} HTML string
 */
export function notifItemList(notifications) {
  if (!notifications || notifications.length === 0) {
    return `
      <div class="empty">
        <div class="eico">📭</div>
        <h3>কোন বিজ্ঞপ্তি নেই</h3>
        <p>সব পড়া হয়েছে</p>
      </div>
    `;
  }

  // Sort by unread first, then by date
  const sorted = [...notifications].sort((a, b) => {
    if (a.unread && !b.unread) return -1;
    if (!a.unread && b.unread) return 1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  return sorted.map((notif, index) => notifItem(notif, index)).join('');
}

/**
 * Get unread count
 * @param {Object[]} notifications - Array of notification objects
 * @returns {number}
 */
export function getUnreadCount(notifications) {
  return notifications.filter(n => n.unread).length;
}

/**
 * Mark a notification as read
 * @param {Object[]} notifications - Array of notification objects
 * @param {number} index - Index to mark
 * @returns {Object[]} Updated notifications
 */
export function markNotificationRead(notifications, index) {
  const updated = [...notifications];
  if (updated[index]) {
    updated[index] = { ...updated[index], unread: false };
  }
  return updated;
}

/**
 * Mark all notifications as read
 * @param {Object[]} notifications - Array of notification objects
 * @returns {Object[]} Updated notifications
 */
export function markAllNotificationsRead(notifications) {
  return notifications.map(n => ({ ...n, unread: false }));
}