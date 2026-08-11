// helpers/nisab.js
import { GOLD_GRAM_NISAB, SILVER_GRAM_NISAB } from '../constants/config.js';

const NISAB_API_URL = 'https://api.as-sunnah.com/gold-price';

/**
 * Fetch current gold and silver prices
 * @returns {Promise<Object>}
 */
export async function fetchNisabValues() {
  try {
    const response = await fetch(NISAB_API_URL);
    if (!response.ok) throw new Error('Failed to fetch');
    const data = await response.json();
    
    const goldPricePerGram = data.price || 8500;
    const silverPricePerGram = data.silverPrice || 140;
    const nisabGold = goldPricePerGram * GOLD_GRAM_NISAB;
    const nisabSilver = silverPricePerGram * SILVER_GRAM_NISAB;
    
    return {
      goldPrice: goldPricePerGram,
      silverPrice: silverPricePerGram,
      nisabGold,
      nisabSilver,
      selected: 'gold',
      lastUpdated: new Date().toISOString()
    };
  } catch (error) {
    console.warn('Failed to fetch nisab values, using defaults:', error);
    // Default values as fallback
    return {
      goldPrice: 8500,
      silverPrice: 140,
      nisabGold: 8500 * GOLD_GRAM_NISAB,
      nisabSilver: 140 * SILVER_GRAM_NISAB,
      selected: 'gold',
      lastUpdated: new Date().toISOString()
    };
  }
}

/**
 * Update Nisab UI with fetched values
 * @param {Object} values - Nisab values
 */
export function updateNisabUI(values) {
  const goldEl = document.getElementById('nisabGold');
  const silverEl = document.getElementById('nisabSilver');
  const priceEl = document.getElementById('goldPrice');
  const selectedEl = document.getElementById('nisabSelected');
  const nisabEl = document.getElementById('zkNisab');
  
  if (goldEl) goldEl.textContent = '৳' + values.nisabGold.toLocaleString();
  if (silverEl) silverEl.textContent = '৳' + values.nisabSilver.toLocaleString();
  if (priceEl) priceEl.textContent = '৳' + values.goldPrice.toLocaleString();
  if (selectedEl) selectedEl.textContent = values.selected === 'gold' ? 'সোনা' : 'রুপা';
  if (nisabEl) nisabEl.textContent = '৳' + values.nisabGold.toLocaleString();
}

/**
 * Get Nisab method name in Bengali
 * @param {string} method - 'gold' or 'silver'
 * @returns {string}
 */
export function getNisabMethodName(method) {
  return method === 'gold' ? 'সোনা' : 'রুপা';
}

/**
 * Get Nisab amount for a specific method
 * @param {string} method - 'gold' or 'silver'
 * @param {Object} values - Nisab values
 * @returns {number}
 */
export function getNisabAmount(method, values) {
  if (method === 'silver') {
    return values.nisabSilver || 0;
  }
  return values.nisabGold || 0;
}