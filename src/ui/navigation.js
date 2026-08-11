// src/ui/navigation.js
import { renderHome } from './home.js';
import { renderLedger } from './ledger.js';
import { renderDebt } from '../modules/debt.js';
import { toast } from '../utils/toast.js';
import { haptic } from '../utils/effects.js';

const SCREENS = {
  home: { render: renderHome, label: 'হোম' },
  ledger: { render: renderLedger, label: 'লেনদেন' },
  reports: { render: () => showPlaceholder('প্রতিবেদন'), label: 'প্রতিবেদন' },
  assets: { render: () => showPlaceholder('সম্পদ'), label: 'সম্পদ' },
  savings: { render: () => showPlaceholder('সঞ্চয়'), label: 'সঞ্চয়' },
  goals: { render: () => showPlaceholder('লক্ষ্য'), label: 'লক্ষ্য' },
  islamic: { render: () => showPlaceholder('ইসলামিক'), label: 'ইসলামিক' },
  notifications: { render: () => showPlaceholder('বিজ্ঞপ্তি'), label: 'বিজ্ঞপ্তি' },
  settings: { render: () => showPlaceholder('সেটিংস'), label: 'সেটিংস' },
  debt: { render: renderDebt, label: 'দেনা-পাওনা' }
};

function showPlaceholder(name) {
  const container = document.querySelector(`#s-${name === 'প্রতিবেদন' ? 'reports' : 
    name === 'সম্পদ' ? 'assets' :
    name === 'সঞ্চয়' ? 'savings' :
    name === 'লক্ষ্য' ? 'goals' :
    name === 'ইসলামিক' ? 'islamic' :
    name === 'বিজ্ঞপ্তি' ? 'notifications' :
    name === 'সেটিংস' ? 'settings' : ''} .scroll`);
  if (container) {
    container.innerHTML = `
      <div class="empty" style="padding:60px 20px;">
        <div class="eico" style="font-size:48px;">🚧</div>
        <h3 style="font-size:18px;margin:10px 0;">${name} বিভাগটি শীঘ্রই আসছে</h3>
        <p style="color:var(--n5);">আমরা এই বিভাগে কাজ করছি। ধৈর্যের জন্য ধন্যবাদ।</p>
      </div>
    `;
  }
}

let currentScreen = 'home';
let isTransitioning = false;

export function go(screenName, options = {}) {
  if (!SCREENS[screenName]) {
    console.warn(`Unknown screen: ${screenName}`);
    toast('পৃষ্ঠা পাওয়া যায়নি', 'err');
    return;
  }

  if (screenName === currentScreen && !options.force) {
    try { SCREENS[screenName].render(); } catch (error) { console.error(error); }
    return;
  }

  if (isTransitioning) return;

  haptic('light');
  isTransitioning = true;

  const screens = document.querySelectorAll('.screen');
  const navButtons = document.querySelectorAll('.nav-btn');

  const targetScreen = document.getElementById('s-' + screenName);
  const targetBtn = document.getElementById('nb-' + screenName);

  screens.forEach(s => s.classList.remove('active'));
  if (targetScreen) targetScreen.classList.add('active');

  navButtons.forEach(b => b.classList.remove('on'));
  if (targetBtn) targetBtn.classList.add('on');

  try {
    if (options.params) {
      SCREENS[screenName].render(options.params);
    } else {
      SCREENS[screenName].render();
    }
    currentScreen = screenName;
  } catch (error) {
    console.error(`Error rendering screen "${screenName}":`, error);
    toast('পৃষ্ঠা লোড করতে সমস্যা হয়েছে', 'err');
  }

  try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (error) { window.scrollTo(0, 0); }

  setTimeout(() => { isTransitioning = false; }, 300);
}

window.go = go;

console.info('✓ Navigation initialized');