// constants/categories.js
export const CATEGORIES = {
  income: [
    { id: 'salary', name: 'বেতন', icon: '💼', color: '#2D9E5F' },
    { id: 'business', name: 'ব্যবসা', icon: '🏢', color: '#0B7285' },
    { id: 'investment', name: 'বিনিয়োগ', icon: '📈', color: '#6D28D9' },
    { id: 'gift', name: 'উপহার', icon: '🎁', color: '#D97706' },
    { id: 'rental', name: 'ভাড়া আয়', icon: '🏠', color: '#1ABC9C' },
    { id: 'other_income', name: 'অন্যান্য', icon: '📦', color: '#94A3B8' }
  ],
  expense: [
    { id: 'grocery', name: 'মুদিখানা', icon: '🛒', color: '#E74C3C' },
    { id: 'food', name: 'খাবার', icon: '🍽️', color: '#E67E22' },
    { id: 'transport', name: 'পরিবহন', icon: '🚌', color: '#3498DB' },
    { id: 'rent', name: 'ভাড়া', icon: '🏠', color: '#C0392B' },
    { id: 'health', name: 'স্বাস্থ্য', icon: '💊', color: '#1ABC9C' },
    { id: 'education', name: 'শিক্ষা', icon: '📚', color: '#9B59B6' },
    { id: 'clothing', name: 'পোশাক', icon: '👗', color: '#E91E63' },
    { id: 'utility', name: 'ইউটিলিটি', icon: '⚡', color: '#F1C40F' },
    { id: 'entertainment', name: 'বিনোদন', icon: '🎬', color: '#8E44AD' },
    { id: 'other_expense', name: 'অন্যান্য', icon: '📦', color: '#95A5A6' }
  ],
  donation: [
    { id: 'zakat', name: 'যাকাত', icon: '🕌', color: '#6D28D9' },
    { id: 'sadaqah', name: 'সদকাহ', icon: '🤲', color: '#0B7285' },
    { id: 'fitra', name: 'ফিতরা', icon: '🎯', color: '#D97706' },
    { id: 'charity', name: 'দাতব্য', icon: '🏥', color: '#2D9E5F' },
    { id: 'mosque', name: 'মসজিদ', icon: '📖', color: '#7C3AED' },
    { id: 'family', name: 'পরিবার', icon: '👨‍👩‍👧', color: '#E91E63' }
  ]
};

export const CATEGORY_MAP = {};
Object.values(CATEGORIES).forEach(cats => {
  cats.forEach(cat => {
    CATEGORY_MAP[cat.id] = cat;
  });
});

export function getCategory(id) {
  return CATEGORY_MAP[id] || null;
}

export function getCategoryIcon(id) {
  return CATEGORY_MAP[id]?.icon || '💳';
}

export function getCategoryColor(id) {
  return CATEGORY_MAP[id]?.color || '#94A3B8';
}

export function getCategoryName(id) {
  return CATEGORY_MAP[id]?.name || id;
}

export function getCategoriesByType(type) {
  return CATEGORIES[type] || [];
}