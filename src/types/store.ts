export type ProductStatus = 'active' | 'draft' | 'pending_review' | 'hidden';
export type OrderStatus =
  | 'pending'
  | 'order_received'
  | 'payment_under_review'
  | 'payment_confirmed'
  | 'payment_not_received'
  | 'partial_payment_refunded'
  | 'packed'
  | 'ready_for_dispatch'
  | 'shipped'
  | 'shipping'
  | 'arrived_at_city'
  | 'arriving_today'
  | 'delivered'
  | 'order_completed'
  | 'order_refunded'
  | 'cancelled'
  | 'return_requested'
  | 'returned';
export type PaymentMethod = 'upi' | 'card' | 'cod' | 'gateway_pending';
export type PaymentStatus =
  | 'under_review'
  | 'payment_confirmed'
  | 'payment_not_received'
  | 'partial_payment_refunded'
  | 'pending_gateway'
  | 'cod_pending'
  | 'paid'
  | 'refunded';
export type PromoType = 'percentage' | 'fixed' | 'free_shipping' | 'bundle';
export type EnquiryType = 'contact' | 'chat' | 'custom_thali' | 'support';
export type EnquiryStatus = 'open' | 'replied' | 'resolved';

export interface ProductVariant {
  id: string;
  label: string;
  size: string;
  color: string;
  colorHex: string;
  sku: string;
  price: number;
  stock: number;
  imageIndex?: number;
}

export interface ProductImage {
  url: string;
  alt: string;
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  sku: string;
  category: string;
  subcategory: string;
  collection: string;
  price: number;
  compareAtPrice?: number;
  status: ProductStatus;
  stock: number;
  reorderThreshold: number;
  description: string;
  material: string;
  brand: string;
  vendor: string;
  weight: string;
  dimensions: string;
  careInstructions: string;
  tags: string[];
  images: string[];
  imageAlts?: string[];
  videoUrl: string;
  model3dLabel: string;
  variants: ProductVariant[];
  metaTitle: string;
  metaDescription: string;
  featured: boolean;
  rating: number;
  reviewCount: number;
  salesCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  adminReply: string;
  adminRepliedAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  postalCode: string;
  gender: string;
  website: string;
  photoURL: string;
  timeZone: string;
  language: string;
  favoriteCategories: string[];
  wishlistIds: string[];
  savedAddresses: SavedAddress[];
  notifyContactName: string;
  notifyContactPhone: string;
  marketingConsent: boolean;
  newsletter: boolean;
  role: 'customer' | 'admin';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  key: string;
  productId: string;
  title: string;
  sku: string;
  price: number;
  quantity: number;
  image: string;
  variantLabel?: string;
  color?: string;
  size?: string;
}

export interface OrderItem {
  productId: string;
  title: string;
  sku: string;
  price: number;
  quantity: number;
  image: string;
  variantLabel?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  invoiceNumber?: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  shippingAddress: string;
  city?: string;
  state?: string;
  postalCode?: string;
  notifyContact?: string;
  specialRequests?: string;
  items: OrderItem[];
  subtotal: number;
  discountCode?: string;
  discountAmount?: number;
  shippingFee?: number;
  taxAmount?: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentApp?: string;
  paymentTransactionId?: string;
  refundedAmount?: number;
  refundTransactionDetails?: string;
  paymentStatusNote?: string;
  status: OrderStatus;
  trackingNumber?: string;
  courierName?: string;
  returnReason?: string;
  returnRequestedAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Promotion {
  id: string;
  code: string;
  type: PromoType;
  value: number;
  minOrderValue: number;
  description?: string;
  active: boolean;
  startsAt?: string;
  endsAt?: string;
  usageCount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HeroSlide {
  image: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaTarget: string;
}

export interface CmsSettings {
  announcementBarText: string;
  heroSlides: HeroSlide[];
  seoTitle: string;
  seoDescription: string;
  shippingFreeThreshold: number;
  standardShippingFee: number;
  taxRatePercent: number;
  paymentCodEnabled: boolean;
  paymentGatewayNote: string;
  upiId?: string;
  upiPhone?: string;
  instagramHandle: string;
  instagramDmUrl: string;
  contactEmail: string;
  contactPhone: string;
  storeAddress: string;
  tcContent: string;
  refundPolicyContent: string;
  privacyNotice: string;
  updatedAt?: unknown;
}

export interface Enquiry {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  type: EnquiryType;
  status: EnquiryStatus;
  adminReply?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AnalyticsEvent {
  id: string;
  userId: string;
  eventType: 'search' | 'view_product' | 'add_to_cart' | 'ad_click' | 'session_summary';
  queryText?: string;
  selectedProductId?: string;
  featureUsed?: string;
  sessionDurationSec?: number;
  trafficSource?: string;
  createdAt?: unknown;
}

export interface PurchaseOrder {
  id: string;
  sku: string;
  productId: string;
  productTitle: string;
  quantity: number;
  supplierName: string;
  status: 'draft' | 'ordered' | 'received';
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Vendor {
  id: string;
  name: string;
  email: string;
  commissionPercent: number;
  skuCount?: number;
  pendingPayout?: number;
  payoutStatus: 'pending' | 'approved' | 'paid';
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GoogleSheetsConfig {
  spreadsheetId: string;
  spreadsheetUrl: string;
  sheetName: string;
  storeBaseUrl?: string;
  lastSyncedAt?: string;
  updatedAt?: unknown;
}

export type AppRoute =
  | { name: 'home' }
  | { name: 'products'; category?: string; collection?: string; search?: string }
  | { name: 'product'; id: string }
  | { name: 'checkout' }
  | { name: 'payment' }
  | { name: 'account'; tab?: 'profile' | 'orders' | 'wishlist' | 'preferences' }
  | { name: 'track-order'; orderNumber?: string }
  | { name: 'contact' }
  | { name: 'terms' }
  | { name: 'refund-policy' }
  | { name: 'admin'; tab?: string };
