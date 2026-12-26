import type { AppRoute } from '../types/store';

export const BRAND_LOGO_URL =
  '/assets/aistudio/WhatsApp_Image_2026-12-26_at_4.33.54_PM_ead6bdf7.jpeg';

const VALID_ACCOUNT_TABS = new Set(['profile', 'orders', 'wishlist', 'preferences']);

function getBasePrefix(): string {
  const rawBase = (import.meta.env.BASE_URL || '/').trim();
  if (!rawBase || rawBase === './' || rawBase === '/') return '';
  return `/${rawBase.replace(/^\/+|\/+$/g, '')}`;
}

function stripBasePrefix(pathname: string): string {
  const prefix = getBasePrefix();
  if (prefix && pathname.startsWith(prefix)) {
    const rest = pathname.slice(prefix.length);
    return rest.startsWith('/') ? rest : `/${rest}`;
  }
  return pathname || '/';
}

export function routeToPath(route: AppRoute): string {
  const prefix = getBasePrefix();
  let path = '/';
  const params = new URLSearchParams();

  switch (route.name) {
    case 'home':
      path = '/';
      break;
    case 'products':
      path = '/products';
      if (route.category) params.set('category', route.category);
      if (route.collection) params.set('collection', route.collection);
      if (route.search) params.set('q', route.search);
      break;
    case 'product':
      path = `/product/${encodeURIComponent(route.id)}`;
      break;
    case 'checkout':
      path = '/address';
      break;
    case 'payment':
      path = '/payment';
      break;
    case 'account':
      path = route.tab && route.tab !== 'orders' ? `/account/${route.tab}` : '/account';
      break;
    case 'contact':
      path = '/contact';
      break;
    case 'terms':
      path = '/terms';
      break;
    case 'refund-policy':
      path = '/refund-policy';
      break;
    case 'admin':
      path = route.tab && route.tab !== 'dashboard' ? `/admin/${route.tab}` : '/admin';
      break;
    default:
      path = '/';
      break;
  }

  const query = params.toString();
  const fullPath = path === '/' ? `${prefix || ''}/` : `${prefix}${path}`;
  return query ? `${fullPath}?${query}` : fullPath;
}

export function parseRouteFromLocation(pathname: string, search: string): AppRoute {
  const cleanPath = stripBasePrefix(pathname).replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);

  // Backwards compatibility for legacy ?product=ID links
  const legacyProductId = params.get('product')?.trim();
  if (cleanPath === '/' && legacyProductId) {
    return { name: 'product', id: legacyProductId };
  }

  if (cleanPath === '/') {
    return { name: 'home' };
  }

  if (cleanPath === '/products' || cleanPath === '/shop') {
    const category = params.get('category')?.trim() || undefined;
    const collection = params.get('collection')?.trim() || undefined;
    const q = params.get('q')?.trim() || params.get('search')?.trim() || undefined;
    return { name: 'products', category, collection, search: q };
  }

  const collectionsMatch = cleanPath.match(/^\/collections\/([^/]+)$/i);
  if (collectionsMatch) {
    const slug = decodeURIComponent(collectionsMatch[1]).replace(/-/g, ' ');
    const titleCased = slug.replace(/\b\w/g, (ch) => ch.toUpperCase());
    return { name: 'products', category: titleCased };
  }

  const productMatch = cleanPath.match(/^\/product\/([^/]+)$/i);
  if (productMatch) {
    return { name: 'product', id: decodeURIComponent(productMatch[1]) };
  }

  if (cleanPath === '/address' || cleanPath === '/adress' || cleanPath === '/checkout') {
    return { name: 'checkout' };
  }

  if (cleanPath === '/payment') {
    return { name: 'payment' };
  }

  const accountMatch = cleanPath.match(/^\/account(?:\/([^/]+))?$/i);
  if (accountMatch) {
    const rawTab = accountMatch[1]?.toLowerCase();
    const tab = rawTab && VALID_ACCOUNT_TABS.has(rawTab)
      ? (rawTab as 'profile' | 'orders' | 'wishlist' | 'preferences')
      : undefined;
    return { name: 'account', tab };
  }

  if (cleanPath === '/contact') {
    return { name: 'contact' };
  }

  if (cleanPath === '/terms') {
    return { name: 'terms' };
  }

  if (cleanPath === '/refund-policy' || cleanPath === '/refund') {
    return { name: 'refund-policy' };
  }

  const adminMatch = cleanPath.match(/^\/admin(?:\/([^/]+))?$/i);
  if (adminMatch) {
    return { name: 'admin', tab: adminMatch[1]?.toLowerCase() || undefined };
  }

  return { name: 'home' };
}

export function getRouteMeta(route: AppRoute, fallbackTitle: string, fallbackDesc: string): {
  title: string;
  description: string;
} {
  const brand = 'Trinetra Trends by Falguni Sharma';
  switch (route.name) {
    case 'products':
      return {
        title: route.category
          ? `${route.category} – ${brand}`
          : `Shop Collection – ${brand}`,
        description: fallbackDesc,
      };
    case 'product':
      return {
        title: `Product Details – ${brand}`,
        description: fallbackDesc,
      };
    case 'checkout':
      return {
        title: `Delivery Address – ${brand}`,
        description: 'Enter your Indian delivery address and pincode for dynamic shipping from Sri Ganganagar.',
      };
    case 'payment':
      return {
        title: `UPI Payment – ${brand}`,
        description: 'Complete your order securely via UPI at Trinetra Trends by Falguni Sharma.',
      };
    case 'account':
      return {
        title: `My Account – ${brand}`,
        description: 'Manage your orders, wishlist, profile, and preferences.',
      };
    case 'contact':
      return {
        title: `Contact Studio – ${brand}`,
        description: 'Reach Trinetra Trends by Falguni Sharma for custom wedding thalis, bridal choodi packs, and support.',
      };
    case 'terms':
      return {
        title: `Terms & Conditions – ${brand}`,
        description: 'Terms and conditions for shopping with Trinetra Trends by Falguni Sharma.',
      };
    case 'refund-policy':
      return {
        title: `Refund & Return Policy – ${brand}`,
        description: 'Return, exchange, and refund policy for Trinetra Trends by Falguni Sharma.',
      };
    case 'admin':
      return {
        title: `Admin Console – ${brand}`,
        description: 'Studio management console for Trinetra Trends.',
      };
    default:
      return {
        title: fallbackTitle,
        description: fallbackDesc,
      };
  }
}
