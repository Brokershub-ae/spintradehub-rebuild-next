const COMPARE_KEY = 'sth-compare-products';
export const MAX_COMPARE_ITEMS = 4;

export type CompareProduct = {
  id: string;
  productName: string;
  brand?: string;
  modelNumber?: string;
  category?: string;
  price?: string;
  location?: string;
  imageUri?: string;
};

export function readCompareProducts(): CompareProduct[] {
  if (typeof window === 'undefined') return [];
  try {
    const items = JSON.parse(window.localStorage.getItem(COMPARE_KEY) || '[]');
    return Array.isArray(items) ? items.slice(0, MAX_COMPARE_ITEMS) : [];
  } catch {
    return [];
  }
}

export function saveCompareProducts(products: CompareProduct[]) {
  window.localStorage.setItem(COMPARE_KEY, JSON.stringify(products.slice(0, MAX_COMPARE_ITEMS)));
  window.dispatchEvent(new CustomEvent('sth:compare', { detail: products }));
}

export function toggleCompareProduct(product: CompareProduct) {
  const items = readCompareProducts();
  const exists = items.some(item => item.id === product.id);
  if (exists) {
    saveCompareProducts(items.filter(item => item.id !== product.id));
    return false;
  }
  if (items.length >= MAX_COMPARE_ITEMS) {
    throw new Error(`Compare up to ${MAX_COMPARE_ITEMS} products at a time.`);
  }
  saveCompareProducts([...items, product]);
  return true;
}
