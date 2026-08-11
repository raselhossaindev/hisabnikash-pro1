// ui/assets.js
import store from '../data/store.js';
import { fmt, fmtFull, bn, escapeHtml } from '../helpers/formatters.js';
import { drawPie } from '../helpers/charts.js';
import { PIE_COLORS } from '../constants/config.js';

// ─── DOM Cache ──────────────────────────────────────────────

const DOM_CACHE = new Map();

function getElement(id) {
  if (!DOM_CACHE.has(id)) {
    DOM_CACHE.set(id, document.getElementById(id));
  }
  return DOM_CACHE.get(id);
}

// ─── Calculate Summary ──────────────────────────────────────

function calculateAssets() {
  const assets = store.assets || [];
  const liabilities = store.liabilities || [];

  const assetTotal = assets.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
  const liabilityTotal = liabilities.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
  const netWorth = assetTotal - liabilityTotal;
  const total = assetTotal + liabilityTotal;
  const assetPercent = total > 0 ? (assetTotal / total) * 100 : 0;

  return {
    assets,
    liabilities,
    assetTotal,
    liabilityTotal,
    netWorth,
    assetPercent
  };
}

// ─── Render Functions ──────────────────────────────────────

function renderNetWorth(summary) {
  const el = getElement('nw-val');
  if (el) el.textContent = fmtFull(summary.netWorth);

  const assetBar = getElement('nw-ba');
  const liabilityBar = getElement('nw-bl');

  requestAnimationFrame(() => {
    if (assetBar) assetBar.style.width = Math.min(100, summary.assetPercent) + '%';
    if (liabilityBar) liabilityBar.style.width = Math.min(100, 100 - summary.assetPercent) + '%';
  });
}

function renderSparkline(summary) {
  const container = getElement('nw-spark');
  if (!container) return;

  const values = [
    summary.netWorth * 0.93,
    summary.netWorth * 0.95,
    summary.netWorth * 0.97,
    summary.netWorth * 0.99,
    summary.netWorth
  ];

  const max = Math.max(...values, 1);

  container.innerHTML = values.map(value => `
    <div style="flex:1;border-radius:2px 2px 0 0;background:rgba(255,255,255,.45);height:${Math.max(4, Math.round((value / max) * 26))}px;"></div>
  `).join('');
}

function renderPieChart(summary) {
  const values = summary.assets.map(item => Number(item.value) || 0);

  drawPie(
    'asset-cv',
    values,
    PIE_COLORS,
    summary.assets.map(item => item.name),
    'সম্পদ'
  );
}

function renderAssetCard(asset, total) {
  const percent = total > 0 ? Math.round((Number(asset.value) / total) * 100) : 0;

  return `
    <div class="aitem">
      <div class="aico" style="background:${asset.color || '#F1F5F9'}">
        ${asset.icon || '💰'}
      </div>
      <div class="a-body">
        <div class="a-nm">${escapeHtml(asset.name)}</div>
        <div class="a-type">${escapeHtml(asset.type || 'সম্পদ')}</div>
        <div class="a-bar">
          <div class="a-fill" style="width:${percent}%;background:var(--g5);"></div>
        </div>
      </div>
      <div class="a-r">
        <div class="a-val" style="color:var(--g6)">${fmt(asset.value)}</div>
        <div class="a-pct">${bn(percent)}%</div>
      </div>
    </div>
  `;
}

function renderLiabilityCard(item, total) {
  const percent = total > 0 ? Math.round((Number(item.value) / total) * 100) : 0;

  return `
    <div class="aitem">
      <div class="aico" style="background:${item.color || '#FDECEA'}">
        ${item.icon || '📉'}
      </div>
      <div class="a-body">
        <div class="a-nm">${escapeHtml(item.name)}</div>
        <div class="a-type">${escapeHtml(item.type || 'দায়')}</div>
        <div class="a-bar">
          <div class="a-fill" style="width:${percent}%;background:var(--red);"></div>
        </div>
      </div>
      <div class="a-r">
        <div class="a-val" style="color:var(--red)">−${fmt(item.value)}</div>
        <div class="a-pct">${bn(percent)}%</div>
      </div>
    </div>
  `;
}

function renderAssetList(summary) {
  const container = getElement('asset-list');
  if (!container) return;

  if (!summary.assets || summary.assets.length === 0) {
    container.innerHTML = `
      <div class="empty">
        <div class="eico">💰</div>
        <h3>কোন সম্পদ নেই</h3>
        <p>প্রথম সম্পদ যোগ করুন</p>
      </div>
    `;
    return;
  }

  container.innerHTML = summary.assets
    .map(asset => renderAssetCard(asset, summary.assetTotal))
    .join('');
}

function renderLiabilityList(summary) {
  const container = getElement('liab-list');
  if (!container) return;

  if (!summary.liabilities || summary.liabilities.length === 0) {
    container.innerHTML = `
      <div class="empty">
        <div class="eico">📉</div>
        <h3>কোন দায় নেই</h3>
        <p>অভিনন্দন! আপনার কোনো দায় নেই।</p>
      </div>
    `;
    return;
  }

  container.innerHTML = summary.liabilities
    .map(item => renderLiabilityCard(item, summary.liabilityTotal))
    .join('');
}

function renderSummary(summary) {
  // Update any summary elements if they exist
  const assetTotal = getElement('asset-total');
  const liabTotal = getElement('liab-total');
  const netWorth = getElement('net-worth-total');

  if (assetTotal) assetTotal.textContent = fmtFull(summary.assetTotal);
  if (liabTotal) liabTotal.textContent = fmtFull(summary.liabilityTotal);
  if (netWorth) netWorth.textContent = fmtFull(summary.netWorth);
}

// ─── Event Binding ──────────────────────────────────────────

let assetEventsBound = false;

function bindAssetEvents() {
  if (assetEventsBound) return;
  assetEventsBound = true;

  // Future: Add click handlers for asset/liability items
  document.addEventListener('click', (event) => {
    const item = event.target.closest('.aitem');
    if (item) {
      // Future: Open asset detail
    }
  });
}

// ─── Main Render ────────────────────────────────────────────

export function renderAssets() {
  const summary = calculateAssets();

  renderSummary(summary);
  renderNetWorth(summary);
  renderSparkline(summary);
  renderPieChart(summary);
  renderAssetList(summary);
  renderLiabilityList(summary);
  bindAssetEvents();
}

// ─── Refresh API ────────────────────────────────────────────

export function refreshAssets() {
  renderAssets();
}

// ─── Subscribe to store changes ─────────────────────────────

store.subscribe(() => {
  const assetsScreen = document.getElementById('s-assets');
  if (assetsScreen && assetsScreen.classList.contains('active')) {
    renderAssets();
  }
});

console.info('✓ assets.js loaded');