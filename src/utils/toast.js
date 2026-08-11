// utils/toast.js
let toastTimeout = null;
let toastContainer = null;

function getToastContainer() {
  if (!toastContainer) {
    toastContainer = document.getElementById('tw');
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.id = 'tw';
      toastContainer.className = 'toast-wrap';
      document.body.appendChild(toastContainer);
    }
  }
  return toastContainer;
}

/**
 * Show a toast notification
 * @param {string} msg - Message to display
 * @param {string} type - 'ok' | 'err' | 'warn' | 'info'
 */
export function toast(msg, type = 'ok') {
  const wrap = getToastContainer();
  if (!wrap) return;

  const t = document.createElement('div');
  t.className = 'toast';
  if (type) t.classList.add(type);
  
  // Add icon based on type
  const iconMap = {
    ok: '✅',
    err: '❌',
    warn: '⚠️',
    info: 'ℹ️'
  };
  
  t.textContent = (iconMap[type] || '') + ' ' + (msg || 'নোটিফিকেশন');
  wrap.appendChild(t);

  // Clear existing timeout
  if (toastTimeout) {
    clearTimeout(toastTimeout);
  }

  // Auto-remove after delay
  toastTimeout = setTimeout(() => {
    try {
      if (t.parentNode) {
        t.parentNode.removeChild(t);
      }
    } catch (e) {
      // Ignore
    }
    toastTimeout = null;
  }, 2800);
}

/**
 * Show a success toast
 * @param {string} msg
 */
export function toastSuccess(msg) {
  toast(msg, 'ok');
}

/**
 * Show an error toast
 * @param {string} msg
 */
export function toastError(msg) {
  toast(msg, 'err');
}

/**
 * Show a warning toast
 * @param {string} msg
 */
export function toastWarning(msg) {
  toast(msg, 'warn');
}

/**
 * Show an info toast
 * @param {string} msg
 */
export function toastInfo(msg) {
  toast(msg, 'info');
}

// Make globally accessible
window.toast = toast;
window.toastSuccess = toastSuccess;
window.toastError = toastError;
window.toastWarning = toastWarning;
window.toastInfo = toastInfo;