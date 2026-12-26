import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { INITIAL_CMS_SETTINGS } from '../data/seedCatalog';
import type {
  AnalyticsEvent,
  CmsSettings,
  Enquiry,
  Order,
  OrderStatus,
  Product,
  Promotion,
  PurchaseOrder,
  Review,
  UserProfile,
  Vendor,
} from '../types/store';
import { sanitizeId, slugify, stripUndefined } from '../utils/format';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAILS,
  db,
  handleFirestoreError,
  OperationType,
} from './config';

export function isUserAdminEmail(email?: string | null, emailVerified?: boolean): boolean {
  if (!emailVerified || !email) return false;
  const normalized = email.toLowerCase();
  return BOOTSTRAPPED_ADMIN_EMAILS.some((adminEmail) => adminEmail.toLowerCase() === normalized);
}

export async function ensureAdminRecord(
  uid: string,
  email: string,
  displayName?: string | null,
  currentRole?: string,
): Promise<void> {
  try {
    const adminRef = doc(db, 'admins', uid);
    const adminSnap = await getDoc(adminRef);
    if (!adminSnap.exists()) {
      await setDoc(adminRef, {
        uid,
        email: email.slice(0, 180),
        name: (
          displayName ||
          (email.toLowerCase() === 'trinetrajewels01@gmail.com' ? 'Trinetra Trends Admin' : 'Bhagesh Sharma')
        ).slice(0, 120),
        role: 'admin',
        grantedAt: serverTimestamp(),
      });
    }
    if (currentRole !== 'admin') {
      await updateDoc(doc(db, 'users', uid), {
        role: 'admin',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    console.warn('Could not sync admin whitelist record:', err);
  }
}

// ---------- Products ----------
export async function fetchActiveProducts(): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), where('status', '==', 'active'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
  } catch (err) {
    console.warn('Could not fetch active products from Firestore.', err);
    return [];
  }
}

export async function fetchAllProductsAdmin(): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'products');
  }
}

export async function upsertProduct(
  product: Partial<Product> & { title: string; price: number; category: string },
  existingId?: string,
): Promise<string> {
  const id = sanitizeId(existingId || `prod-${slugify(product.title)}-${Date.now().toString(36).slice(-4)}`);
  const path = `products/${id}`;
  const slug = slugify(product.slug || product.title);
  const basePayload = stripUndefined({
    title: product.title.slice(0, 160),
    slug: slug.slice(0, 160),
    sku: (product.sku || `TT-${Date.now().toString(36).toUpperCase().slice(-5)}`).slice(0, 64),
    category: product.category.slice(0, 80),
    subcategory: (product.subcategory || '').slice(0, 80),
    collection: (product.collection || 'Signature').slice(0, 80),
    price: Number(product.price) || 0,
    compareAtPrice: product.compareAtPrice !== undefined ? Number(product.compareAtPrice) : undefined,
    status: product.status || 'active',
    stock: Math.max(0, Number(product.stock) || 0),
    reorderThreshold: Math.max(0, Number(product.reorderThreshold ?? 5)),
    description: (product.description || '').slice(0, 4000),
    material: (product.material || '').slice(0, 160),
    brand: (product.brand || 'Trinetra Trends by Falguni Sharma').slice(0, 120),
    vendor: (product.vendor || 'Falguni Sharma Atelier').slice(0, 120),
    weight: (product.weight || '').slice(0, 60),
    dimensions: (product.dimensions || '').slice(0, 120),
    careInstructions: (product.careInstructions || '').slice(0, 1000),
    tags: (product.tags || []).slice(0, 20),
    images: (product.images && product.images.length > 0 ? product.images : ['/src/assets/images/hero_bridal_jewellery_1798202974376.jpg']).slice(0, 12),
    imageAlts: product.imageAlts ? product.imageAlts.slice(0, 12) : undefined,
    videoUrl: (product.videoUrl || '').slice(0, 500),
    model3dLabel: (product.model3dLabel || '360° Atelier Preview').slice(0, 120),
    variants: (product.variants || []).slice(0, 30),
    metaTitle: (product.metaTitle || `${product.title} | Trinetra Trends`).slice(0, 160),
    metaDescription: (product.metaDescription || product.description || '').slice(0, 320),
    featured: Boolean(product.featured),
    rating: Number(product.rating ?? 5),
    reviewCount: Number(product.reviewCount ?? 0),
    salesCount: Number(product.salesCount ?? 0),
  });

  try {
    const ref = doc(db, 'products', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, { ...basePayload, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, { ...basePayload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeProduct(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
  }
}

// ---------- Clear Database (Admin Only) ----------
const CLEARABLE_COLLECTIONS = [
  'products',
  'reviews',
  'orders',
  'promotions',
  'enquiries',
  'analyticsEvents',
  'purchaseOrders',
  'vendors',
  'seedMeta',
] as const;

export async function clearAllStoreDataAdmin(): Promise<number> {
  let deletedCount = 0;
  let currentPath = 'products';
  try {
    for (const colName of CLEARABLE_COLLECTIONS) {
      currentPath = colName;
      let hasMore = true;
      while (hasMore) {
        const snap = await getDocs(query(collection(db, colName), limit(100)));
        if (snap.empty) {
          hasMore = false;
          break;
        }
        for (const docSnap of snap.docs) {
          currentPath = `${colName}/${docSnap.id}`;
          await deleteDoc(doc(db, colName, docSnap.id));
          deletedCount += 1;
        }
        hasMore = snap.size === 100;
      }
    }
    return deletedCount;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, currentPath);
  }
}

// ---------- Reviews ----------
export async function fetchProductReviews(productId?: string): Promise<Review[]> {
  try {
    const q = productId
      ? query(collection(db, 'reviews'), where('productId', '==', productId), limit(50))
      : query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch (err) {
    console.warn('Could not load reviews:', err);
    return [];
  }
}

export async function addReview(productId: string, rating: number, comment: string, userName: string): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in to post a review.');
  const id = `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'reviews', id), {
      productId,
      userId: uid,
      userName: userName.slice(0, 100) || 'Customer',
      rating: Math.max(1, Math.min(5, Math.round(rating))),
      comment: comment.trim().slice(0, 1500),
      adminReply: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `reviews/${id}`);
  }
}

export async function replyToReview(reviewId: string, replyText: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      adminReply: replyText.trim().slice(0, 1500),
      adminRepliedAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function deleteReview(reviewId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

// ---------- User Profiles ----------
export async function fetchOrCreateUserProfile(
  uid: string,
  email: string,
  displayName?: string | null,
  photoURL?: string | null,
): Promise<UserProfile> {
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const profile: Omit<UserProfile, 'createdAt' | 'updatedAt'> = {
      uid,
      fullName: (displayName || email.split('@')[0] || 'Customer').slice(0, 120),
      email: email.slice(0, 180),
      phone: '',
      postalCode: '',
      gender: '',
      website: '',
      photoURL: (photoURL || '').slice(0, 500),
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
      language: 'English (India)',
      favoriteCategories: [],
      wishlistIds: [],
      savedAddresses: [],
      notifyContactName: '',
      notifyContactPhone: '',
      marketingConsent: false,
      newsletter: true,
      role: 'customer',
    };
    await setDoc(ref, {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ...profile, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

export async function updateUserProfile(uid: string, updates: Partial<UserProfile>): Promise<void> {
  const allowed = stripUndefined({
    fullName: updates.fullName?.slice(0, 120),
    phone: updates.phone?.slice(0, 32),
    postalCode: updates.postalCode?.slice(0, 20),
    gender: updates.gender?.slice(0, 40),
    website: updates.website?.slice(0, 240),
    photoURL: updates.photoURL?.slice(0, 500),
    timeZone: updates.timeZone?.slice(0, 80),
    language: updates.language?.slice(0, 40),
    favoriteCategories: updates.favoriteCategories?.slice(0, 20),
    wishlistIds: updates.wishlistIds?.slice(0, 50),
    savedAddresses: updates.savedAddresses?.slice(0, 10),
    notifyContactName: updates.notifyContactName?.slice(0, 120),
    notifyContactPhone: updates.notifyContactPhone?.slice(0, 32),
    marketingConsent: updates.marketingConsent,
    newsletter: updates.newsletter,
  });
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...allowed,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

// ---------- Orders ----------
export async function createOrder(
  payload: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'status'> & { status?: OrderStatus },
): Promise<Order> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in to place your order.');
  const id = `ord-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const initialStatus: OrderStatus = payload.status || 'payment_under_review';
  const orderDoc = {
    ...stripUndefined(payload as unknown as Record<string, unknown>),
    userId: uid,
    status: initialStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'orders', id), orderDoc);
    return {
      ...payload,
      id,
      userId: uid,
      status: initialStatus,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `orders/${id}`);
  }
}

export async function fetchUserOrders(uid: string): Promise<Order[]> {
  try {
    const q = query(collection(db, 'orders'), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'orders');
  }
}

export async function fetchAllOrdersAdmin(): Promise<Order[]> {
  try {
    const q = query(collection(db, 'orders'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'orders');
  }
}

export async function updateOrderAdmin(orderId: string, updates: Partial<Order>): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      ...stripUndefined(updates as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function requestOrderReturn(orderId: string, reason: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'return_requested',
      returnReason: reason.trim().slice(0, 600),
      returnRequestedAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function cancelPendingOrder(orderId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
  }
}

// ---------- Promotions ----------
export async function fetchActivePromotions(): Promise<Promotion[]> {
  try {
    const q = query(collection(db, 'promotions'), where('active', '==', true), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Promotion, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchAllPromotionsAdmin(): Promise<Promotion[]> {
  try {
    const snap = await getDocs(query(collection(db, 'promotions'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Promotion, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'promotions');
  }
}

export async function upsertPromotion(promo: Omit<Promotion, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string): Promise<string> {
  const id = sanitizeId(existingId || `promo-${slugify(promo.code)}`);
  try {
    const ref = doc(db, 'promotions', id);
    const snap = await getDoc(ref);
    const data = stripUndefined({
      code: promo.code,
      type: promo.type,
      value: Number(promo.value) || 0,
      minOrderValue: Number(promo.minOrderValue) || 0,
      description: promo.description,
      active: Boolean(promo.active),
      startsAt: promo.startsAt,
      endsAt: promo.endsAt,
      usageCount: promo.usageCount !== undefined ? Number(promo.usageCount) : 0,
    });
    if (snap.exists()) {
      await updateDoc(ref, { ...data, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `promotions/${id}`);
  }
}

export async function deletePromotion(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'promotions', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `promotions/${id}`);
  }
}

// ---------- CMS Settings ----------
export async function fetchCmsSettings(): Promise<CmsSettings> {
  try {
    const snap = await getDoc(doc(db, 'cmsSettings', 'storefront'));
    if (snap.exists()) {
      const merged = { ...INITIAL_CMS_SETTINGS, ...(snap.data() as Partial<CmsSettings>) };
      if (!merged.contactEmail || merged.contactEmail.toLowerCase() === 'hello@trinetratrends.in') {
        merged.contactEmail = 'trinetrajewels01@gmail.com';
      }
      if (!merged.contactPhone || merged.contactPhone.replace(/\s+/g, '') === '+919829000000') {
        merged.contactPhone = '+91 73404 75075';
      }
      if (!merged.storeAddress || merged.storeAddress.includes('Jaipur Studio')) {
        merged.storeAddress = 'Trinetra Trends, Sri Ganganagar, Rajasthan';
      }
      if (!merged.standardShippingFee || merged.standardShippingFee === 99) {
        merged.standardShippingFee = 49;
      }
      if (
        !merged.announcementBarText ||
        merged.announcementBarText.includes('Flat ₹49 Delivery') ||
        merged.announcementBarText.includes('Free Shipping on orders over ₹999')
      ) {
        merged.announcementBarText = 'Free delivery at ₹999';
      }
      if (
        !merged.paymentGatewayNote ||
        merged.paymentGatewayNote.includes('Cash on Delivery') ||
        merged.paymentGatewayNote.includes('₹49 flat delivery')
      ) {
        merged.paymentGatewayNote = INITIAL_CMS_SETTINGS.paymentGatewayNote;
      }
      merged.shippingFreeThreshold = 999;
      merged.taxRatePercent = 0;
      merged.paymentCodEnabled = false;
      merged.upiPhone = !merged.upiPhone || merged.upiPhone.trim() === '7340475075'
        ? '9274744636'
        : merged.upiPhone.trim();
      merged.upiId = !merged.upiId || merged.upiId.trim() === '7340475075@upi'
        ? '9274744636@ptyes'
        : merged.upiId.trim();
      return merged;
    }
    return INITIAL_CMS_SETTINGS;
  } catch {
    return INITIAL_CMS_SETTINGS;
  }
}

export async function saveCmsSettings(settings: CmsSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'cmsSettings', 'storefront'), {
      ...stripUndefined({
        announcementBarText: settings.announcementBarText,
        heroSlides: settings.heroSlides,
        seoTitle: settings.seoTitle,
        seoDescription: settings.seoDescription,
        shippingFreeThreshold: Number(settings.shippingFreeThreshold) || 999,
        standardShippingFee: Number(settings.standardShippingFee) || 49,
        taxRatePercent: 0,
        paymentCodEnabled: false,
        paymentGatewayNote: settings.paymentGatewayNote,
        upiId: (settings.upiId || '9274744636@ptyes').trim().slice(0, 120),
        upiPhone: (settings.upiPhone || '9274744636').trim().slice(0, 32),
        instagramHandle: settings.instagramHandle,
        instagramDmUrl: settings.instagramDmUrl,
        contactEmail: settings.contactEmail,
        contactPhone: settings.contactPhone,
        storeAddress: settings.storeAddress,
        tcContent: settings.tcContent,
        refundPolicyContent: settings.refundPolicyContent,
        privacyNotice: settings.privacyNotice,
      }),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'cmsSettings/storefront');
  }
}

// ---------- Enquiries & Chat ----------
export async function submitEnquiry(payload: Omit<Enquiry, 'id' | 'userId' | 'status' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in to send an enquiry.');
  const id = `enq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'enquiries', id), {
      ...stripUndefined(payload as unknown as Record<string, unknown>),
      userId: uid,
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `enquiries/${id}`);
  }
}

export async function fetchAllEnquiriesAdmin(): Promise<Enquiry[]> {
  try {
    const snap = await getDocs(query(collection(db, 'enquiries'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Enquiry, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'enquiries');
  }
}

export async function replyEnquiryAdmin(id: string, reply: string, status: Enquiry['status'] = 'replied'): Promise<void> {
  try {
    await updateDoc(doc(db, 'enquiries', id), {
      adminReply: reply.slice(0, 2500),
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `enquiries/${id}`);
  }
}

// ---------- Analytics Events (Search, Browsing, Session Duration) ----------
export async function trackEvent(event: Omit<AnalyticsEvent, 'id' | 'userId' | 'createdAt'>): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return;
  const id = `evt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'analyticsEvents', id), {
      ...stripUndefined(event as unknown as Record<string, unknown>),
      userId: uid,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking analytics logging
  }
}

export async function fetchAnalyticsAdmin(): Promise<AnalyticsEvent[]> {
  try {
    const snap = await getDocs(query(collection(db, 'analyticsEvents'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnalyticsEvent, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'analyticsEvents');
  }
}

// ---------- Purchase Orders ----------
export async function fetchPurchaseOrdersAdmin(): Promise<PurchaseOrder[]> {
  try {
    const snap = await getDocs(query(collection(db, 'purchaseOrders'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PurchaseOrder, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'purchaseOrders');
  }
}

export async function createPurchaseOrder(po: Omit<PurchaseOrder, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const id = `po-${Date.now().toString(36)}`;
  try {
    await setDoc(doc(db, 'purchaseOrders', id), {
      ...stripUndefined(po as unknown as Record<string, unknown>),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `purchaseOrders/${id}`);
  }
}

export async function updatePurchaseOrderStatus(id: string, status: PurchaseOrder['status']): Promise<void> {
  try {
    await updateDoc(doc(db, 'purchaseOrders', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `purchaseOrders/${id}`);
  }
}

// ---------- Vendors / Marketplace Portal ----------
export async function fetchVendorsAdmin(): Promise<Vendor[]> {
  try {
    const snap = await getDocs(query(collection(db, 'vendors'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Vendor, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'vendors');
  }
}

export async function upsertVendor(v: Omit<Vendor, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string): Promise<string> {
  const id = sanitizeId(existingId || `vnd-${slugify(v.name)}`);
  try {
    const ref = doc(db, 'vendors', id);
    const snap = await getDoc(ref);
    const data = stripUndefined({
      name: v.name,
      email: v.email,
      commissionPercent: Number(v.commissionPercent) || 0,
      skuCount: v.skuCount !== undefined ? Number(v.skuCount) : 0,
      pendingPayout: v.pendingPayout !== undefined ? Number(v.pendingPayout) : 0,
      payoutStatus: v.payoutStatus,
      active: Boolean(v.active),
    });
    if (snap.exists()) {
      await updateDoc(ref, { ...data, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `vendors/${id}`);
  }
}
