'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { getHomeProducts, type HomeProduct } from '@/lib/homepage-products';
import styles from './HomeDiscovery.module.css';
import RecentlyViewed from './RecentlyViewed';
import HomepageSaveButton from './HomepageSaveButton';
import DisplayPrice from './DisplayPrice';
export default function HomeDiscovery({ afterProducts }: { afterProducts?: ReactNode } = {}) {
  const [products, setProducts] = useState<HomeProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const productsRef = useRef<HTMLDivElement | null>(null);

  const scrollProducts = (direction: number) => {
    const el = productsRef.current;
    if (el) el.scrollBy({ left: direction * Math.round(el.clientWidth * 0.8), behavior: 'smooth' });
  };
  useEffect(() => {
    let cancelled = false;
    getHomeProducts().then((items) => {
      if (!cancelled) setProducts(items);
    }).catch((error) => {
      console.error('Unable to load homepage products:', error);
      if (!cancelled) setLoadError(true);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  return (
    <>
      <RecentlyViewed />
      <section className={styles.section} aria-labelledby="latest-products-heading">
        <div className={styles.heading}>
          <h2 id="latest-products-heading">Latest products</h2>
          <Link href="/feed">View all products →</Link>
        </div>
        {loading ? <div className={styles.productSkeletons} role="status" aria-label="Loading latest products">
          {Array.from({ length: 3 }, (_, index) => <div key={index} className={styles.productSkeleton}><span /><span /><span /></div>)}
        </div> :
          loadError ? <p role="alert">Unable to load products. Please refresh to try again.</p> :
          products.length === 0 ? <p>No products available yet. <Link href="/create-post">Be the first to list a product.</Link></p> :
          <div className={styles.carousel}>
          <div className={styles.products} ref={productsRef}>
            {products.slice(0, 6).map((product) => (
              <article key={product.id} className={styles.product}>
              <Link href={`/${encodeURIComponent(product.id)}`}>
                {product.imageUri ? <img src={product.imageUri} alt={product.productName} className={styles.image} loading="lazy" /> :
                  <div className={styles.image}>No photo available</div>}
                <div className={styles.body}>
                  <h3>{product.productName}</h3>
                  <strong><DisplayPrice value={product.price} fallback="Contact for price" /></strong>
                  <p>{product.location || 'Location not provided'}</p>
                  <span>View product →</span>
                </div>
              </Link>
              <HomepageSaveButton product={product} />
              </article>
            ))}
          </div>
          <button type="button" className={`${styles.carouselNav} ${styles.carouselNavLeft}`} aria-label="Scroll products left" onClick={() => scrollProducts(-1)}>‹</button>
          <button type="button" className={`${styles.carouselNav} ${styles.carouselNavRight}`} aria-label="Scroll products right" onClick={() => scrollProducts(1)}>›</button>
          </div>}
      </section>

      {afterProducts}
    </>
  );
}
