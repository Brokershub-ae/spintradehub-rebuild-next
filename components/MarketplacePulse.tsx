'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { getHomeProducts, type HomeProduct } from '@/lib/homepage-products';

export default function MarketplacePulse() {
  const [products, setProducts] = useState<HomeProduct[]>([]);
  useEffect(() => {
    getHomeProducts().then(setProducts).catch(error => console.error('Unable to load marketplace pulse:', error));
  }, []);

  const pulse = useMemo(() => {
    const categories = new Map<string, number>();
    const brands = new Map<string, number>();
    const countries = new Map<string, number>();
    products.forEach(product => {
      if (product.category) categories.set(product.category, (categories.get(product.category) || 0) + 1);
      if (product.brand) brands.set(product.brand, (brands.get(product.brand) || 0) + 1);
      if (product.location) countries.set(product.location, (countries.get(product.location) || 0) + 1);
    });
    const rank = (map: Map<string, number>) => [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    return { categories: rank(categories), brands: rank(brands), countries: rank(countries) };
  }, [products]);

  if (!products.length) return null;
  return (
    <section className="marketplace-pulse" aria-labelledby="marketplace-pulse-title">
      <div>
        <p className="assistant-kicker">Live marketplace activity</p>
        <h2 id="marketplace-pulse-title">Latest catalog activity</h2>
      </div>
      <div className="pulse-columns">
        <div><h3>Trending categories</h3>{pulse.categories.map(([name, count]) => <Link key={name} href={`/feed?category=${encodeURIComponent(name)}`}>{name}<span>{count} listings</span></Link>)}</div>
        <div><h3>Popular brands</h3>{pulse.brands.map(([name, count]) => <Link key={name} href={`/feed?brand=${encodeURIComponent(name)}`}>{name}<span>{count} listings</span></Link>)}</div>
        <div><h3>Active locations</h3>{pulse.countries.map(([name, count]) => <Link key={name} href={`/feed?country=${encodeURIComponent(name)}`}>{name}<span>{count} listings</span></Link>)}</div>
      </div>
    </section>
  );
}
