// src/app.js
import store from './data/store.js';
import { go } from './ui/navigation.js';
import { toast } from './utils/toast.js';
import { haptic } from './utils/effects.js';
import { openAdd, closeModal, setType, saveTx, openDet, delTx, dupTx } from './ui/modals.js';
import { initDebt } from './modules/debt.js';

window.go = go;
window.openAdd = openAdd;
window.closeModal = closeModal;
window.setType = setType;
window.saveTx = saveTx;
window.openDet = openDet;
window.delTx = delTx;
window.dupTx = dupTx;
window.toast = toast;

let pinBuf = '';

const b2e = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9' };

function updateNdot() {
  const hasUnread = store.notifications && store.notifications.some(n => n.unread);
  const dot = document.getElementById('ndot');
  if (dot) dot.style.display = hasUnread ? 'block' : 'none';
}

function showPin() {
  pinBuf = '';
  updatePinDots();

  const pinScreen = document.getElementById('pin-screen');
  if (pinScreen) {
    pinScreen.style.display = 'flex';
    pinScreen.classList.add('show');
  }
}

function enterPinDigit(d) {
  if (pinBuf.length >= 4) return;
  haptic('tap');

  const eng = b2e[d] || d;
  pinBuf += eng;
  updatePinDots();

  if (pinBuf.length === 4) {
    setTimeout(checkPin, 300);
  }
}

function deletePinDigit() {
  haptic('tap');
  pinBuf = pinBuf.slice(0, -1);
  updatePinDots();
}

function updatePinDots() {
  for (let i = 0; i < 4; i++) {
    const dot = document.getElementById('pd' + i);
    if (dot) {
      if (i < pinBuf.length) {
        dot.classList.add('fill');
      } else {
        dot.classList.remove('fill');
      }
    }
  }
}

function checkPin() {
  const correctPinEnglish = '1234';

  if (pinBuf === correctPinEnglish) {
    haptic('success');
    unlockApp();
  } else {
    haptic('error');
    toast('ভুল পিন — আবার চেষ্টা করুন', 'err');
    pinBuf = '';
    updatePinDots();

    const pinScreen = document.getElementById('pin-screen');
    if (pinScreen) {
      pinScreen.style.animation = 'none';
      setTimeout(() => {
        pinScreen.style.animation = 'shake 0.4s ease';
      }, 10);
    }
  }
}

function unlockApp() {
  const pinScreen = document.getElementById('pin-screen');
  if (pinScreen) {
    pinScreen.style.display = 'none';
    pinScreen.classList.remove('show');
  }

  const splash = document.getElementById('splash');
  if (splash) {
    splash.classList.add('hide');
  }

  toast('স্বাগতম! 👋', 'ok');

  initDebt();

  store.subscribe(updateNdot);

  go('home');

  updateNdot();

  loadUserProfile();

  setupKeyboardShortcuts();
}

function loadUserProfile() {
  const profile = store.profile || { name: 'ব্যবহারকারী', avatar: null };
  const name = profile.name || 'ব্যবহারকারী';
  const avatar = profile.avatar || 'https://i.pravatar.cc/100?img=12';

  document.querySelectorAll('.user-name, .hero-uname, .prof-name, #profileName, #settingsName').forEach(el => {
    if (el) el.textContent = name;
  });

  const greeting = document.getElementById('heroGreeting');
  if (greeting) {
    const hour = new Date().getHours();
    if (hour < 12) greeting.textContent = 'সুপ্রভাত ☀️';
    else if (hour < 18) greeting.textContent = 'শুভ অপরাহ্ন 🌤️';
    else greeting.textContent = 'শুভ সন্ধ্যা 🌙';
  }

  document.querySelectorAll('.profile-btn img, .profile-header img, #settingsAvatar').forEach(el => {
    if (el) el.src = avatar;
  });
}

window.editProfile = function() {
  const profile = store.profile || { name: 'ব্যবহারকারী' };
  const name = prompt('আপনার নাম লিখুন:', profile.name);
  if (name && name.trim()) {
    store.profile = { ...profile, name: name.trim() };
    loadUserProfile();
    toast('✅ প্রোফাইল আপডেট করা হয়েছে', 'ok');
  }
};

function setupKeyboardShortcuts() {
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'n') {
      event.preventDefault();
      openAdd('ব্যয়');
    }

    if (event.key === 'Escape') {
      document.querySelectorAll('.overlay.open').forEach(el => {
        el.classList.remove('open');
      });
    }

    if ((event.ctrlKey || event.metaKey) && event.key >= '1' && event.key <= '4') {
      const screens = ['home', 'ledger', 'reports', 'debt'];
      const index = parseInt(event.key) - 1;
      if (screens[index]) {
        event.preventDefault();
        go(screens[index]);
      }
    }
  });
}

window.showPin = showPin;
window.PP = enterPinDigit;
window.PD = deletePinDigit;

document.addEventListener('DOMContentLoaded', () => {
  const darkModeBtn = document.getElementById('darkModeBtn');
  if (darkModeBtn) {
    darkModeBtn.addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      document.documentElement.setAttribute('data-theme', isDark ? 'light' : 'dark');
      localStorage.setItem('theme', isDark ? 'light' : 'dark');
      toast(isDark ? '☀️ লাইট মোড' : '🌙 ডার্ক মোড', 'ok');
    });
  }

  const savedTheme = localStorage.getItem('theme');
  if (savedTheme) {
    document.documentElement.setAttribute('data-theme', savedTheme);
  }

  const profileBtn = document.getElementById('profileBtn');
  const profileMenu = document.getElementById('profileMenu');
  if (profileBtn && profileMenu) {
    profileBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      profileMenu.classList.toggle('show');
    });

    document.addEventListener('click', () => {
      profileMenu.classList.remove('show');
    });
  }

  const menuBtn = document.getElementById('menuBtn');
  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      menuBtn.classList.toggle('active');
    });
  }

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      if (confirm('লগআউট করতে চান?')) {
        localStorage.clear();
        window.location.reload();
      }
    });
  }
});

function initApp() {
  setTimeout(() => {
    showPin();
  }, 600);

  loadUserProfile();

  const style = document.createElement('style');
  style.textContent = `
    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      20% { transform: translateX(-20px); }
      40% { transform: translateX(20px); }
      60% { transform: translateX(-10px); }
      80% { transform: translateX(10px); }
    }
  `;
  document.head.appendChild(style);

  console.info('✅ App initialized.');
}

if (document.readyState === 'complete' || document.readyState === 'interactive') {
  initApp();
} else {
  document.addEventListener('DOMContentLoaded', initApp);
}

console.info('✓ app.js loaded');