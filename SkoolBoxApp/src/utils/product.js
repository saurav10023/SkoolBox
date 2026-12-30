// src/utils/product.js

export const CORE_CATEGORIES = ['uniform', 'bag', 'stationery', 'socks'];

const CATEGORY_ALIASES = {
  stationary: 'stationery',
  stationeries: 'stationery',
  uniforms: 'uniform',
  bags: 'bag',
  sock: 'socks',
};

export const normalizeCategory = value => {
  const key = String(value || '').trim().toLowerCase();
  if (!key) return '';
  return CATEGORY_ALIASES[key] || key;
};

export const getCategoryQueryAliases = category => {
  const norm = normalizeCategory(category);
  if (!norm) return [];
  return norm === 'stationery' ? ['stationery', 'stationary'] : [norm];
};

export const getVariantTerm = category =>
  normalizeCategory(category) === 'stationery'
    ? { singular: 'Option', plural: 'Options', lower: 'option', lowerPlural: 'options' }
    : { singular: 'Size', plural: 'Sizes', lower: 'size', lowerPlural: 'sizes' };

export const dedupeProducts = lists => {
  const seen = new Set();
  const merged = [];
  for (const list of lists) {
    for (const item of list || []) {
      const id = item?._id;
      if (id && seen.has(id)) continue;
      if (id) seen.add(id);
      merged.push(item);
    }
  }
  return merged;
};

// A product is a "set" if the word "set" appears anywhere in its name
export const isSetProduct = p => /set/i.test(p.name || '');

export const getMinPrice = p =>
  p.sizes?.length ? Math.min(...p.sizes.map(s => Number(s.price))) : null;

// stock may arrive as a string ("0"), so always coerce with Number()
export const isProductOutOfStock = p =>
  !p.sizes?.length || p.sizes.every(s => Number(s.stock) <= 0);
