'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { compareUserRatings, getPublicRatedUsers, type PublicRatedUser } from '@/lib/firebase-reviews';
import HomeDiscovery from '@/components/HomeDiscovery';
import { useAuth } from '@/lib/auth-context';
import { trackEvent } from '@/lib/web-analytics';
import OfferSubscription from './OfferSubscription';
import BuyingAssistant from './BuyingAssistant';
import MarketplacePulse from './MarketplacePulse';
import LatestUpdates from './LatestUpdates';
import discoveryStyles from './HomepageExtras.module.css';

const offerBanners = [
  { href: '/feed', src: '/offer-christmas.png', alt: 'December Christmas deals, up to 40% off storewide from 1 to 31 December' },
  { href: '/feed?search=KYK&category=Bearings', src: '/offer-kyk-christmas.gif', alt: 'KYK Bearings Christmas offer - view all KYK bearing products' },
  { href: '/feed?category=V-Belts', src: '/offer-vbelts.png', alt: 'Holiday V-Belt sale - save up to 15% this Christmas' },
  { href: '/feed?category=Lubricants', src: '/offer-lubricants.png', alt: 'Shop deals ending soon - get up to 25% off on lubricants' },
  { href: '/feed?search=KYK&category=Grease', src: '/offer-kyk-grease.png', alt: 'KYK Lubricants year end sale - up to 15% off on grease from 1 to 31 December' },
  {
    href: 'https://play.google.com/store/apps/details?id=dev.rahulsuthar.spintradehub',
    src: '/offer-app.png',
    alt: 'Download the SpinTradeHub Android app',
    external: true,
  },
];

const categories = [
  { label: 'Bearings', icon: '⚙️', description: 'Ball, roller and industrial bearings' },
  { label: 'V-Belts', icon: '🔗', description: 'Power-transmission belts' },
  { label: 'Grease', icon: '🛢️', description: 'Industrial and multipurpose grease' },
  { label: 'Lubricants', icon: '🧴', description: 'Oils and maintenance lubricants' },
  { label: 'Machinery', icon: '🏭', description: 'Equipment and production machinery' },
  { label: 'Accessories', icon: '🧰', description: 'Components, tools and spares' },
];

export default function HomeMarketplaceView() {
  const { user } = useAuth();
  const offersRef = useRef<HTMLDivElement | null>(null);
  const [topRatedUsers, setTopRatedUsers] = useState<PublicRatedUser[]>([]);
  const [loadingRatings, setLoadingRatings] = useState(true);
  const [ratingsError, setRatingsError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getPublicRatedUsers()
      .then((rankedUsers) => {
        rankedUsers.sort(compareUserRatings);
        if (!cancelled) setTopRatedUsers(rankedUsers.slice(0, 4));
      })
      .catch((error) => {
        console.error('Error loading top-rated users:', error);
        if (!cancelled) setRatingsError(true);
      })
      .finally(() => {
        if (!cancelled) setLoadingRatings(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const scrollOffers = (direction: number) => {
    offersRef.current?.scrollBy({
      left: direction * Math.round(offersRef.current.clientWidth * 0.85),
      behavior: 'smooth',
    });
  };

  return (
    <div className={discoveryStyles.home}>
      <a className="skip-link" href="#main-content">Skip to main content</a>

      <header className={discoveryStyles.header}>
        <div className={discoveryStyles.headerRow}>
          <Link href="/" aria-label="SpinTradeHub home">
            <img className={discoveryStyles.logo} src="/logo_latest.png" alt="SpinTradeHub" />
          </Link>

          <nav className={discoveryStyles.headerActions} aria-label="Utility navigation">
            <Link className={discoveryStyles.headerLink} href="/contact">Contact</Link>
            <a
              className={discoveryStyles.headerLink}
              href="https://play.google.com/store/apps/details?id=dev.rahulsuthar.spintradehub"
              target="_blank"
              rel="noopener noreferrer"
            >
              Android app
            </a>
            <Link className={discoveryStyles.headerLink} href={user ? '/profile' : '/login'}>
              {user ? 'My account' : 'Sign in'}
            </Link>
            <details className={discoveryStyles.menu}>
              <summary>Explore <span aria-hidden="true">▼</span></summary>
              <div className={discoveryStyles.menuList}>
                <Link href="/about">About SpinTradeHub</Link>
                <Link href="/features">Platform features</Link>
                <Link href="/network">Buyer & supplier network</Link>
                <Link href="/contact">Contact & partnerships</Link>
              </div>
            </details>
          </nav>
        </div>
      </header>

      <section className={discoveryStyles.hero} aria-labelledby="home-title">
        <div className={discoveryStyles.heroPanel}>
          <div>
            <p className={discoveryStyles.eyebrow}>Industrial B2B marketplace</p>
            <h1 id="home-title">Source industrial products from suppliers worldwide.</h1>
            <p className={discoveryStyles.heroCopy}>
              Find bearings, belts, lubricants, machinery and components. Compare listings, contact suppliers and request quotations in one place.
            </p>
            <div className={discoveryStyles.heroActions}>
              <Link className={discoveryStyles.primaryAction} href="/feed">Browse products</Link>
              <Link className={discoveryStyles.secondaryAction} href="/signup">Start selling</Link>
            </div>
          </div>

          <div className={discoveryStyles.searchBox}>
            <h2>What are you looking for?</h2>
            <form className={discoveryStyles.searchForm} action="/feed" method="get" role="search">
              <label htmlFor="marketplace-search">Product, brand or part number</label>
              <input
                id="marketplace-search"
                className={discoveryStyles.searchInput}
                name="search"
                type="search"
                placeholder="Example: KYK 6205 bearing"
                required
              />
              <button className={discoveryStyles.searchButton} type="submit">Search marketplace</button>
            </form>
            <p className={discoveryStyles.searchHint}>Tip: search exact model numbers for the most relevant results.</p>
          </div>
        </div>
      </section>

      <main id="main-content">
        <div className={discoveryStyles.section}><BuyingAssistant /></div>
        <div className={discoveryStyles.section}><LatestUpdates /></div>
        <section className={discoveryStyles.section} aria-labelledby="offers-title">
          <div className={discoveryStyles.sectionHeading}>
            <div>
              <p className={discoveryStyles.eyebrow}>Current promotions</p>
              <h2 id="offers-title">Featured offers</h2>
            </div>
            <Link className={discoveryStyles.sectionLink} href="/feed">View marketplace →</Link>
          </div>
          <div className={discoveryStyles.offerCarousel}>
            <div className={discoveryStyles.offerTrack} ref={offersRef}>
              {offerBanners.map((banner) => {
                const image = <img src={banner.src} alt={banner.alt} loading="lazy" />;
                return banner.external ? (
                  <a key={banner.src} className={discoveryStyles.offerCard} href={banner.href} target="_blank" rel="noopener noreferrer" aria-label={banner.alt} onClick={() => trackEvent('banner_click', banner.src)}>
                    {image}
                  </a>
                ) : (
                  <Link key={banner.src} className={discoveryStyles.offerCard} href={banner.href} aria-label={banner.alt} onClick={() => trackEvent('banner_click', banner.src)}>
                    {image}
                  </Link>
                );
              })}
            </div>
            <button className={`${discoveryStyles.offerNav} ${discoveryStyles.offerNavLeft}`} type="button" aria-label="Scroll offers left" onClick={() => scrollOffers(-1)}>‹</button>
            <button className={`${discoveryStyles.offerNav} ${discoveryStyles.offerNavRight}`} type="button" aria-label="Scroll offers right" onClick={() => scrollOffers(1)}>›</button>
          </div>
        </section>

        <div className={discoveryStyles.section}>
          <HomeDiscovery
            afterProducts={
              <section className={discoveryStyles.section} aria-labelledby="categories-title">
                <div className={discoveryStyles.sectionHeading}>
                  <div>
                    <p className={discoveryStyles.eyebrow}>Shop by category</p>
                    <h2 id="categories-title">Find what your business needs</h2>
                  </div>
                </div>
                <div className={discoveryStyles.categoryGrid}>
                  {categories.map((category) => (
                    <Link
                      className={discoveryStyles.categoryCard}
                      key={category.label}
                      href={`/feed?category=${encodeURIComponent(category.label)}`}
                    >
                      <span className={discoveryStyles.categoryIcon} aria-hidden="true">{category.icon}</span>
                      <h3>{category.label}</h3>
                      <p>{category.description}</p>
                    </Link>
                  ))}
                </div>
              </section>
            }
          />
        </div>

        <section className={discoveryStyles.section} aria-labelledby="network-title">
          <div className={discoveryStyles.sectionHeading}>
            <div>
              <p className={discoveryStyles.eyebrow}>Marketplace network</p>
              <h2 id="network-title">{topRatedUsers.some(profile => profile.reviewCount > 0) ? 'Buyer & supplier ratings' : 'Discover buyers & suppliers'}</h2>
            </div>
            <Link className={discoveryStyles.sectionLink} href="/network">Explore network →</Link>
          </div>

          {loadingRatings ? (
            <div className={discoveryStyles.status} role="status">Loading buyers and suppliers…</div>
          ) : ratingsError ? (
            <div className={`${discoveryStyles.status} ${discoveryStyles.errorStatus}`} role="alert">Unable to load profiles. Refresh the page to try again.</div>
          ) : topRatedUsers.length > 0 ? (
            <div className={discoveryStyles.ratings}>
              {topRatedUsers.map((ratedUser) => (
                <article className={discoveryStyles.ratingCard} key={ratedUser.uid}>
                  <div className={discoveryStyles.ratingTop}>
                    <span className={discoveryStyles.ratingBadge}>{ratedUser.role === 'buyer' ? 'Buyer' : 'Supplier'}</span>
                    <span>{ratedUser.reviewCount > 0 ? `★ ${ratedUser.avgRating.toFixed(1)} · ${ratedUser.reviewCount} reviews` : 'No reviews yet'}</span>
                  </div>
                  <h3>{ratedUser.name || ratedUser.username || 'Marketplace member'}</h3>
                  <p>{ratedUser.region || 'Global'} · {ratedUser.role === 'buyer' ? 'Industrial buyer' : 'Industrial supplier'}</p>
                </article>
              ))}
            </div>
          ) : (
            <div className={discoveryStyles.status}>Buyer and supplier profiles will appear here when available.</div>
          )}
        </section>
        <div className={discoveryStyles.section}><OfferSubscription /></div>
        <div className={discoveryStyles.section}><MarketplacePulse /></div>
      </main>

      <nav className={discoveryStyles.bottomNav} aria-label="Primary navigation">
        <Link href="/" aria-current="page"><span className={discoveryStyles.bottomIcon} aria-hidden="true">🏠</span>Home</Link>
        <Link href="/feed"><span className={discoveryStyles.bottomIcon} aria-hidden="true">📦</span>Feed</Link>
        <Link href="/messages"><span className={discoveryStyles.bottomIcon} aria-hidden="true">💬</span>Messages</Link>
        <Link href="/network"><span className={discoveryStyles.bottomIcon} aria-hidden="true">🤝</span>Network</Link>
        <Link href="/profile"><span className={discoveryStyles.bottomIcon} aria-hidden="true">👤</span>Profile</Link>
      </nav>
    </div>
  );
}
