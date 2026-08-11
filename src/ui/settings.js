// ui/settings.js
import store from '../data/store.js';
import { toast } from '../utils/toast.js';
import { haptic } from '../utils/effects.js';
import { EXPORT_FILES } from '../constants/config.js';
import { pinManager } from '../security/pin.js';
import { BackupManager } from '../utils/backup.js';
import { getStorageSize, getItemCount } from '../utils/storage.js';

// ─── DOM Cache ──────────────────────────────────────────────

const DOM_CACHE = new Map();

function getElement(id) {
  if (!DOM_CACHE.has(id)) {
    DOM_CACHE.set(id, document.getElementById(id));
  }
  return DOM_CACHE.get(id);
}

// ─── Backup Manager ─────────────────────────────────────────

const backupManager = new BackupManager(store);

// ─── Export Functions ──────────────────────────────────────

export function exportCSV() {
  try {
    const txs = store.transactions || [];

    if (!txs.length) {
      toast('কোনো ডেটা নেই', 'warn');
      return;
    }

    const headers = ['আইডি', 'ধরন', 'বিবরণ', 'বিভাগ', 'পরিমাণ', 'তারিখ', 'নোট', 'হালাল'];
    const rows = txs.filter(t => !t.deleted).map(tx => [
      tx.id || '',
      tx.type || '',
      tx.description || '',
      tx.category || '',
      tx.amount || 0,
      tx.date || '',
      tx.note || '',
      tx.halal ? 'হ্যাঁ' : 'না'
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hisabnikash_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast('✓ CSV রপ্তানি হয়েছে', 'ok');
  } catch (err) {
    console.error('CSV export error:', err);
    toast('CSV রপ্তানি ব্যর্থ', 'err');
  }
}

export function exportJSON() {
  try {
    const backup = backupManager.createBackup('Manual Export');
    if (backup) {
      backupManager.downloadBackup(backup);
    }
  } catch (err) {
    console.error('JSON export error:', err);
    toast('JSON রপ্তানি ব্যর্থ', 'err');
  }
}

export function exportPDF() {
  try {
    const txs = store.transactions || [];
    const income = txs.filter(t => !t.deleted && (t.type === 'income' || t.type === 'debt_collected'))
      .reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const expense = txs.filter(t => !t.deleted && (t.type === 'expense' || t.type === 'debt_given' || t.type === 'debt_repaid'))
      .reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const donation = txs.filter(t => !t.deleted && t.type === 'donation')
      .reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const saving = income - expense;

    const dateStr = new Date().toLocaleDateString('bn-BD', { 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric' 
    });

    // Create printable report
    const printWindow = window.open('', '_blank', 'width=800,height=600');
    if (!printWindow) {
      toast('পপআপ ব্লকার চেক করুন', 'err');
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>হিসাবনিকাশ রিপোর্ট</title>
        <style>
          * { margin:0; padding:0; box-sizing:border-box; }
          body { font-family: 'Hind Siliguri', sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
          h1 { text-align: center; color: #0F3D24; font-size: 28px; }
          .header { text-align: center; color: #64748B; margin-bottom: 30px; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th { background: #0F3D24; color: white; padding: 10px; text-align: left; }
          td { padding: 8px 10px; border-bottom: 1px solid #E2E8F0; }
          .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin: 20px 0; }
          .summary-item { background: #F1F5F9; padding: 15px; border-radius: 8px; text-align: center; }
          .summary-item .label { font-size: 12px; color: #64748B; }
          .summary-item .value { font-size: 18px; font-weight: 700; color: #0F172A; }
          .positive { color: #2D9E5F; }
          .negative { color: #C0392B; }
          .footer { text-align: center; color: #94A3B8; font-size: 12px; margin-top: 30px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
          .no-print { display: block; margin-bottom: 20px; }
          @media print { .no-print { display: none; } }
        </style>
      </head>
      <body>
        <button onclick="window.print()" class="no-print" style="padding:10px 20px;background:#0F3D24;color:#fff;border:none;border-radius:8px;cursor:pointer;">🖨️ প্রিন্ট করুন</button>
        <h1>📊 হিসাবনিকাশ</h1>
        <div class="header">আর্থিক প্রতিবেদন — ${dateStr}</div>

        <div class="summary">
          <div class="summary-item">
            <div class="label">মোট আয়</div>
            <div class="value positive">${income.toLocaleString()} ৳</div>
          </div>
          <div class="summary-item">
            <div class="label">মোট ব্যয়</div>
            <div class="value negative">${expense.toLocaleString()} ৳</div>
          </div>
          <div class="summary-item">
            <div class="label">মোট সঞ্চয়</div>
            <div class="value ${saving >= 0 ? 'positive' : 'negative'}">${saving.toLocaleString()} ৳</div>
          </div>
          <div class="summary-item">
            <div class="label">মোট দান</div>
            <div class="value positive">${donation.toLocaleString()} ৳</div>
          </div>
        </div>

        <h3>📋 লেনদেনের তালিকা</h3>
        <table>
          <thead>
            <tr>
              <th>তারিখ</th>
              <th>বিবরণ</th>
              <th>বিভাগ</th>
              <th>ধরন</th>
              <th style="text-align:right">পরিমাণ</th>
            </tr>
          </thead>
          <tbody>
            ${txs.filter(t => !t.deleted).slice(0, 50).map(tx => `
              <tr>
                <td>${tx.date || ''}</td>
                <td>${tx.description || ''}</td>
                <td>${tx.category || ''}</td>
                <td>${tx.type || ''}</td>
                <td style="text-align:right">${(Number(tx.amount) || 0).toLocaleString()} ৳</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        ${txs.filter(t => !t.deleted).length > 50 ? `<p style="color:#94A3B8;">* ${txs.filter(t => !t.deleted).length - 50}টি লেনদেন দেখানো হয়নি</p>` : ''}

        <div class="footer">
          ${dateStr}<br>
          📊 হিসাবনিকাশ — v${APP_VERSION || '1.0.0'}
        </div>
      </body>
      </html>
    `);
    
    printWindow.document.close();
    toast('📄 PDF রিপোর্ট প্রস্তুত', 'ok');
  } catch (err) {
    console.error('PDF export error:', err);
    toast('PDF রপ্তানি ব্যর্থ', 'err');
  }
}

// ─── Reset Data ────────────────────────────────────────────

export function resetData() {
  if (!confirm('আপনি কি নিশ্চিত যে সব ডেটা মুছে ফেলতে চান? এই কাজটি ফিরিয়ে আনা যাবে না।')) {
    return;
  }

  if (!confirm('সব ডেটা স্থায়ীভাবে মুছে যাবে। আবার নিশ্চিত করুন।')) {
    return;
  }

  try {
    haptic('medium');
    store.reset();
    toast('✓ সব ডেটা রিসেট করা হয়েছে', 'warn');

    setTimeout(() => {
      window.location.reload();
    }, 1500);
  } catch (err) {
    console.error('Reset error:', err);
    toast('ডেটা রিসেট করতে ব্যর্থ', 'err');
  }
}

// ─── Clear Data ────────────────────────────────────────────

export function clearAllData() {
  if (!confirm('সব ডেটা মুছে ফেলতে চান? এটি ফিরিয়ে আনা যাবে না।')) {
    return;
  }

  try {
    haptic('medium');
    store.clear();
    toast('✓ সব ডেটা মুছে ফেলা হয়েছে', 'warn');

    setTimeout(() => {
      window.location.reload();
    }, 1500);
  } catch (err) {
    console.error('Clear error:', err);
    toast('ডেটা মুছতে ব্যর্থ', 'err');
  }
}

// ─── Show PIN Screen ──────────────────────────────────────

export function showPinScreen() {
  const pinScreen = document.getElementById('pin-screen');
  if (pinScreen) {
    pinScreen.style.display = 'flex';
    pinScreen.classList.add('show');
  }
}

// ─── Render Settings ──────────────────────────────────────

export function renderSettings() {
  // Update user info from profile
  const profile = store.profile || { name: 'ব্যবহারকারী', email: '' };
  const nameEl = document.querySelector('#s-settings .prof-name');
  const emailEl = document.querySelector('#s-settings .prof-email');
  const phoneEl = document.querySelector('#s-settings .prof-phone');

  if (nameEl) nameEl.textContent = profile.name || 'ব্যবহারকারী';
  if (emailEl) emailEl.textContent = profile.email || 'ব্যক্তিগত অ্যাকাউন্ট';
  if (phoneEl) phoneEl.textContent = profile.phone || '+৮৮০ ১৭১২-৩৪৫৬৭৮';

  // Update storage info
  const storageInfo = document.querySelector('#s-settings .storage-info');
  if (storageInfo) {
    try {
      const size = getItemCount();
      storageInfo.textContent = `${size}টি আইটেম সংরক্ষিত`;
    } catch (e) {
      storageInfo.textContent = 'N/A';
    }
  }

  // Update PIN status
  const pinStatus = document.querySelector('#s-settings .pin-status');
  if (pinStatus) {
    const isSet = pinManager.isPinSet();
    pinStatus.textContent = isSet ? '✓ সেট করা আছে' : '✗ সেট করা নেই';
    pinStatus.style.color = isSet ? 'var(--g6)' : 'var(--red)';
  }

  // Update backup info
  const backupInfo = document.querySelector('#s-settings .backup-info');
  if (backupInfo) {
    const stats = backupManager.getStats();
    backupInfo.textContent = stats.hasBackup ? `শেষ ব্যাকআপ: ${stats.latestBackup}` : 'কোন ব্যাকআপ নেই';
  }
}

// ─── Import Backup ─────────────────────────────────────────

export function importBackup(file) {
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const data = JSON.parse(e.target.result);
      const result = await backupManager.importBackupFile(file);
      if (result) {
        const restored = backupManager.restoreBackup(result);
        if (restored) {
          toast('✅ ব্যাকআপ রিস্টোর হয়েছে', 'ok');
          setTimeout(() => window.location.reload(), 1500);
        }
      }
    } catch (err) {
      console.error('Import error:', err);
      toast('❌ ব্যাকআপ ইম্পোর্ট ব্যর্থ: ' + err.message, 'err');
    }
  };
  reader.readAsText(file);
}

// ─── Refresh API ────────────────────────────────────────────

export function refreshSettings() {
  renderSettings();
}

// ─── Global exports ─────────────────────────────────────────

window.exportCSV = exportCSV;
window.exportJSON = exportJSON;
window.exportPDF = exportPDF;
window.resetData = resetData;
window.clearAllData = clearAllData;
window.showPinScreen = showPinScreen;
window.importBackup = importBackup;

// ─── Subscribe to store changes ─────────────────────────────

store.subscribe(() => {
  const settingsScreen = document.getElementById('s-settings');
  if (settingsScreen && settingsScreen.classList.contains('active')) {
    renderSettings();
  }
});

console.info('✓ settings.js loaded');