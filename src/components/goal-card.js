// components/goal-card.js
import { fmtFull, bn, escapeHtml } from '../helpers/formatters.js';

/**
 * Generate a goal card HTML
 * @param {Object} goal - Goal object
 * @param {number} index - Index in the goals array
 * @returns {string} HTML string
 */
export function goalCard(goal, index) {
  if (!goal) return '';

  const pct = Math.min(100, Math.round((goal.saved / goal.target) * 100));
  const remaining = Math.max(0, goal.target - goal.saved);
  const color = goal.color || '#2D9E5F';
  const emoji = goal.emoji || '🎯';

  return `
    <div class="gc" data-index="${index}">
      <div class="gc-top">
        <div class="gc-em">${emoji}</div>
        <div style="flex:1">
          <div class="gc-nm">${escapeHtml(goal.name || 'লক্ষ্য')}</div>
          <div class="gc-tgt">লক্ষ্য: ${fmtFull(goal.target)}</div>
        </div>
        <div class="gc-pct" style="color:${color}">${bn(pct)}%</div>
      </div>

      <div class="gc-prog">
        <div class="gc-fill" style="width:${pct}%;background:${color}"></div>
      </div>

      <div class="gc-stats">
        <div class="gc-stat">
          <div class="gc-slbl">জমা</div>
          <div class="gc-sval">${fmtFull(goal.saved)}</div>
        </div>
        <div class="gc-stat" style="text-align:center">
          <div class="gc-slbl">বাকি</div>
          <div class="gc-sval">${fmtFull(remaining)}</div>
        </div>
        <div class="gc-stat" style="text-align:right">
          <div class="gc-slbl">মাসিক</div>
          <div class="gc-sval">${fmtFull(goal.monthly || 0)}</div>
        </div>
      </div>

      ${goal.months ? `<div class="gc-eta">⏱ আনু. ${bn(goal.months)} মাস বাকি</div>` : ''}

      <div class="gc-acts">
        <button class="gc-btn gc-add" data-action="addGoal" data-index="${index}">+ মাসিক সঞ্চয়</button>
        <button class="gc-btn gc-boost" data-action="boostGoal" data-index="${index}">⚡ বুস্ট করুন</button>
      </div>
    </div>
  `;
}

/**
 * Generate a list of goal cards
 * @param {Object[]} goals - Array of goal objects
 * @returns {string} HTML string
 */
export function goalCardList(goals) {
  if (!goals || goals.length === 0) {
    return `
      <div class="empty">
        <div class="eico">🎯</div>
        <h3>কোন লক্ষ্য নেই</h3>
        <p>নতুন একটি সঞ্চয় লক্ষ্য যোগ করুন</p>
      </div>
    `;
  }

  return goals.map((goal, index) => goalCard(goal, index)).join('');
}

/**
 * Get goal progress percentage
 * @param {Object} goal - Goal object
 * @returns {number}
 */
export function getGoalProgress(goal) {
  if (!goal || goal.target <= 0) return 0;
  return Math.min(100, Math.round((goal.saved / goal.target) * 100));
}

/**
 * Get remaining amount for a goal
 * @param {Object} goal - Goal object
 * @returns {number}
 */
export function getGoalRemaining(goal) {
  if (!goal) return 0;
  return Math.max(0, goal.target - goal.saved);
}

/**
 * Check if a goal is completed
 * @param {Object} goal - Goal object
 * @returns {boolean}
 */
export function isGoalCompleted(goal) {
  return goal ? goal.saved >= goal.target : false;
}

/**
 * Get estimated completion date
 * @param {Object} goal - Goal object
 * @returns {string|null}
 */
export function getGoalCompletionDate(goal) {
  if (!goal || goal.monthly <= 0) return null;
  const remaining = getGoalRemaining(goal);
  const monthsNeeded = Math.ceil(remaining / goal.monthly);
  if (monthsNeeded <= 0) return null;
  
  const date = new Date();
  date.setMonth(date.getMonth() + monthsNeeded);
  return date.toISOString().slice(0, 10);
}