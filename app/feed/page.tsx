'use client';

import { Suspense, useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { productService, userService } from '@/lib/firebase-service';
import { wishlistService } from '@/lib/firebase-wishlist';
import { listenToAllPosts } from '@/lib/realtime-sync';
import { BuyModal } from '@/components/BuyModal';
import { useToast } from '@/lib/toast-context';
import { notificationService } from '@/lib/firebase-notifications';
import { messagingService } from '@/lib/firebase-messaging';
import Link from 'next/link';
import { matchesProductSearch, PRODUCT_CONDITIONS } from '@/lib/product-details';
import ProductSpecifications from '@/components/ProductSpecifications';
import shoppingStyles from '@/components/ProductShopping.module.css';
import { discoveryCountry, TRADING_COUNTRIES } from '@/lib/discovery-country';
import { getPublicProducts } from '@/lib/homepage-products';
import CompareButton from '@/components/CompareButton';
import { trackEvent } from '@/lib/web-analytics';
import DisplayPrice from '@/components/DisplayPrice';

function FeedPageContent() {
  const { user, loading: authLoading } = useAuth();
  const { addToast } = useToast();
  const [products, setProducts] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);
  const [visibleCount, setVisibleCount] = useState(24);
  const [quickFilter, setQuickFilter] = useState('');
  const [feedView, setFeedView] = useState<'grid' | 'list'>('grid');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [locationScope, setLocationScope] = useState('All Countries');
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [selectedSeller, setSelectedSeller] = useState<any>(null);
  const [showBuyModal, setShowBuyModal] = useState(false);
  const [wishlisted, setWishlisted] = useState<Set<string>>(new Set());
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [expandedReviews, setExpandedReviews] = useState<Record<string, boolean>>({});
  const [reviewDrafts, setReviewDrafts] = useState<Record<string, number>>({});
  const [activeImage, setActiveImage] = useState<{ src: string; name: string } | null>(null);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [unreadMessageCount, setUnreadMessageCount] = useState(0);
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedBrand = searchParams.get('brand')?.trim() || '';
  const selectedCondition = searchParams.get('condition') || '';
  const selectedSupplier = searchParams.get('supplier') || '';
  const [maxMinimumOrder, setMaxMinimumOrder] = useState('');
  const [minimumOrderUnit, setMinimumOrderUnit] = useState('');
  const availableBrands = Array.from(new Set(products.map(p => String(p.brand || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b));
  const availableUnits = Array.from(new Set(products.map(p => String(p.minimumOrderUnit || '').trim().toLowerCase()).filter(Boolean))).sort();
  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    router.replace(`/feed${params.size ? `?${params}` : ''}`, { scroll: false });
  };

  const categories = ['All', 'Bearings', 'Grease', 'V-Belts', 'Industrial Oils', 'Lubricants', 'Machinery', 'Accessories'];
  const normalizeCategoryValue = (value: string) => String(value || '').trim().toLowerCase().replace(/[\s-]/g, '');
  const countryList = [
    'All Countries',
    'Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Angola', 'Argentina', 'Armenia', 'Australia', 'Austria',
    'Azerbaijan', 'Bahamas', 'Bahrain', 'Bangladesh', 'Barbados', 'Belarus', 'Belgium', 'Belize', 'Benin', 'Bhutan',
    'Bolivia', 'Bosnia and Herzegovina', 'Botswana', 'Brazil', 'Brunei', 'Bulgaria', 'Burkina Faso', 'Burundi',
    'Cambodia', 'Cameroon', 'Canada', 'Cape Verde', 'Central African Republic', 'Chad', 'Chile', 'China', 'Colombia',
    'Comoros', 'Congo', 'Costa Rica', 'Croatia', 'Cuba', 'Cyprus', 'Czech Republic', 'Denmark', 'Djibouti', 'Dominica',
    'Dominican Republic', 'Ecuador', 'Egypt', 'El Salvador', 'Estonia', 'Eswatini', 'Ethiopia', 'Fiji', 'Finland', 'France',
    'Gabon', 'Gambia', 'Georgia', 'Germany', 'Ghana', 'Greece', 'Grenada', 'Guatemala', 'Guinea', 'Guinea-Bissau',
    'Guyana', 'Haiti', 'Honduras', 'Hungary', 'Iceland', 'India', 'Indonesia', 'Iran', 'Iraq', 'Ireland', 'Israel', 'Italy',
    'Jamaica', 'Japan', 'Jordan', 'Kazakhstan', 'Kenya', 'Kiribati', 'Kuwait', 'Kyrgyzstan', 'Laos', 'Latvia', 'Lebanon',
    'Lesotho', 'Liberia', 'Libya', 'Liechtenstein', 'Lithuania', 'Luxembourg', 'Madagascar', 'Malawi', 'Malaysia', 'Maldives',
    'Mali', 'Malta', 'Marshall Islands', 'Mauritania', 'Mauritius', 'Mexico', 'Micronesia', 'Moldova', 'Monaco', 'Mongolia',
    'Montenegro', 'Morocco', 'Mozambique', 'Myanmar', 'Namibia', 'Nauru', 'Nepal', 'Netherlands', 'New Zealand', 'Nicaragua',
    'Niger', 'Nigeria', 'North Korea', 'North Macedonia', 'Norway', 'Oman', 'Pakistan', 'Palau', 'Panama', 'Papua New Guinea',
    'Paraguay', 'Peru', 'Philippines', 'Poland', 'Portugal', 'Qatar', 'Romania', 'Russia', 'Rwanda', 'Saint Kitts and Nevis',
    'Saint Lucia', 'Saint Vincent and the Grenadines', 'Samoa', 'San Marino', 'Sao Tome and Principe', 'Saudi Arabia',
    'Senegal', 'Serbia', 'Seychelles', 'Sierra Leone', 'Singapore', 'Slovakia', 'Slovenia', 'Solomon Islands', 'Somalia',
    'South Africa', 'South Korea', 'South Sudan', 'Spain', 'Sri Lanka', 'Sudan', 'Suriname', 'Sweden', 'Switzerland', 'Syria',
    'Taiwan', 'Tajikistan', 'Tanzania', 'Thailand', 'Timor-Leste', 'Togo', 'Tonga', 'Trinidad and Tobago', 'Tunisia',
    'Turkey', 'Turkmenistan', 'Tuvalu', 'Uganda', 'Ukraine', 'United Arab Emirates', 'United Kingdom', 'United States',
    'Uruguay', 'Uzbekistan', 'Vanuatu', 'Vatican City', 'Venezuela', 'Vietnam', 'Yemen', 'Zambia', 'Zimbabwe'
  ];

  const normalizeComments = (comments: any[] = []) => {
    if (!Array.isArray(comments)) return [];
    return comments.filter(Boolean).sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0));
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.matches('input, textarea, select')) return;
      event.preventDefault();
      document.querySelector<HTMLInputElement>('[aria-label="Search products, brands or part numbers"]')?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const getCreatorDisplayLabel = (product: any) => {
    const rawName = product?.creatorName || product?.userName || product?.creatorDisplayName || '';
    const rawId = product?.creatorId || product?.userId || product?.seller || '';
    const profileName = product?.profileName || product?.profile?.name || product?.profile?.username || '';

    const looksLikeId = (value: string) => {
      const normalized = value.trim();
      if (!normalized) return false;
      if (normalized.toLowerCase() === 'unknown' || normalized.toLowerCase() === 'user') return true;
      if (rawId && normalized === rawId) return true;
      return /^[A-Za-z0-9_-]{16,}$/.test(normalized);
    };

    if (profileName && !looksLikeId(profileName)) return profileName;
    if (rawName && !looksLikeId(rawName)) return rawName;

    return 'User';
  };

  const getProductInteraction = (product: any) => {
    const comments = normalizeComments(product?.comments || []);
    const liked = Boolean(user && Array.isArray(product?.likedBy) && product.likedBy.includes(user.uid));
    return {
      liked,
      likes: Number(product?.likes ?? 0),
      comments,
      shares: Number(product?.shares ?? 0),
      rating: Number(product?.rating ?? 0),
      reviewCount: Number(product?.reviewCount ?? 0),
    };
  };

  const getCountryValue = (product: any) => {
    const rawLocation = String(product?.location || product?.region || '').trim();
    return discoveryCountry(rawLocation) || rawLocation;
  };

  const availableCountryOptions = Array.from(new Set([
    ...countryList.map(country => discoveryCountry(country) || country),
    ...TRADING_COUNTRIES,
    ...products.map((product) => getCountryValue(product)).filter(Boolean),
  ])).filter(Boolean) as string[];

  useEffect(() => {
    const categoryFromUrl = searchParams.get('category');
    const searchFromUrl = searchParams.get('search');
    const countryFromUrl = searchParams.get('country');
    const quickFromUrl = searchParams.get('quick');
    const viewFromUrl = searchParams.get('view');
    setLocationScope(countryFromUrl ? discoveryCountry(countryFromUrl) || countryFromUrl : 'All Countries');
    setQuickFilter(['recent', 'photos', 'priced'].includes(quickFromUrl || '') ? quickFromUrl! : '');
    setFeedView(viewFromUrl === 'list' ? 'list' : 'grid');

    if (categoryFromUrl) {
      const matchedCategory = categories.find((category) => normalizeCategoryValue(category) === normalizeCategoryValue(categoryFromUrl));
      setSelectedCategory(matchedCategory || 'All');
    } else {
      setSelectedCategory('All');
    }

    if (searchFromUrl) {
      setSearchQuery(searchFromUrl);
    } else {
      setSearchQuery('');
    }
  }, [searchParams]);

  useEffect(() => {
    if (!user?.uid) {
      setUnreadNotificationCount(0);
      setUnreadMessageCount(0);
      return;
    }

    let notificationUnsubscribe: (() => void) | undefined;
    let messageUnsubscribe: (() => void) | undefined;

    const syncNotifications = async () => {
      const unread = await notificationService.getUnreadNotifications(user.uid);
      setUnreadNotificationCount(unread.length);
      notificationUnsubscribe = notificationService.listenToNotifications(user.uid, (notifications) => {
        setUnreadNotificationCount(notifications.filter((item) => !item.read).length);
      });
    };

    const syncMessages = async () => {
      const unreadCount = await messagingService.getUnreadMessageCount(user.uid);
      setUnreadMessageCount(unreadCount);
      messageUnsubscribe = messagingService.listenToUnreadMessageCount(user.uid, (count) => {
        setUnreadMessageCount(count);
      });
    };

    syncNotifications();
    syncMessages();

    return () => {
      notificationUnsubscribe?.();
      messageUnsubscribe?.();
    };
  }, [user?.uid]);

  useEffect(() => {
    if (authLoading) return;
    setLoading(true);

    // Safety timeout — never stay stuck on loading more than 8 seconds
    const timeout = setTimeout(() => setLoading(false), 8000);

    if (!user) {
      getPublicProducts()
        .then(setProducts)
        .catch((error) => {
          console.error('Failed to load public products:', error);
          setProducts([]);
        })
        .finally(() => {
          setLoading(false);
          clearTimeout(timeout);
        });
      return () => clearTimeout(timeout);
    }

    // Real-time listener for all posts
    const unsubscribePosts = listenToAllPosts(async (posts) => {
      try {
        const creatorIds = Array.from(new Set(
          posts
            .map((post: any) => post.creatorId || post.userId || post.creator || post.seller)
            .filter(Boolean) as string[]
        ));

        const profiles = await Promise.all(
          creatorIds.map(async (creatorId: string) => {
            try {
              const profile = await userService.getUserProfile(creatorId);
              return [creatorId, profile];
            } catch {
              return [creatorId, null];
            }
          })
        );

        const profileMap = new Map(profiles.filter(Boolean).map(([id, profile]) => [id, profile]));
        const enrichedPosts = posts.map((post: any) => {
          const creatorId = post.creatorId || post.userId || (post as any).creator || (post as any).seller;
          const profile = creatorId ? profileMap.get(creatorId) : null;
          const resolvedName = post.creatorName || ((profile as any)?.name || (profile as any)?.username || post.userName || 'User');

          return {
            ...post,
            creatorId,
            userId: creatorId || post.userId,
            creatorName: resolvedName,
            profileName: (profile as any)?.name || (profile as any)?.username || '',
            profile: profile || null,
          };
        });

        setProducts(enrichedPosts);
      } catch (error) {
        console.error('Failed to enrich post creator data:', error);
        setProducts(posts);
      } finally {
        setLoading(false);
        clearTimeout(timeout);
      }
    });

    // Cleanup listener on unmount
    return () => {
      unsubscribePosts?.();
      clearTimeout(timeout);
    };
  }, [user, authLoading, router]);

  // Load wishlist on mount
  useEffect(() => {
    if (user) {
      wishlistService.getUserWishlist(user.uid).then((items) => {
        const wishlistIds = new Set(items.map((item: any) => item.productId || item.id).filter(Boolean) as string[]);
        setWishlisted(wishlistIds);
      }).catch((error) => {
        console.error('Failed to load wishlist:', error);
        // Continue without wishlist if it fails
        setWishlisted(new Set());
      });
    }
  }, [user]);

  const handleWishlistToggle = async (productId: string, productName: string, price: any, sellerName: string, sellerId: string, imageUri?: string) => {
    if (!user) {
      console.warn('⚠️ User not authenticated');
      addToast({ type: 'warning', title: 'Login Required', message: 'Please login to save items' });
      return;
    }

    console.log('🔄 Toggling wishlist for product:', productId, 'User:', user.uid);

    try {
      if (wishlisted.has(productId)) {
        // Remove from wishlist
        console.log('📍 Removing from wishlist...');
        const item = await wishlistService.getUserWishlist(user.uid).catch((err) => {
          console.error('Error fetching wishlist:', err);
          return [];
        });
        const wishItem = item.find((w: any) => w.productId === productId);
        if (wishItem?.id) {
          await wishlistService.removeFromWishlist(wishItem.id);
          setWishlisted(prev => {
            const updated = new Set(prev);
            updated.delete(productId);
            return updated;
          });
          console.log('✅ Removed from wishlist');
          addToast({ type: 'success', title: 'Removed', message: `${productName} removed from wishlist` });
        } else {
          console.warn('⚠️ Wishlist item not found');
          addToast({ type: 'warning', title: 'Not Found', message: 'Could not find item in wishlist' });
        }
      } else {
        // Add to wishlist
        console.log('📍 Adding to wishlist with seller:', sellerId, sellerName);
        const docId = await wishlistService.addToWishlist(user.uid, productId, productName, String(price), sellerName, sellerId, imageUri);
        console.log('✅ Added to wishlist with ID:', docId);
        setWishlisted(prev => new Set([...prev, productId]));
        addToast({ type: 'success', title: 'Saved', message: `${productName} added to wishlist` });
      }
    } catch (error) {
      console.error('❌ Wishlist error:', error);
      addToast({ type: 'error', title: 'Error', message: 'Failed to update wishlist. Try again.' });
    }
  };

  useEffect(() => {
    let filtered = products.filter((p) => {
      try {
        const matchesSearch = matchesProductSearch(p, searchQuery);
        const matchesCategory = selectedCategory === 'All' || normalizeCategoryValue(p.category) === normalizeCategoryValue(selectedCategory);
        const matchesCountry = locationScope === 'All Countries' || getCountryValue(p) === locationScope || getCountryValue(p).toLowerCase() === locationScope.toLowerCase();
        const matchesBrand = !selectedBrand || String(p.brand || '').trim().toLowerCase() === selectedBrand.toLowerCase();
        const matchesCondition = !selectedCondition || p.condition === selectedCondition;
        const filterMinimumOrder = Number(maxMinimumOrder) > 0 && minimumOrderUnit;
        const matchesMinimumOrder = !filterMinimumOrder || (
          Number(p.minimumOrderQuantity) > 0 &&
          Number(p.minimumOrderQuantity) <= Number(maxMinimumOrder) &&
          String(p.minimumOrderUnit || '').trim().toLowerCase() === minimumOrderUnit
        );
        const matchesSupplier = !selectedSupplier || (
          (p.creatorId || p.userId || p.creator || p.seller) === selectedSupplier && p.postType !== 'BUY'
        );
        const hasPhoto = Boolean(p.imageUri || p.imageUris?.[0] || p.imageUrl || p.photo);
        const hasPrice = Number(String(p.price || '').replace(/[^0-9.]/g, '')) > 0;
        const recentThreshold = Date.now() - (30 * 24 * 60 * 60 * 1000);
        const matchesQuick =
          quickFilter === 'photos' ? hasPhoto :
          quickFilter === 'priced' ? hasPrice :
          quickFilter === 'recent' ? Number(p.timestamp) >= recentThreshold :
          true;
        return matchesSearch && matchesCategory && matchesCountry && matchesBrand && matchesCondition && matchesMinimumOrder && matchesSupplier && matchesQuick;
      } catch (err) {
        console.error('Filter error for product:', p, err);
        return false;
      }
    });

    if (sortBy === 'newest') {
      filtered.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    } else if (sortBy === 'price-low') {
      filtered.sort((a, b) => {
        const priceA = parseFloat(String(a.price || '0').replace(/[^0-9.]/g, '')) || 0;
        const priceB = parseFloat(String(b.price || '0').replace(/[^0-9.]/g, '')) || 0;
        return priceA - priceB;
      });
    } else if (sortBy === 'price-high') {
      filtered.sort((a, b) => {
        const priceA = parseFloat(String(a.price || '0').replace(/[^0-9.]/g, '')) || 0;
        const priceB = parseFloat(String(b.price || '0').replace(/[^0-9.]/g, '')) || 0;
        return priceB - priceA;
      });
    }

    setFilteredProducts(filtered);
    setVisibleCount(24);
  }, [products, searchQuery, selectedCategory, sortBy, locationScope, selectedBrand, selectedCondition, maxMinimumOrder, minimumOrderUnit, selectedSupplier, quickFilter]);

  const handleViewProfile = (product: any) => {
    const profileId = product.creatorId || product.userId || product.seller;
    if (!profileId) {
      addToast({ type: 'warning', title: 'Profile unavailable', message: 'This post does not include a profile link.' });
      return;
    }

    router.push(`/profile/${profileId}`);
  };

  const handleInquiryClick = async (product: any) => {
    if (!user) {
      const next = `/feed${searchParams.size ? `?${searchParams.toString()}` : ''}`;
      router.push(`/login?next=${encodeURIComponent(next)}`);
      return;
    }
    try {
      // Get seller ID with fallback
      const sellerId = product.creatorId || product.userId || product.seller;
      if (!sellerId) {
        addToast({ type: 'error', title: 'Error', message: 'Seller information not available' });
        return;
      }

      // Get seller info
      const seller = await userService.getUserProfile(sellerId).catch(() => null);
      setSelectedProduct(product);
      setSelectedSeller(seller);
      setShowBuyModal(true);
    } catch (error) {
      console.error('Error opening buy modal:', error);
      addToast({ type: 'error', title: 'Error', message: 'Failed to open order form' });
    }
  };

  const notifyPostOwner = async (product: any, kind: 'like' | 'share' | 'review') => {
    if (!user || !product?.id) return;

    const creatorId = product.creatorId || product.userId || product.seller;
    if (!creatorId || creatorId === user.uid) return;

    const actorName = user.displayName || user.email || 'Someone';
    const title = kind === 'like'
      ? '💙 New like'
      : kind === 'share'
        ? '🔗 Post shared'
        : '⭐ New review';
    const message = kind === 'like'
      ? `${actorName} liked your post “${product.productName || 'this post'}”.`
      : kind === 'share'
        ? `${actorName} shared your post “${product.productName || 'this post'}”.`
        : `${actorName} reviewed your post “${product.productName || 'this post'}”.`;

    try {
      await notificationService.createNotification(
        creatorId,
        kind === 'review' ? 'REVIEW' : 'POST_INTERACTION',
        title,
        message,
        `/${product.id}`
      );
    } catch (error) {
      console.error('Failed to create post interaction notification:', error);
    }
  };

  const handleLikeToggle = async (product: any) => {
    if (!user) {
      addToast({ type: 'warning', title: 'Sign in required', message: 'Sign in to like products and sellers can see your engagement.' });
      return;
    }
    if (!product?.id) return;

    try {
      const currentLiked = Array.isArray(product.likedBy) && product.likedBy.includes(user.uid);
      const nextLikedBy = currentLiked
        ? (product.likedBy || []).filter((id: string) => id !== user.uid)
        : [...(product.likedBy || []), user.uid];

      const nextLikes = Math.max(0, Number(product.likes || 0) + (currentLiked ? -1 : 1));

      await productService.updatePost(product.id, {
        likedBy: nextLikedBy,
        likes: nextLikes,
      });

      setProducts((prev) =>
        prev.map((item) =>
          item.id === product.id
            ? { ...item, likedBy: nextLikedBy, likes: nextLikes }
            : item
        )
      );

      if (!currentLiked) {
        await notifyPostOwner(product, 'like');
      }

      addToast({ type: 'success', title: currentLiked ? 'Like removed' : 'Post liked', message: currentLiked ? 'Your like was removed.' : 'You liked this post.' });
    } catch (error) {
      console.error('Like update failed:', error);
      addToast({ type: 'error', title: 'Error', message: 'Unable to update the like count. Please try again.' });
    }
  };

  const handleAddComment = async (product: any) => {
    if (!user) {
      addToast({ type: 'warning', title: 'Sign in required', message: 'Sign in to add a comment.' });
      return;
    }
    if (!product?.id) return;

    const draft = (commentDrafts[product.id] || '').trim();
    if (!draft) {
      addToast({ type: 'warning', title: 'Comment empty', message: 'Write something before posting a comment.' });
      return;
    }

    try {
      const nextComment = {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        user: user.displayName || user.email || 'You',
        userId: user.uid,
        text: draft,
        timestamp: Date.now(),
      };

      const existingComments = normalizeComments(product.comments || []);
      const nextComments = [nextComment, ...existingComments];

      await productService.updatePost(product.id, { comments: nextComments });

      setProducts((prev) =>
        prev.map((item) =>
          item.id === product.id
            ? { ...item, comments: nextComments }
            : item
        )
      );

      setCommentDrafts((prev) => ({ ...prev, [product.id]: '' }));
      setExpandedComments((prev) => ({ ...prev, [product.id]: true }));
      addToast({ type: 'success', title: 'Comment posted', message: 'Your comment was added to this post.' });
    } catch (error) {
      console.error('Comment save failed:', error);
      addToast({ type: 'error', title: 'Error', message: 'Unable to post the comment. Please try again.' });
    }
  };

  const handleSharePost = async (product: any) => {
    const shareUrl = `${window.location.origin}/${product.id}`;
    const shareText = `Check this product on SpinTradeHub: ${product.productName} - Contact seller`;

    try {
      if (navigator.share) {
        await navigator.share({ title: product.productName, text: shareText, url: shareUrl });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
      } else if (typeof window !== 'undefined') {
        window.prompt('Copy this link:', `${shareText} ${shareUrl}`);
      }

      if (!user) {
        addToast({ type: 'success', title: 'Link ready', message: 'The product link was shared or copied.' });
        return;
      }
      const nextShares = Number(product.shares || 0) + 1;
      await productService.updatePost(product.id, { shares: nextShares });

      setProducts((prev) =>
        prev.map((item) =>
          item.id === product.id
            ? { ...item, shares: nextShares }
            : item
        )
      );

      await notifyPostOwner(product, 'share');
      addToast({ type: 'success', title: 'Post shared', message: 'Your post link is ready to share.' });
    } catch (error) {
      console.error('Share failed:', error);
      addToast({ type: 'warning', title: 'Share canceled', message: 'The share action was canceled.' });
    }
  };

  const handleSubmitReview = async (product: any) => {
    if (!user) {
      addToast({ type: 'warning', title: 'Sign in required', message: 'Sign in to submit a product review.' });
      return;
    }
    if (!product?.id) return;

    const rating = Number(reviewDrafts[product.id] ?? 5);
    const currentRating = Number(product.rating || 0);
    const currentReviewCount = Number(product.reviewCount || 0);
    const nextReviewCount = currentReviewCount + 1;
    const nextAverage = ((currentRating * currentReviewCount) + rating) / nextReviewCount;

    try {
      await productService.updatePost(product.id, {
        rating: Number(nextAverage.toFixed(1)),
        reviewCount: nextReviewCount,
      });

      setProducts((prev) =>
        prev.map((item) =>
          item.id === product.id
            ? { ...item, rating: Number(nextAverage.toFixed(1)), reviewCount: nextReviewCount }
            : item
        )
      );

      setExpandedReviews((prev) => ({ ...prev, [product.id]: false }));
      setReviewDrafts((prev) => ({ ...prev, [product.id]: 5 }));
      await notifyPostOwner(product, 'review');
      addToast({ type: 'success', title: 'Review submitted', message: `You rated this post ${rating}/5.` });
    } catch (error) {
      console.error('Review save failed:', error);
      addToast({ type: 'error', title: 'Error', message: 'Unable to save the review. Please try again.' });
    }
  };

  if (authLoading || loading) {
    return (
      <div className="feedPage" style={{ minHeight: '100vh', padding: 16 }}>
        <div className="feedLoadingHeader" aria-hidden="true" />
        <div className="feedSkeletonGrid" role="status" aria-label="Loading marketplace products">
          {Array.from({ length: 6 }, (_, index) => <div className="feedSkeletonCard" key={index}>
            <div className="feedSkeletonImage" />
            <div className="feedSkeletonLine long" />
            <div className="feedSkeletonLine" />
            <div className="feedSkeletonLine short" />
          </div>)}
        </div>
      </div>
    );
  }

  return (
    <div className="feedPage" style={{ minHeight: '100vh', paddingBottom: '80px' }}>
      <header className="feedHeader">
        <div style={{ padding: '12px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <img src="/logo_latest.png" alt="SpinTradeHub logo" style={{ width: '180px', height: '80px', objectFit: 'contain', display: 'block' }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Link
                href="/notifications"
                aria-label="Notifications"
                style={{
                  color: 'white',
                  textDecoration: 'none',
                  padding: '8px 12px',
                  borderRadius: '999px',
                  backgroundColor: unreadNotificationCount > 0 ? '#ff8c00' : 'rgba(255,255,255,0.2)',
                  fontSize: '14px',
                  fontWeight: '700',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
                title="Post interaction notifications"
              >
                🔔 {unreadNotificationCount > 0 ? unreadNotificationCount : ''}
              </Link>
              <Link href="/chatbot" style={{ color: 'white', textDecoration: 'none', padding: '8px 16px', borderRadius: '8px', backgroundColor: 'rgba(255,255,255,0.2)', fontSize: '14px' }}>AI Chat Support</Link>
            </div>
          </div>
        </div>
      </header>

      <div className="feedLayout">
        <aside className="feedSidebar">
          <Link href="/create-post" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px 16px', backgroundColor: '#FF8C00', color: '#111827', borderRadius: '10px', textDecoration: 'none', fontSize: '14px', fontWeight: '700' }}>
            ➕ New Post
          </Link>
          <div className="feedGroup">
            <span className="feedLabel">Categories</span>
            <div className="feedCats">
              {categories.map((cat) => (
                <button key={cat} onClick={() => {
                  setSelectedCategory(cat);
                  updateFilter('category', cat === 'All' ? '' : cat);
                  trackEvent('feed_category', cat);
                }} className="feedCatBtn" style={{ backgroundColor: selectedCategory === cat ? '#0056D2' : '#F1F5F9', color: selectedCategory === cat ? 'white' : '#334155' }}>
                  {cat}
                </button>
              ))}
            </div>
          </div>
          <div className="feedGroup">
            <span className="feedLabel">Sort by</span>
            <select aria-label="Sort products" value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #E0E0E0', fontSize: '13px', backgroundColor: 'white', cursor: 'pointer', width: '100%' }}>
              <option value="newest">Newest First</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
          </div>
          <div className="feedGroup">
            <span className="feedLabel">Country</span>
            <select aria-label="Filter by country" value={locationScope} onChange={(e) => updateFilter('country', e.target.value === 'All Countries' ? '' : e.target.value)} style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #E0E0E0', fontSize: '13px', backgroundColor: 'white', cursor: 'pointer', width: '100%' }}>
              {availableCountryOptions.map((country) => (
                <option key={country} value={country}>{country}</option>
              ))}
            </select>
          </div>
        </aside>

        <div className="feedMain">
          <div className="feedResultsHeading">
            <div>
              <p className="feedEyebrow">Industrial marketplace</p>
              <h1>Products and supplier listings</h1>
            </div>
            <p aria-live="polite">{filteredProducts.length} {filteredProducts.length === 1 ? 'result' : 'results'}</p>
          </div>
          <div className="feedSearchShell">
            <div className="feedSearchRow">
              <input type="search" aria-label="Search products, brands or part numbers" placeholder="Product, brand or part number..." value={searchQuery} onChange={(e) => {
              setSearchQuery(e.target.value);
              updateFilter('search', e.target.value.trim());
            }} style={{ width: '100%', padding: '12px 16px', border: '1px solid #E0E0E0', borderRadius: '8px', fontSize: '16px', boxSizing: 'border-box', outline: 'none' }} onFocus={(e) => (e.currentTarget.style.borderColor = '#0056D2')} onBlur={(e) => {
              e.currentTarget.style.borderColor = '#E0E0E0';
              trackEvent('feed_search', searchQuery.trim());
            }} />
              <span className="searchShortcut" aria-hidden="true">/</span>
            </div>
            <div className="feedQuickFilters" aria-label="Quick product filters">
              {[
                { id: '', label: 'All results' },
                { id: 'recent', label: 'Last 30 days' },
                { id: 'photos', label: 'With photos' },
                { id: 'priced', label: 'With listed price' },
              ].map(filter => (
                <button
                  key={filter.id || 'all'}
                  type="button"
                  className={quickFilter === filter.id ? 'active' : ''}
                  aria-pressed={quickFilter === filter.id}
                  onClick={() => {
                    setQuickFilter(filter.id);
                    updateFilter('quick', filter.id);
                    trackEvent('quick_filter', filter.id || 'all');
                  }}
                >{filter.label}</button>
              ))}
              <div className="feedViewToggle" aria-label="Marketplace layout">
                <button type="button" aria-pressed={feedView === 'grid'} onClick={() => { setFeedView('grid'); updateFilter('view', ''); }}>▦ Grid</button>
                <button type="button" aria-pressed={feedView === 'list'} onClick={() => { setFeedView('list'); updateFilter('view', 'list'); }}>☰ List</button>
              </div>
            </div>
          </div>

        {selectedSupplier && <p>Showing this supplier&apos;s catalogue. <button type="button" onClick={() => updateFilter('supplier', '')}>Show all suppliers</button></p>}
        {selectedBrand && <p>Brand: <strong>{selectedBrand}</strong> <button type="button" onClick={() => {
          const params = new URLSearchParams(searchParams.toString());
          params.delete('brand');
          router.replace(`/feed${params.size ? `?${params}` : ''}`);
        }}>Clear brand filter</button></p>}

        {filteredProducts.length === 0 ? (
          <div className="feedEmptyState">
            <span aria-hidden="true">🔎</span>
            <h2>No matching products</h2>
            <p>Try a shorter keyword, remove quick filters, or use the guided product finder.</p>
            <div>
              <button type="button" onClick={() => {
                setQuickFilter('');
                setSelectedCategory('All');
                setSearchQuery('');
                router.replace('/feed');
              }}>Clear filters</button>
              <Link href="/">Open guided finder</Link>
            </div>
          </div>
        ) : (
          <div className={`feedProducts ${feedView === 'list' ? 'feedProductsList' : ''}`}>
            {filteredProducts.slice(0, visibleCount).map((product, index) => (
              <div
                key={product.id}
                className="marketProductCard"
                style={{
                  backgroundColor: 'white',
                  borderRadius: '16px',
                  overflow: 'hidden',
                  border: '1px solid #dbe4ee',
                  boxShadow: '0 7px 20px rgba(15,23,42,0.08)',
                  cursor: 'pointer',
                  transition: 'all 200ms',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  animation: `fadeInUp 650ms ease-out ${index * 80}ms both`,
                }}
                onClick={() => {
                  if (product?.id) {
                    router.push(`/${product.id}`);
                  }
                }}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && product?.id) {
                    e.preventDefault();
                    router.push(`/${product.id}`);
                  }
                }}
                role="button"
                tabIndex={0}
                onMouseOver={(e) => (
                  (e.currentTarget.style.boxShadow = '0 18px 34px rgba(15,23,42,0.16)'),
                  (e.currentTarget.style.transform = 'translateY(-5px)')
                )}
                onMouseOut={(e) => (
                  (e.currentTarget.style.boxShadow = '0 7px 20px rgba(15,23,42,0.08)'),
                  (e.currentTarget.style.transform = 'translateY(0)')
                )}
              >
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <Link href={`/${product.id}`} style={{ textDecoration: 'none', color: 'inherit' }} onClick={(e) => e.stopPropagation()}>
                    <div style={{ width: '100%', height: '180px', backgroundColor: '#E0E0E0', overflow: 'hidden', position: 'relative' }}>
                      {(() => {
                        // Check all possible image field names (Android app uses different names)
                        const imageUrl = product.imageUri || product.imageUris?.[0] || product.imageUrl || product.image || product.photo || product.thumbnail || product.photoUrl || product.img || '';
                        if (imageUrl && imageUrl.length > 0) {
                          return (
                            <>
                              <img
                                src={imageUrl}
                                alt={product.productName}
                                loading="lazy"
                                style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 240ms ease' }}
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = 'none';
                                  const parent = target.parentElement;
                                  if (parent) {
                                    parent.innerHTML = `<div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#999;background:#F5F5F5;gap:8px"><span style="font-size:32px">📦</span><span style="font-size:12px;font-weight:600">${product.category || 'Product'}</span></div>`;
                                  }
                                }}
                              />
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setActiveImage({ src: imageUrl, name: product.productName || 'Post image' });
                                }}
                                style={{
                                  position: 'absolute',
                                  left: '10px',
                                  top: '10px',
                                  border: 'none',
                                  borderRadius: '999px',
                                  backgroundColor: 'rgba(17, 24, 39, 0.72)',
                                  color: 'white',
                                  padding: '6px 10px',
                                  fontSize: '11px',
                                  fontWeight: '700',
                                  cursor: 'pointer',
                                }}
                              >
                                View Image
                              </button>
                            </>
                          );
                        }
                        return (
                          <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#64748b', fontSize: '12px', fontWeight: '600', backgroundColor: '#F5F5F5', gap: '8px' }}>
                            <span style={{ fontSize: '32px' }}>📦</span>
                            <span>{product.category || 'Product'}</span>
                          </div>
                        );
                      })()}
                    </div>
                    <div style={{ padding: '12px 16px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '11px', fontWeight: '600', color: '#0056D2', backgroundColor: 'rgba(0,86,210,0.1)', borderRadius: '8px', padding: '4px 8px', alignSelf: 'flex-start', marginBottom: '8px' }}>{product.postType}</span>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                        {product.isVerifiedSupplier && <span style={{ padding: '4px 8px', borderRadius: 999, background: '#dcfce7', color: '#166534', fontSize: 11, fontWeight: 700 }}>Verified supplier</span>}
                        {product.stockStatus && <span style={{ padding: '4px 8px', borderRadius: 999, background: '#eff6ff', color: '#1d4ed8', fontSize: 11, fontWeight: 700 }}>{product.stockStatus}</span>}
                      </div>
                      <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#333', margin: '0 0 8px 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{product.productName}</h3>
                      <ProductSpecifications product={{ ...product, pdfUri: undefined }} />
                      <div style={{ fontSize: '12px', color: '#64748b', margin: '0 0 8px 0', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {String(product.description || '').split('\n').filter(Boolean).map((line: string, index: number) => (
                          <div key={`${product.id}-${index}`} style={{ marginBottom: '2px' }}>
                            {line.trim().startsWith('•') || line.trim().startsWith('-') ? line.trim() : `• ${line.trim()}`}
                          </div>
                        ))}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                        <span style={{ fontSize: '16px', fontWeight: 'bold', color: '#0056D2' }}><DisplayPrice value={product.price} fallback="Contact seller" /></span>
                        <span style={{ fontSize: '11px', color: '#64748b' }}>{product.category}</span>
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>By {getCreatorDisplayLabel(product)}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px', color: '#FF8C00', fontSize: '12px' }}>
                        {'⭐'.repeat(Math.round(product.rating || 0))}
                        <span style={{ color: '#64748b', marginLeft: '4px' }}>({product.reviewCount || 0} reviews)</span>
                      </div>
                    </div>
                  </Link>

                  <div style={{ padding: '0 16px 16px', display: 'flex', flexDirection: 'column', gap: '8px', background: 'transparent' }}>
                    <CompareButton product={{
                      id: product.id,
                      productName: product.productName,
                      brand: product.brand,
                      modelNumber: product.modelNumber,
                      category: product.category,
                      price: String(product.price || ''),
                      location: product.location,
                      imageUri: product.imageUri || product.imageUris?.[0],
                    }} />
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleInquiryClick(product);
                        }}
                        style={{
                          flex: 1,
                          minWidth: '120px',
                          padding: '10px',
                          background: '#ff8c00',
                          color: '#111827',
                          border: 'none',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontWeight: '700',
                          fontSize: '13px'
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M4 12h16" />
                            <path d="m13 5 7 7-7 7" />
                          </svg>
                          Inquiry
                        </span>
                      </button>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleViewProfile(product);
                        }}
                        style={{
                          flex: 1,
                          minWidth: '120px',
                          padding: '10px',
                          background: '#ffffff',
                          color: '#111827',
                          border: '1px solid #d1d5db',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontWeight: '700',
                          fontSize: '13px'
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M20 21a8 8 0 1 0-16 0" />
                            <circle cx="12" cy="8" r="4" />
                          </svg>
                          View Profile
                        </span>
                      </button>
                    </div>

                    {expandedReviews[product.id] && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <select
                          value={reviewDrafts[product.id] ?? 5}
                          onChange={(e) => {
                            e.stopPropagation();
                            setReviewDrafts((prev) => ({ ...prev, [product.id]: Number(e.target.value) }));
                          }}
                          style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #E0E0E0', fontSize: '13px' }}
                        >
                          {[5, 4, 3, 2, 1].map((value) => (
                            <option key={value} value={value}>{value} Star{value > 1 ? 's' : ''}</option>
                          ))}
                        </select>
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleSubmitReview(product);
                          }}
                          style={{ padding: '8px 12px', background: '#FF8C00', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '12px' }}
                        >
                          Submit Review
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        {filteredProducts.length > visibleCount && (
          <button type="button" onClick={() => setVisibleCount(count => count + 24)} style={{ display: 'block', minHeight: 48, margin: '24px auto', padding: '12px 24px', border: 0, borderRadius: 10, background: '#0056D2', color: 'white', fontWeight: 700, cursor: 'pointer' }}>
            Load more products ({filteredProducts.length - visibleCount} remaining)
          </button>
        )}
        </div>
      </div>

      <style jsx>{`
        .feedPage {
          background:
            radial-gradient(circle at 5% 10%, rgba(14, 165, 233, 0.08), transparent 24rem),
            linear-gradient(180deg, #f7faff, #edf3f9);
          color: #0f172a;
        }
        .feedLoadingHeader,
        .feedSkeletonCard,
        .feedSkeletonLine,
        .feedSkeletonImage {
          background: linear-gradient(90deg, #e2e8f0, #f8fafc, #e2e8f0);
          background-size: 200% 100%;
          animation: feedShimmer 1.25s infinite linear;
        }
        .feedLoadingHeader {
          height: 96px;
          margin-bottom: 20px;
          border-radius: 18px;
        }
        .feedSkeletonGrid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
          gap: 16px;
        }
        .feedSkeletonCard {
          height: 360px;
          padding: 14px;
          border-radius: 16px;
          background: white;
          animation: none;
        }
        .feedSkeletonImage {
          height: 180px;
          border-radius: 10px;
        }
        .feedSkeletonLine {
          height: 14px;
          margin-top: 14px;
          border-radius: 999px;
        }
        .feedSkeletonLine.long { width: 92%; }
        .feedSkeletonLine.short { width: 55%; }
        @keyframes feedShimmer {
          from { background-position: 200% 0; }
          to { background-position: -200% 0; }
        }
        .feedHeader {
          position: sticky;
          top: 0;
          z-index: 10;
          background:
            linear-gradient(135deg, rgba(0, 78, 180, 0.96), rgba(0, 38, 104, 0.98)),
            url('/header-snowfall.gif');
          background-size: cover;
          box-shadow: 0 8px 24px rgba(15, 23, 42, 0.18);
        }
        .feedLayout {
          display: flex;
          align-items: flex-start;
          gap: 16px;
          padding: 16px;
        }
        .feedSidebar {
          flex: 0 0 240px;
          position: sticky;
          top: 120px;
          display: flex;
          flex-direction: column;
          gap: 16px;
          background: rgba(255, 255, 255, 0.94);
          border-radius: 16px;
          padding: 16px;
          box-shadow: 0 12px 30px rgba(15, 23, 42, 0.1);
          backdrop-filter: blur(14px);
          max-height: calc(100vh - 140px);
          overflow-y: auto;
          box-sizing: border-box;
        }
        .feedMain {
          flex: 1;
          min-width: 0;
        }
        .feedResultsHeading {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 14px;
        }
        .feedResultsHeading h1 {
          margin: 0;
          color: #0f172a;
          font-size: clamp(24px, 3vw, 34px);
          line-height: 1.15;
          letter-spacing: -0.025em;
        }
        .feedResultsHeading > p {
          margin: 0;
          padding: 8px 12px;
          border: 1px solid #bfdbfe;
          border-radius: 999px;
          background: #eff6ff;
          color: #0056d2;
          font-weight: 800;
          white-space: nowrap;
        }
        .feedEyebrow {
          margin: 0 0 4px;
          color: #0056d2;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 0.09em;
          text-transform: uppercase;
        }
        .feedProducts {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
          gap: 16px;
        }
        .feedProductsList {
          grid-template-columns: 1fr;
        }
        .feedProductsList .marketProductCard {
          display: grid;
          grid-template-columns: minmax(220px, 320px) 1fr;
        }
        .feedProductsList .marketProductCard > div {
          display: contents;
        }
        .feedSearchRow {
          position: relative;
        }
        .searchShortcut {
          position: absolute;
          right: 14px;
          top: 50%;
          transform: translateY(-50%);
          min-width: 24px;
          height: 24px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1px solid #cbd5e1;
          border-bottom-width: 2px;
          border-radius: 6px;
          background: #f8fafc;
          color: #64748b;
          font-size: 12px;
          font-weight: 800;
        }
        .feedQuickFilters {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 10px;
        }
        .feedQuickFilters > button,
        .feedViewToggle button {
          min-height: 40px;
          padding: 8px 12px;
          border: 1px solid #cbd5e1;
          border-radius: 999px;
          background: white;
          color: #334155;
          font-weight: 700;
          cursor: pointer;
        }
        .feedQuickFilters > button.active,
        .feedViewToggle button[aria-pressed="true"] {
          border-color: #0056d2;
          background: #eaf2ff;
          color: #0056d2;
        }
        .feedViewToggle {
          display: flex;
          gap: 6px;
          margin-left: auto;
        }
        .feedEmptyState {
          padding: 56px 24px;
          border: 1px dashed #94a3b8;
          border-radius: 18px;
          background: rgba(255, 255, 255, 0.8);
          text-align: center;
        }
        .feedEmptyState > span {
          font-size: 42px;
        }
        .feedEmptyState h2 {
          margin: 10px 0 6px;
        }
        .feedEmptyState p {
          margin: 0 auto 18px;
          max-width: 52ch;
          color: #64748b;
        }
        .feedEmptyState > div {
          display: flex;
          justify-content: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .feedEmptyState button,
        .feedEmptyState a {
          min-height: 44px;
          display: inline-flex;
          align-items: center;
          padding: 10px 16px;
          border: 0;
          border-radius: 10px;
          background: #0056d2;
          color: white;
          font-weight: 800;
          cursor: pointer;
        }
        .feedSearchShell {
          position: sticky;
          top: 8px;
          z-index: 30;
          padding: 12px;
          margin-bottom: 12px;
          border: 1px solid #dbe4ee;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.96);
          box-shadow: 0 6px 16px rgba(15, 23, 42, 0.1);
          backdrop-filter: blur(10px);
        }
        .feedGroup {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .feedLabel {
          font-size: 12px;
          font-weight: 700;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.6px;
        }
        .feedCats {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .feedCatBtn {
          padding: 10px 14px;
          border-radius: 10px;
          border: none;
          cursor: pointer;
          font-size: 13px;
          font-weight: 600;
          text-align: left;
          width: 100%;
          transition: background-color 200ms;
        }
        @media (max-width: 900px) {
          .feedLayout {
            flex-direction: column;
            padding: 12px;
          }
          .marketProductCard:hover img {
            transform: scale(1.035);
          }
          .feedSidebar {
            position: static;
            flex: none;
            width: 100%;
            max-height: none;
          }
          .feedCats {
            flex-direction: row;
            flex-wrap: wrap;
          }
          .feedCatBtn {
            width: auto;
          }
          .feedProductsList {
            grid-template-columns: 1fr;
          }
          .feedProductsList .marketProductCard {
            display: flex;
          }
          .feedProductsList .marketProductCard > div {
            display: flex;
          }
          .feedViewToggle {
            width: 100%;
            margin-left: 0;
          }
          .feedViewToggle button {
            flex: 1;
          }
          .feedResultsHeading {
            align-items: flex-start;
            flex-direction: column;
          }
        }
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>

      <nav style={{ position: 'fixed', bottom: 0, left: 0, right: 0, backgroundColor: 'white', boxShadow: '0 -2px 8px rgba(0,0,0,0.1)', display: 'flex', justifyContent: 'space-around', padding: '8px 0', zIndex: 20 }}>
        <Link href="/" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px', textDecoration: 'none', color: '#475569', fontSize: '12px' }}>
          <span style={{ fontSize: '24px', marginBottom: '4px' }}>🏠</span>
          <span>Home</span>
        </Link>
        <Link href="/feed" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px', textDecoration: 'none', color: '#0056D2', fontSize: '12px', fontWeight: '600' }}>
          <span style={{ fontSize: '24px', marginBottom: '4px' }}>📦</span>
          <span>Feed</span>
        </Link>
        <Link href="/messages" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px', textDecoration: 'none', color: '#475569', fontSize: '12px', position: 'relative' }}>
          <span style={{ fontSize: '24px', marginBottom: '4px', position: 'relative' }}>
            💬
            {unreadMessageCount > 0 && (
              <span style={{ position: 'absolute', top: '-4px', right: '-8px', minWidth: '16px', height: '16px', padding: '0 4px', borderRadius: '999px', backgroundColor: '#ef4444', color: 'white', fontSize: '10px', fontWeight: '700', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                {unreadMessageCount > 9 ? '9+' : unreadMessageCount}
              </span>
            )}
          </span>
          <span>Messages</span>
        </Link>
        <Link href="/network" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px', textDecoration: 'none', color: '#475569', fontSize: '12px' }}>
          <span style={{ fontSize: '24px', marginBottom: '4px' }}>🤝</span>
          <span>Network</span>
        </Link>
        <Link href="/profile" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px', textDecoration: 'none', color: '#475569', fontSize: '12px' }}>
          <span style={{ fontSize: '24px', marginBottom: '4px' }}>👤</span>
          <span>Profile</span>
        </Link>
      </nav>

      {/* Buy Modal */}
      {showBuyModal && selectedProduct && (
        <BuyModal
          product={selectedProduct}
          buyer={{ uid: user!.uid, name: user!.displayName, email: user!.email }}
          seller={selectedSeller}
          onClose={() => setShowBuyModal(false)}
          onSuccess={() => {
            // Reload products or update state as needed
          }}
        />
      )}

      {activeImage && (
        <div
          onClick={() => setActiveImage(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.86)',
            zIndex: 120,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveImage(null)}
            style={{
              position: 'absolute',
              top: '16px',
              right: '16px',
              border: 'none',
              backgroundColor: 'rgba(255,255,255,0.18)',
              color: 'white',
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              fontSize: '20px',
              cursor: 'pointer',
            }}
          >
            ×
          </button>
          <img
            src={activeImage.src}
            alt={activeImage.name}
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: 'contain',
              borderRadius: '12px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.45)',
            }}
          />
        </div>
      )}
    </div>
  );
}

export default function FeedPage() {
  return (
    <Suspense fallback={<div style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>Loading feed...</div>}>
      <FeedPageContent />
    </Suspense>
  );
}
