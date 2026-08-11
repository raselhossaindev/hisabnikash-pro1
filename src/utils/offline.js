// src/utils/offline.js
export function initOfflineSupport() {
  console.log('📡 Offline support initialized');
}

export function isOnline() {
  return navigator.onLine;
}

export function getOfflineStatus() {
  return {
    online: navigator.onLine,
    pendingSync: 0
  };
}