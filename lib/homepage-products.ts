import { collection, doc, getDoc, getDocs, limit, orderBy, query, type DocumentData, type QuerySnapshot } from 'firebase/firestore';
import { db } from './firebase';

export interface HomeProduct {
  id: string;
  productName: string;
  brand: string;
  modelNumber?: string;
  category: string;
  price: string;
  location: string;
  imageUri: string;
  timestamp: number;
}

async function mapPublicProducts(snapshot: QuerySnapshot<DocumentData>) {
  return snapshot.docs.map((doc) => {
    const data = doc.data();
    if (typeof data.productName !== 'string' || !data.productName.trim() ||
        typeof data.timestamp !== 'number' || !Number.isFinite(data.timestamp) || data.timestamp <= 0) {
      throw new Error(`Invalid public product summary: ${doc.id}`);
    }
    const text = (key: string) => typeof data[key] === 'string' ? data[key] : '';
    return {
      id: doc.id, productName: data.productName, timestamp: data.timestamp,
      brand: text('brand'), modelNumber: text('modelNumber'), category: text('category'), price: text('price'),
      location: text('location'), imageUri: text('imageUri'),
    };
  });
}

export async function getHomeProducts(): Promise<HomeProduct[]> {
  return mapPublicProducts(await getDocs(query(
    collection(db, 'publicProducts'), orderBy('timestamp', 'desc'), limit(60)
  )));
}

export async function getPublicProducts(): Promise<HomeProduct[]> {
  return mapPublicProducts(await getDocs(query(
    collection(db, 'publicProducts'), orderBy('timestamp', 'desc')
  )));
}

export async function getPublicProductById(id: string): Promise<HomeProduct | null> {
  const snapshot = await getDoc(doc(db, 'publicProducts', id));
  if (!snapshot.exists()) return null;
  const data = snapshot.data();
  if (typeof data.productName !== 'string' || !data.productName.trim() ||
      typeof data.timestamp !== 'number' || !Number.isFinite(data.timestamp) || data.timestamp <= 0) {
    return null;
  }
  const text = (key: string) => typeof data[key] === 'string' ? data[key] : '';
  return {
    id: snapshot.id,
    productName: data.productName,
    timestamp: data.timestamp,
    brand: text('brand'),
    modelNumber: text('modelNumber'),
    category: text('category'),
    price: text('price'),
    location: text('location'),
    imageUri: text('imageUri'),
  };
}

export function getHomeBrands(products: HomeProduct[]): string[] {
  const brands = new Map<string, string>();
  for (const product of products) {
    const brand = product.brand.trim();
    if (brand && !brands.has(brand.toLowerCase())) brands.set(brand.toLowerCase(), brand);
  }
  return Array.from(brands.values()).sort((a, b) => a.localeCompare(b)).slice(0, 6);
}
