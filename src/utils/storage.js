// utils/storage.js
export function loadData(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (error) {
    console.warn('Failed to load data:', error);
    return null;
  }
}

export function saveData(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (error) {
    if (error.name === 'QuotaExceededError') {
      console.error('Storage quota exceeded');
    }
    console.error('Failed to save data:', error);
    return false;
  }
}

export function removeData(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error('Failed to remove data:', error);
    return false;
  }
}

export function clearAllData() {
  try {
    localStorage.clear();
    return true;
  } catch (error) {
    console.error('Failed to clear data:', error);
    return false;
  }
}

export function getStorageSize() {
  try {
    let total = 0;
    for (let key in localStorage) {
      if (localStorage.hasOwnProperty(key)) {
        total += localStorage[key].length * 2; // UTF-16
      }
    }
    return total;
  } catch (error) {
    console.error('Failed to get storage size:', error);
    return 0;
  }
}

export function getItemCount() {
  try {
    return localStorage.length;
  } catch (error) {
    return 0;
  }
}

export function getStorageUsagePercent() {
  const maxSize = 5 * 1024 * 1024; // 5MB
  const currentSize = getStorageSize();
  return Math.min(100, Math.round((currentSize / maxSize) * 100));
}