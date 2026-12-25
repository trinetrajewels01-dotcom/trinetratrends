import type { CmsSettings, Product, Promotion } from '../types/store';

export const STORE_IMAGES = {
  templeBeadedSet: '/assets/aistudio/194e117a-7b42-4247-9775-e4a11b97b6f7_534d386d.jpg',
  heroBridal: '/src/assets/images/hero_bridal_jewellery_1798202974376.jpg',
  heroThali: '/src/assets/images/hero_decorated_thali_1798202973208.jpg',
  choodi: '/src/assets/images/product_bridal_choodi_1798202974182.jpg',
  mangalsutra: '/src/assets/images/product_mangalsutra_1798202974603.jpg',
  earrings: '/src/assets/images/product_kundan_earrings_1798202975955.jpg',
  bracelets: '/src/assets/images/product_gold_bracelets_1798202974534.jpg',
} as const;

export const CATEGORIES = [
  'All',
  'Jewellery',
  'Wedding Thalis',
  'Choodi Gift Packs',
  'Mangalsutra',
  'Earrings',
  'Bracelets',
] as const;

export const INITIAL_CMS_SETTINGS: CmsSettings = {
  announcementBarText: 'Free Shipping on orders over ₹999 · Customised Wedding Thalis crafted to order',
  heroSlides: [
    {
      image: STORE_IMAGES.templeBeadedSet,
      title: 'Trinetra Trends',
      subtitle: 'Emerald & Ruby Temple Beaded Necklace Set · New Arrival',
      ctaLabel: 'Shop New Arrival',
      ctaTarget: 'Jewellery',
    },
    {
      image: STORE_IMAGES.heroBridal,
      title: 'Trinetra Trends',
      subtitle: 'by Falguni Sharma · Bridal Heritage & Handcrafted Jewellery',
      ctaLabel: 'Explore Collection',
      ctaTarget: 'products',
    },
    {
      image: STORE_IMAGES.heroThali,
      title: 'Trinetra Trends',
      subtitle: 'Customised Decorated Thalis for Weddings & Sacred Rituals',
      ctaLabel: 'Shop Wedding Thalis',
      ctaTarget: 'Wedding Thalis',
    },
    {
      image: STORE_IMAGES.choodi,
      title: 'Trinetra Trends',
      subtitle: 'Heirloom Bridal Choodi Gift Packs in Velvet & Carved Wood',
      ctaLabel: 'View Choodi Packs',
      ctaTarget: 'Choodi Gift Packs',
    },
    {
      image: STORE_IMAGES.mangalsutra,
      title: 'Trinetra Trends',
      subtitle: 'Artisan Polki & Black-Bead Mangalsutras for Every Ceremony',
      ctaLabel: 'Shop Mangalsutra',
      ctaTarget: 'Mangalsutra',
    },
    {
      image: STORE_IMAGES.earrings,
      title: 'Trinetra Trends',
      subtitle: 'Hand-Set Kundan Chandbalis & Natural Pearl Drops',
      ctaLabel: 'Shop Earrings',
      ctaTarget: 'Earrings',
    },
    {
      image: STORE_IMAGES.bracelets,
      title: 'Trinetra Trends',
      subtitle: 'Meenakari Enamel Kadas & Fine Bridal Bracelets',
      ctaLabel: 'Shop Bracelets',
      ctaTarget: 'Bracelets',
    },
  ],
  seoTitle: 'Trinetra Trends by Falguni Sharma – Jewellery & Wedding Thalis',
  seoDescription:
    'Discover handcrafted Indian jewellery, customised wedding pooja thalis, bridal choodi gift packs, mangalsutras, bracelets, and kundan earrings.',
  shippingFreeThreshold: 999,
  standardShippingFee: 99,
  taxRatePercent: 3,
  paymentCodEnabled: true,
  paymentGatewayNote:
    'Online payment gateway (UPI / Cards / NetBanking) is being connected shortly. You may place orders via Cash on Delivery or Reserve & Pay Later via Invoice Link.',
  instagramHandle: '@trinetratrends',
  instagramDmUrl: 'https://ig.me/m/trinetratrends',
  contactEmail: 'trinetrajewels01@gmail.com',
  contactPhone: '+91 73404 75075',
  storeAddress: 'Trinetra Trends, Sri Ganganagar, Rajasthan',
  tcContent: `1. Acceptance of Terms
Welcome to Trinetra Trends by Falguni Sharma. By accessing our storefront, creating an account, or placing an order, you agree to these Terms & Conditions.

2. Handcrafted & Customised Products
Each wedding thali, choodi gift pack, and jewellery piece is handcrafted by artisans. Slight variations in stone cut, embroidery layout, pearl shape, or antique gold tone reflect genuine craftsmanship and are not considered defects.

3. Pricing, Taxes & Orders
All prices are displayed in Indian Rupees (INR). Applicable GST and shipping fees are itemized during checkout prior to order confirmation. Orders over ₹999 qualify for complimentary standard shipping unless otherwise stated.

4. Customisation & Lead Times
Customised wedding thalis and personalised bridal choodi packs typically require 4–7 business days to craft before dispatch. Please mention wedding dates clearly in the special requests field.

5. Account & Data Privacy
We collect account details (name, email, phone, postal code, optional profile preferences), order histories, reviews, search queries, and browsing usage metrics to deliver order updates, improve product discovery, and honor custom requests. We do not sell customer data.

6. Intellectual Property
All photography, product designs, embroidery patterns, brand marks, and written content belong to Trinetra Trends by Falguni Sharma.

7. Payment Gateway Transition
Where online gateway integration is pending, Cash on Delivery (COD) and Reservation Invoice orders remain valid upon phone/email confirmation.`,
  refundPolicyContent: `1. Return & Exchange Eligibility
Standard non-customised jewellery (earrings, bracelets, mangalsutras) may be requested for return or exchange within 7 days of delivery in unused, unworn condition with original tags and heirloom keepsake packaging intact.

2. Non-Returnable Items
Customised decorated wedding thalis, personalised bridal choodi gift packs, altered bangle sizes, and hygiene-sensitive pierced earrings with broken seals are non-returnable unless damaged in transit or incorrect upon arrival.

3. Damaged or Incorrect Shipment Claims
Please record a continuous unboxing video and notify us via your Account Order Portal, email (trinetrajewels01@gmail.com), or Instagram DM (@trinetratrends) within 48 hours of delivery. We will arrange a free replacement or full refund after verification.

4. One-Click Return Requests
Signed-in customers can visit Account > Orders, select a delivered order, and submit a return request with a brief reason. Our studio reviews requests within 24–48 business hours.

5. Refund Timelines
Once returned items pass quality inspection, approved refunds are issued within 5–7 business days to your original payment method or agreed UPI/bank transfer for COD orders.

6. Order Cancellation
Pending orders may be cancelled directly from your Account Portal before they are marked Packed or Shipped.`,
  privacyNotice:
    'Trinetra Trends collects account information, delivery contacts, preferences (language, timezone, favorites), order history, reviews/comments, search queries, and session usage data strictly to fulfill orders, personalize recommendations, and provide customer support. You can review or update your preferences anytime in Account Settings.',
};

export const SEED_PRODUCTS: Omit<Product, 'createdAt' | 'updatedAt'>[] = [];

export const SEED_PROMOTIONS: Omit<Promotion, 'createdAt' | 'updatedAt'>[] = [];
