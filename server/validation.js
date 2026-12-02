function validPath(value) {
  return typeof value === 'string' && /^\/(?:assets|media)\/[a-zA-Z0-9_.-]+$/.test(value);
}

export function validate(state) {
  if (!state || typeof state !== 'object') return false;
  const short = (value, max = 140) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
  if (!short(state.title) || !short(state.description, 1000) || !/^\d{10,15}$/.test(state.whatsapp) ||
      !validPath(state.bannerDesktop) || !validPath(state.bannerMobile) ||
      !Array.isArray(state.categories) || state.categories.length < 1 || state.categories.length > 60 ||
      !Array.isArray(state.products) || state.products.length > 500) return false;
  const names = new Set();
  for (const category of state.categories) {
    if (!short(category.name, 50) || names.has(category.name) || (category.icon && !validPath(category.icon)) ||
        typeof category.symbol !== 'string' || category.symbol.length > 12) return false;
    names.add(category.name);
  }
  const ids = new Set();
  for (const item of state.products) {
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(item.id) || ids.has(item.id) || !short(item.name) ||
        !names.has(item.category) || !validPath(item.cover) ||
        !Number.isFinite(item.price) || item.price < 0 || item.price > 1000000 ||
        !Number.isFinite(item.oldPrice) || item.oldPrice < item.price || item.oldPrice > 1000000 ||
        !Array.isArray(item.gallery) || item.gallery.length > 60 || !item.gallery.every(validPath)) return false;
    ids.add(item.id);
  }
  return true;
}

