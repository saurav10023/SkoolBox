export const CORE_CATEGORIES = ["uniform", "bag", "stationery", "socks"];

const CATEGORY_ALIASES = {
  stationary: "stationery",
  stationeries: "stationery",
  uniforms: "uniform",
  bags: "bag",
  sock: "socks",
};

export const normalizeCategory = (value) => {
  const key = String(value || "").trim().toLowerCase();
  if (!key) return "";
  return CATEGORY_ALIASES[key] || key;
};

export const getCategoryQueryAliases = (category) => {
  const norm = normalizeCategory(category);
  if (!norm) return [];
  return norm === "stationery" ? ["stationery", "stationary"] : [norm];
};

export const dedupeProducts = (lists) => {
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

export const getVariantTerm = (category) =>
  normalizeCategory(category) === "stationery"
    ? { singular: "Option", plural: "Options", lower: "option", lowerPlural: "options" }
    : { singular: "Size", plural: "Sizes", lower: "size", lowerPlural: "sizes" };

export const isSetProduct = (product) => /set/i.test(product?.name || "");
