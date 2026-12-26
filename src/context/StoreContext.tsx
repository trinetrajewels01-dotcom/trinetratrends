import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { INITIAL_CMS_SETTINGS } from '../data/seedCatalog';
import { auth, db, googleProvider } from '../firebase/config';
import {
  ensureAdminRecord,
  fetchActiveProducts,
  fetchActivePromotions,
  fetchCmsSettings,
  fetchOrCreateUserProfile,
  isUserAdminEmail,
  trackEvent,
  updateUserProfile,
} from '../firebase/storeService';
import {
  calculateDynamicShipping,
  extractIndianPhoneDigits,
  FREE_DELIVERY_THRESHOLD,
  sanitizeIndianPincode,
  type ShippingQuote,
} from '../utils/indiaLocation';
import { getRouteMeta, parseRouteFromLocation, routeToPath } from '../utils/routing';
import type {
  AppRoute,
  CartItem,
  CmsSettings,
  Order,
  Product,
  Promotion,
  UserProfile,
} from '../types/store';

export interface CheckoutDraft {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  district: string;
  state: string;
  postalCode: string;
  notifyContact: string;
  specialRequests: string;
}

interface StoreContextValue {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;

  products: Product[];
  productsFromDb: boolean;
  refreshProducts: () => Promise<void>;
  promotions: Promotion[];
  cms: CmsSettings;
  refreshCms: () => Promise<void>;

  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (item: CartItem, openDrawer?: boolean) => void;
  updateCartQty: (key: string, qty: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;

  appliedPromo: Promotion | null;
  promoError: string;
  applyPromoCode: (code: string) => boolean;
  clearPromo: () => void;
  discountAmount: number;
  shippingFee: number;
  shippingQuote: ShippingQuote;
  freeDeliveryThreshold: number;
  taxAmount: number;
  cartTotal: number;

  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  toggleWishlist: (productId: string) => Promise<void>;
  wishlistIds: string[];

  checkoutDraft: CheckoutDraft;
  setCheckoutDraft: React.Dispatch<React.SetStateAction<CheckoutDraft>>;
  lastOrder: Order | null;
  setLastOrder: (order: Order | null) => void;

  toast: string | null;
  showToast: (msg: string) => void;
  logEvent: (event: Parameters<typeof trackEvent>[0]) => void;
  clearLocalStoreState: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'trinetra_trends_cart_v1';
const WISHLIST_STORAGE_KEY = 'trinetra_trends_wishlist_v1';
const CHECKOUT_DRAFT_KEY = 'trinetra_trends_checkout_draft_v1';

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>(() => {
    if (typeof window !== 'undefined') {
      return parseRouteFromLocation(window.location.pathname, window.location.search);
    }
    return { name: 'home' };
  });
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [productsFromDb, setProductsFromDb] = useState(false);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [cms, setCms] = useState<CmsSettings>(INITIAL_CMS_SETTINGS);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const [localWishlist, setLocalWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [appliedPromo, setAppliedPromo] = useState<Promotion | null>(null);
  const [promoError, setPromoError] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);

  const [checkoutDraft, setCheckoutDraft] = useState<CheckoutDraft>(() => {
    try {
      const saved = localStorage.getItem(CHECKOUT_DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<CheckoutDraft>;
        return {
          customerName: parsed.customerName || '',
          customerEmail: parsed.customerEmail || '',
          customerPhone: extractIndianPhoneDigits(parsed.customerPhone || ''),
          shippingAddress: parsed.shippingAddress || '',
          city: parsed.city || '',
          district: parsed.district || '',
          state: parsed.state || '',
          postalCode: sanitizeIndianPincode(parsed.postalCode || ''),
          notifyContact: parsed.notifyContact || '',
          specialRequests: parsed.specialRequests || '',
        };
      }
    } catch {
      // ignore
    }
    return {
      customerName: '',
      customerEmail: '',
      customerPhone: '',
      shippingAddress: '',
      city: '',
      district: '',
      state: '',
      postalCode: '',
      notifyContact: '',
      specialRequests: '',
    };
  });

  const sessionStartRef = useRef<number>(Date.now());

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    setSearchOpen(false);
    setCartOpen(false);
    if (typeof window !== 'undefined') {
      const nextUrl = routeToPath(next);
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (currentUrl !== nextUrl) {
        window.history.pushState({}, '', nextUrl);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Sync browser Back/Forward buttons with app route state
  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRouteFromLocation(window.location.pathname, window.location.search));
      setSearchOpen(false);
      setCartOpen(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Persist cart & draft in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(localWishlist));
    } catch {
      // ignore
    }
  }, [localWishlist]);

  useEffect(() => {
    try {
      localStorage.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify(checkoutDraft));
    } catch {
      // ignore
    }
  }, [checkoutDraft]);

  // Load public catalog, promos & CMS once on boot
  const refreshProducts = useCallback(async () => {
    const dbProducts = await fetchActiveProducts();
    setProducts(dbProducts);
    setProductsFromDb(dbProducts.length > 0);
  }, []);

  const refreshCms = useCallback(async () => {
    const [nextCms, nextPromos] = await Promise.all([fetchCmsSettings(), fetchActivePromotions()]);
    setCms(nextCms);
    setPromotions(nextPromos);
  }, []);

  // Dynamically update document title, canonical URL, and OpenGraph/Twitter metadata per route
  useEffect(() => {
    const meta = getRouteMeta(route, cms.seoTitle, cms.seoDescription);
    if (meta.title) document.title = meta.title;
    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el && content) el.setAttribute('content', content);
    };
    setMeta('meta[name="description"]', meta.description);
    setMeta('meta[property="og:title"]', meta.title);
    setMeta('meta[property="og:description"]', meta.description);
    setMeta('meta[name="twitter:title"]', meta.title);
    setMeta('meta[name="twitter:description"]', meta.description);

    if (typeof window !== 'undefined') {
      const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
      setMeta('meta[property="og:url"]', canonicalUrl);
      const canonicalLink = document.querySelector('link[rel="canonical"]');
      if (canonicalLink) canonicalLink.setAttribute('href', canonicalUrl);
    }
  }, [cms.seoDescription, cms.seoTitle, route]);

  useEffect(() => {
    void refreshProducts();
    void refreshCms();
  }, [refreshProducts, refreshCms]);

  // Auth listener
  const checkAdminRole = useCallback(async (u: User): Promise<boolean> => {
    if (isUserAdminEmail(u.email, u.emailVerified)) return true;
    try {
      const snap = await getDoc(doc(db, 'admins', u.uid));
      return snap.exists();
    } catch {
      return false;
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) {
      setProfile(null);
      return;
    }
    const p = await fetchOrCreateUserProfile(
      auth.currentUser.uid,
      auth.currentUser.email || '',
      auth.currentUser.displayName,
      auth.currentUser.photoURL,
    );
    setProfile(p);
    setCheckoutDraft((prev) => ({
      ...prev,
      customerName: prev.customerName || p.fullName || '',
      customerEmail: prev.customerEmail || p.email || '',
      customerPhone: prev.customerPhone || extractIndianPhoneDigits(p.phone || ''),
      postalCode: prev.postalCode || sanitizeIndianPincode(p.postalCode || ''),
      notifyContact: prev.notifyContact || (p.notifyContactName ? `${p.notifyContactName} ${p.notifyContactPhone}`.trim() : ''),
    }));
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const [adminFlag, userProf] = await Promise.all([
          checkAdminRole(nextUser),
          fetchOrCreateUserProfile(
            nextUser.uid,
            nextUser.email || '',
            nextUser.displayName,
            nextUser.photoURL,
          ).catch(() => null),
        ]);
        setIsAdmin(adminFlag);
        if (adminFlag && isUserAdminEmail(nextUser.email, nextUser.emailVerified)) {
          void ensureAdminRecord(
            nextUser.uid,
            nextUser.email || '',
            nextUser.displayName,
            userProf?.role,
          );
        }
        if (userProf) {
          const syncedProfile: UserProfile =
            adminFlag && userProf.role !== 'admin' ? { ...userProf, role: 'admin' } : userProf;
          setProfile(syncedProfile);
          setCheckoutDraft((prev) => ({
            ...prev,
            customerName: prev.customerName || syncedProfile.fullName || '',
            customerEmail: prev.customerEmail || syncedProfile.email || '',
            customerPhone: prev.customerPhone || extractIndianPhoneDigits(syncedProfile.phone || ''),
            postalCode: prev.postalCode || sanitizeIndianPincode(syncedProfile.postalCode || ''),
          }));
        }
      } else {
        setIsAdmin(false);
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [checkAdminRole]);

  // Log session duration on unload (only for authenticated verified users)
  useEffect(() => {
    const handleUnload = () => {
      const durationSec = Math.min(86400, Math.round((Date.now() - sessionStartRef.current) / 1000));
      if (durationSec > 5 && auth.currentUser?.emailVerified) {
        void trackEvent({ eventType: 'session_summary', sessionDurationSec: durationSec, featureUsed: route.name });
      }
    };
    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  }, [route.name]);

  const loginWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthModalOpen(false);
      showToast('Signed in successfully.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('Could not complete sign-in. Please allow popups and try again.');
      }
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setIsAdmin(false);
    showToast('Signed out.');
    if (route.name === 'admin') navigate({ name: 'home' });
  }, [navigate, route.name, showToast]);

  const logEvent = useCallback((event: Parameters<typeof trackEvent>[0]) => {
    void trackEvent(event);
  }, []);

  // Cart actions
  const addToCart = useCallback(
    (item: CartItem, openDrawer = true) => {
      setCart((prev) => {
        const idx = prev.findIndex((c) => c.key === item.key);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + item.quantity };
          return updated;
        }
        return [...prev, item];
      });
      if (openDrawer) setCartOpen(true);
      showToast(`Added ${item.title} to your bag.`);
      void trackEvent({ eventType: 'add_to_cart', selectedProductId: item.productId, featureUsed: 'cart' });
    },
    [showToast],
  );

  const updateCartQty = useCallback((key: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((c) => c.key !== key));
      return;
    }
    setCart((prev) => prev.map((c) => (c.key === key ? { ...c, quantity: Math.min(20, qty) } : c)));
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((c) => c.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedPromo(null);
    setPromoError('');
  }, []);

  const clearLocalStoreState = useCallback(() => {
    setCart([]);
    setAppliedPromo(null);
    setPromoError('');
    setLocalWishlist([]);
    setLastOrder(null);
    setProducts([]);
    setProductsFromDb(false);
    setPromotions([]);
    try {
      localStorage.removeItem(CART_STORAGE_KEY);
      localStorage.removeItem(WISHLIST_STORAGE_KEY);
      localStorage.removeItem(CHECKOUT_DRAFT_KEY);
    } catch {
      // ignore
    }
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, i) => sum + i.price * i.quantity, 0), [cart]);

  const applyPromoCode = useCallback(
    (rawCode: string): boolean => {
      const code = rawCode.trim().toUpperCase();
      setPromoError('');
      if (!code) {
        setPromoError('Please enter a promo code.');
        return false;
      }
      const match = promotions.find((p) => p.active && p.code.toUpperCase() === code);
      if (!match) {
        setPromoError('Invalid or expired promo code.');
        return false;
      }
      if (cartSubtotal < match.minOrderValue) {
        setPromoError(`Minimum order of ₹${match.minOrderValue} required for ${match.code}.`);
        return false;
      }
      setAppliedPromo(match);
      showToast(`Code ${match.code} applied.`);
      return true;
    },
    [cartSubtotal, promotions, showToast],
  );

  const clearPromo = useCallback(() => {
    setAppliedPromo(null);
    setPromoError('');
  }, []);

  const discountAmount = useMemo(() => {
    if (!appliedPromo || cartSubtotal < appliedPromo.minOrderValue) return 0;
    if (appliedPromo.type === 'percentage') return Math.round((cartSubtotal * appliedPromo.value) / 100);
    if (appliedPromo.type === 'fixed' || appliedPromo.type === 'bundle') return Math.min(cartSubtotal, appliedPromo.value);
    return 0;
  }, [appliedPromo, cartSubtotal]);

  const freeDeliveryThreshold = cms.shippingFreeThreshold > 0 ? cms.shippingFreeThreshold : FREE_DELIVERY_THRESHOLD;

  const shippingQuote = useMemo(
    () =>
      calculateDynamicShipping({
        subtotal: cartSubtotal,
        discountAmount,
        itemCount: cart.length,
        freeDeliveryPromo: Boolean(appliedPromo?.type === 'free_shipping' && cartSubtotal >= appliedPromo.minOrderValue),
        freeThreshold: freeDeliveryThreshold,
        pincode: checkoutDraft.postalCode,
        city: checkoutDraft.city,
        district: checkoutDraft.district,
        state: checkoutDraft.state,
      }),
    [
      appliedPromo,
      cart.length,
      cartSubtotal,
      checkoutDraft.city,
      checkoutDraft.district,
      checkoutDraft.postalCode,
      checkoutDraft.state,
      discountAmount,
      freeDeliveryThreshold,
    ],
  );

  const shippingFee = shippingQuote.fee;
  const taxAmount = 0;
  const cartTotal = Math.max(0, cartSubtotal - discountAmount + shippingFee);

  // Wishlist
  const wishlistIds = profile?.wishlistIds ?? localWishlist;
  const toggleWishlist = useCallback(
    async (productId: string) => {
      const exists = wishlistIds.includes(productId);
      const next = exists ? wishlistIds.filter((id) => id !== productId) : [...wishlistIds, productId];
      setLocalWishlist(next);
      if (user && profile) {
        setProfile({ ...profile, wishlistIds: next });
        await updateUserProfile(user.uid, { wishlistIds: next });
      }
      showToast(exists ? 'Removed from saved list.' : 'Saved to your wishlist.');
    },
    [profile, showToast, user, wishlistIds],
  );

  const value: StoreContextValue = {
    route,
    navigate,
    user,
    profile,
    authReady,
    isAdmin,
    loginWithGoogle,
    logout,
    refreshProfile,
    authModalOpen,
    setAuthModalOpen,
    products,
    productsFromDb,
    refreshProducts,
    promotions,
    cms,
    refreshCms,
    cart,
    cartOpen,
    setCartOpen,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    cartCount,
    cartSubtotal,
    appliedPromo,
    promoError,
    applyPromoCode,
    clearPromo,
    discountAmount,
    shippingFee,
    shippingQuote,
    freeDeliveryThreshold,
    taxAmount,
    cartTotal,
    searchOpen,
    setSearchOpen,
    toggleWishlist,
    wishlistIds,
    checkoutDraft,
    setCheckoutDraft,
    lastOrder,
    setLastOrder,
    toast,
    showToast,
    logEvent,
    clearLocalStoreState,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider.');
  return ctx;
}
