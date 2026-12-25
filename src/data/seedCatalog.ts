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

export const SEED_PRODUCTS: Omit<Product, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'prod-temple-ruby-beaded-set',
    title: 'Emerald & Ruby Temple Beaded Necklace Set',
    slug: 'emerald-ruby-temple-beaded-necklace-set',
    sku: 'TT-JWL-007',
    category: 'Jewellery',
    subcategory: 'Beaded Necklace Sets',
    collection: 'Rajwada Edit',
    price: 2299,
    compareAtPrice: 2999,
    status: 'active',
    stock: 12,
    reorderThreshold: 4,
    description:
      'Handcrafted antique matte gold-plated temple necklace set featuring multi-strand emerald green and deep ruby micro-beads accented with translucent champagne crystal beads. Finished with an intricately sculpted square temple pendant with a ruby center stone, floral bail, gold ghungroo drops, and matching square stud earrings.',
    material: 'Antique Gold-Plated Brass, Micro-Beads, Champagne Crystal & Ruby Accents',
    brand: 'Trinetra Trends by Falguni Sharma',
    vendor: 'Falguni Sharma Atelier',
    weight: '78 g (set)',
    dimensions: 'Adjustable thread dori · 4.8 cm square pendant · 2.8 cm earrings',
    careInstructions: 'Store flat in an airtight velvet pouch away from perfume, hairspray, and moisture.',
    tags: ['jewellery', 'necklace set', 'temple', 'emerald', 'ruby', 'beaded', 'ghungroo', 'festive', 'new arrival'],
    images: [STORE_IMAGES.templeBeadedSet],
    imageAlts: ['Emerald and ruby multi-strand beaded temple necklace set with matching square earrings'],
    videoUrl: '',
    model3dLabel: '360° Pendant & Earring Detail Preview',
    variants: [
      { id: 'v-tmp-er', label: 'Standard · Emerald & Ruby', size: 'Adjustable', color: 'Emerald Ruby', colorHex: '#6E1D27', sku: 'TT-JWL-007-ER', price: 2299, stock: 12, imageIndex: 0 },
    ],
    metaTitle: 'Emerald & Ruby Temple Beaded Necklace Set | Trinetra Trends',
    metaDescription: 'Handcrafted multi-strand emerald and ruby beaded necklace set with antique gold square temple pendant and matching earrings by Falguni Sharma.',
    featured: true,
    rating: 5.0,
    reviewCount: 0,
    salesCount: 18,
  },
  {
    id: 'prod-royal-sindoor-thali',
    title: 'Royal Gota Patti Wedding Pooja Thali',
    slug: 'royal-gota-patti-wedding-pooja-thali',
    sku: 'TT-THL-001',
    category: 'Wedding Thalis',
    subcategory: 'Bridal Pooja Thalis',
    collection: 'Shubh Vivah',
    price: 2499,
    compareAtPrice: 3199,
    status: 'active',
    stock: 14,
    reorderThreshold: 5,
    description:
      'Hand-decorated brass wedding pooja thali framed with antique pearl lace, mirror work border, deep crimson velvet inlay, and intricate gold gota patti motifs. Includes matching hammered brass diya, kumkum & chawal bowls, sacred bell, and ribbon-tied kalash accent.',
    material: 'Handcrafted Brass, Velvet, Pearl Trim & Gota Patti',
    brand: 'Trinetra Trends by Falguni Sharma',
    vendor: 'Falguni Sharma Atelier',
    weight: '850 g',
    dimensions: '14 inch diameter',
    careInstructions: 'Wipe velvet gently with a dry soft brush; keep brass accents dry and store in the provided muslin pouch.',
    tags: ['wedding thali', 'customised', 'pooja', 'gota patti', 'bridal', 'festive'],
    images: [STORE_IMAGES.heroThali, STORE_IMAGES.heroBridal],
    imageAlts: ['Royal Gota Patti Wedding Pooja Thali overhead', 'Bridal styling alongside wedding essentials'],
    videoUrl: '',
    model3dLabel: '360° Atelier Inspection Preview',
    variants: [
      { id: 'v-thl-12', label: '12 Inch · Crimson Velvet', size: '12 in', color: 'Crimson', colorHex: '#6E1D27', sku: 'TT-THL-001-12C', price: 2199, stock: 6, imageIndex: 0 },
      { id: 'v-thl-14', label: '14 Inch · Crimson Velvet', size: '14 in', color: 'Crimson', colorHex: '#6E1D27', sku: 'TT-THL-001-14C', price: 2499, stock: 5, imageIndex: 0 },
      { id: 'v-thl-14g', label: '14 Inch · Ivory Gold', size: '14 in', color: 'Ivory Gold', colorHex: '#C8B288', sku: 'TT-THL-001-14G', price: 2699, stock: 3, imageIndex: 1 },
    ],
    metaTitle: 'Royal Gota Patti Wedding Pooja Thali | Trinetra Trends',
    metaDescription: 'Hand-decorated customised wedding pooja thali with velvet inlay, brass diya, and mirror work by Falguni Sharma.',
    featured: true,
    rating: 4.9,
    reviewCount: 2,
    salesCount: 48,
  },
  {
    id: 'prod-heirloom-choodi-box',
    title: 'Heirloom Bridal Choodi Gift Pack',
    slug: 'heirloom-bridal-choodi-gift-pack',
    sku: 'TT-CHD-002',
    category: 'Choodi Gift Packs',
    subcategory: 'Bridal Bangle Sets',
    collection: 'Shubh Vivah',
    price: 3899,
    compareAtPrice: 4699,
    status: 'active',
    stock: 9,
    reorderThreshold: 4,
    description:
      'Complete traditional bridal choodi ensemble featuring deep sindoor crimson and ivory kundan-studded bangles, presented inside a hand-carved walnut keepsake box lined in champagne silk. Ideal for bridal gifting, shagan, and wedding morning ceremonies.',
    material: 'Glass & Lac Bangles, Antique Kundan, Carved Wood Box',
    brand: 'Trinetra Trends by Falguni Sharma',
    vendor: 'Falguni Sharma Atelier',
    weight: '1.1 kg (with keepsake box)',
    dimensions: 'Box 28 × 14 × 10 cm',
    careInstructions: 'Avoid direct perfume spray and water contact. Keep fastened inside the velvet silk box after wear.',
    tags: ['choodi', 'gift pack', 'bridal', 'bangles', 'shagan', 'crimson'],
    images: [STORE_IMAGES.choodi, STORE_IMAGES.heroBridal],
    imageAlts: ['Heirloom bridal choodi bangles inside carved wooden box', 'Bridal styling view'],
    videoUrl: '',
    model3dLabel: '360° Box & Stack Preview',
    variants: [
      { id: 'v-chd-24', label: '2.4 · Crimson & Ivory', size: '2.4', color: 'Crimson Ivory', colorHex: '#7A1F2B', sku: 'TT-CHD-002-24', price: 3899, stock: 3, imageIndex: 0 },
      { id: 'v-chd-26', label: '2.6 · Crimson & Ivory', size: '2.6', color: 'Crimson Ivory', colorHex: '#7A1F2B', sku: 'TT-CHD-002-26', price: 3899, stock: 4, imageIndex: 0 },
      { id: 'v-chd-28', label: '2.8 · Crimson & Ivory', size: '2.8', color: 'Crimson Ivory', colorHex: '#7A1F2B', sku: 'TT-CHD-002-28', price: 3999, stock: 2, imageIndex: 0 },
    ],
    metaTitle: 'Heirloom Bridal Choodi Gift Pack | Trinetra Trends',
    metaDescription: 'Traditional crimson and ivory bridal choodi bangle gift pack presented in a silk-lined carved wooden box.',
    featured: true,
    rating: 4.8,
    reviewCount: 1,
    salesCount: 36,
  },
  {
    id: 'prod-lotus-polki-mangalsutra',
    title: 'Kamal Polki Lotus Mangalsutra',
    slug: 'kamal-polki-lotus-mangalsutra',
    sku: 'TT-MNG-003',
    category: 'Mangalsutra',
    subcategory: 'Pendant Mangalsutras',
    collection: 'Nitya Heritage',
    price: 1850,
    compareAtPrice: 2350,
    status: 'active',
    stock: 22,
    reorderThreshold: 6,
    description:
      'Refined everyday-to-festive mangalsutra pairing a delicate hand-strung black bead and gold-tone chain with an uncut polki lotus pendant finished in matte 22k gold plating and fine gold droplet fringes.',
    material: '22k Gold-Plated Brass, Uncut Glass Polki, Black Beads',
    brand: 'Trinetra Trends by Falguni Sharma',
    vendor: 'Falguni Sharma Atelier',
    weight: '18 g',
    dimensions: '18 inch chain · 3.2 cm pendant',
    careInstructions: 'Store flat in an airtight zip pouch away from humidity and cosmetics.',
    tags: ['mangalsutra', 'polki', 'lotus', 'daily wear', 'gold plated', 'bridal'],
    images: [STORE_IMAGES.mangalsutra, STORE_IMAGES.heroBridal],
    imageAlts: ['Kamal Polki Lotus Mangalsutra on travertine stone', 'Bridal pairing view'],
    videoUrl: '',
    model3dLabel: '360° Pendant Detail View',
    variants: [
      { id: 'v-mng-18', label: '18 Inch · Matte Gold', size: '18 in', color: 'Antique Gold', colorHex: '#B69249', sku: 'TT-MNG-003-18', price: 1850, stock: 12, imageIndex: 0 },
      { id: 'v-mng-24', label: '24 Inch · Matte Gold', size: '24 in', color: 'Antique Gold', colorHex: '#B69249', sku: 'TT-MNG-003-24', price: 2050, stock: 10, imageIndex: 0 },
    ],
    metaTitle: 'Kamal Polki Lotus Mangalsutra | Trinetra Trends',
    metaDescription: 'Handcrafted matte gold-plated mangalsutra with uncut polki lotus pendant and black bead chain.',
    featured: true,
    rating: 4.9,
    reviewCount: 1,
    salesCount: 64,
  },
  {
    id: 'prod-ruby-kundan-chandbali',
    title: 'Noor Ruby Kundan Chandbali Earrings',
    slug: 'noor-ruby-kundan-chandbali-earrings',
    sku: 'TT-EAR-004',
    category: 'Earrings',
    subcategory: 'Chandbali & Jhumkas',
    collection: 'Shubh Vivah',
    price: 1699,
    compareAtPrice: 2199,
    status: 'active',
    stock: 18,
    reorderThreshold: 5,
    description:
      'Statement heirloom chandbali earrings hand-set with glowing uncut kundan petals, deep ruby cabochon centers, antique matte filigree work, and cascading clusters of luminous pearl drops.',
    material: 'Antique Gold-Plated Alloy, Kundan Stones, Faux Pearls',
    brand: 'Trinetra Trends by Falguni Sharma',
    vendor: 'Falguni Sharma Atelier',
    weight: '26 g (pair)',
    dimensions: '6.8 cm drop length',
    careInstructions: 'Clean with a soft dry cloth after each wear; avoid soaking in liquid cleaners.',
    tags: ['earrings', 'chandbali', 'kundan', 'ruby', 'pearls', 'festive', 'wedding'],
    images: [STORE_IMAGES.earrings, STORE_IMAGES.heroBridal],
    imageAlts: ['Noor Ruby Kundan Chandbali Earrings on limestone pedestal', 'Bridal styling'],
    videoUrl: '',
    model3dLabel: '360° Filigree Angle View',
    variants: [
      { id: 'v-ear-ruby', label: 'Ruby & Pearl', size: 'Free', color: 'Ruby Pink', colorHex: '#9E1F47', sku: 'TT-EAR-004-RB', price: 1699, stock: 12, imageIndex: 0 },
      { id: 'v-ear-em', label: 'Emerald & Pearl', size: 'Free', color: 'Emerald', colorHex: '#1D5B47', sku: 'TT-EAR-004-EM', price: 1699, stock: 6, imageIndex: 0 },
    ],
    metaTitle: 'Noor Ruby Kundan Chandbali Earrings | Trinetra Trends',
    metaDescription: 'Handcrafted antique gold kundan chandbali earrings with ruby accents and natural pearl drops.',
    featured: true,
    rating: 5.0,
    reviewCount: 1,
    salesCount: 71,
  },
  {
    id: 'prod-meenakari-kada-trio',
    title: 'Ivory Meenakari Kada & Cuff Trio',
    slug: 'ivory-meenakari-kada-cuff-trio',
    sku: 'TT-BRC-005',
    category: 'Bracelets',
    subcategory: 'Kadas & Cuffs',
    collection: 'Nitya Heritage',
    price: 1450,
    compareAtPrice: 1950,
    status: 'active',
    stock: 15,
    reorderThreshold: 5,
    description:
      'Versatile set of three stackable pieces: a hand-painted ivory meenakari floral hinged kada with polki centerpiece, an open chain-draped floral cuff, and a delicate antique gold charm link bracelet.',
    material: 'Gold-Plated Brass, Meenakari Enamel, Kundan Accents',
    brand: 'Trinetra Trends by Falguni Sharma',
    vendor: 'Falguni Sharma Atelier',
    weight: '52 g (set)',
    dimensions: 'Adjustable cuffs · Hinged 2.4/2.6',
    careInstructions: 'Keep dry and avoid abrasive friction on hand-painted enamel surfaces.',
    tags: ['bracelets', 'kada', 'meenakari', 'cuff', 'gift', 'ivory'],
    images: [STORE_IMAGES.bracelets, STORE_IMAGES.choodi],
    imageAlts: ['Ivory meenakari kada bracelet trio on travertine', 'Layered styling'],
    videoUrl: '',
    model3dLabel: '360° Enamel Detailing View',
    variants: [
      { id: 'v-brc-24', label: '2.4 Fit · Ivory Enamel', size: '2.4', color: 'Ivory Gold', colorHex: '#DED5C3', sku: 'TT-BRC-005-24', price: 1450, stock: 8, imageIndex: 0 },
      { id: 'v-brc-26', label: '2.6 Fit · Ivory Enamel', size: '2.6', color: 'Ivory Gold', colorHex: '#DED5C3', sku: 'TT-BRC-005-26', price: 1450, stock: 7, imageIndex: 0 },
    ],
    metaTitle: 'Ivory Meenakari Kada & Cuff Trio | Trinetra Trends',
    metaDescription: 'Hand-painted ivory meenakari enamel bridal kada and delicate chain cuff bracelet set.',
    featured: true,
    rating: 4.8,
    reviewCount: 0,
    salesCount: 39,
  },
  {
    id: 'prod-rajwada-polki-bridal-set',
    title: 'Rajwada Polki Bridal Jewellery Set',
    slug: 'rajwada-polki-bridal-jewellery-set',
    sku: 'TT-JWL-006',
    category: 'Jewellery',
    subcategory: 'Bridal Necklace Sets',
    collection: 'Rajwada Edit',
    price: 5499,
    compareAtPrice: 6899,
    status: 'active',
    stock: 3,
    reorderThreshold: 4,
    description:
      'Regal heirloom bridal choker necklace paired with matching chandbali earrings, featuring emerald center focal stone, ruby cabochons, uncut polki clusters, and hand-knotted pearl fringes designed for pheras and receptions.',
    material: 'Antique Gold-Plated Brass, Polki, Semi-Precious Accents, Pearls',
    brand: 'Trinetra Trends by Falguni Sharma',
    vendor: 'Falguni Sharma Atelier',
    weight: '135 g (set)',
    dimensions: 'Adjustable silk dori tassel closure',
    careInstructions: 'Store separately in soft cotton pouch inside hard box to protect pearl tassels.',
    tags: ['jewellery', 'bridal set', 'choker', 'polki', 'emerald', 'wedding'],
    images: [STORE_IMAGES.heroBridal, STORE_IMAGES.earrings],
    imageAlts: ['Rajwada Polki Bridal Necklace and matching earrings', 'Close-up earrings'],
    videoUrl: '',
    model3dLabel: '360° Full Bridal Suite View',
    variants: [
      { id: 'v-jwl-em', label: 'Emerald & Ruby Classic', size: 'Adjustable', color: 'Antique Gold', colorHex: '#8C6E3B', sku: 'TT-JWL-006-ER', price: 5499, stock: 3, imageIndex: 0 },
    ],
    metaTitle: 'Rajwada Polki Bridal Jewellery Set | Trinetra Trends',
    metaDescription: 'Statement antique gold polki bridal choker necklace set with matching chandbali earrings.',
    featured: true,
    rating: 5.0,
    reviewCount: 0,
    salesCount: 22,
  },
];

export const SEED_PROMOTIONS: Omit<Promotion, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'promo-welcome10',
    code: 'WELCOME10',
    type: 'percentage',
    value: 10,
    minOrderValue: 999,
    description: '10% off your first Trinetra Trends order above ₹999',
    active: true,
    startsAt: '2026-01-01',
    endsAt: '2027-12-31',
    usageCount: 14,
  },
  {
    id: 'promo-vivah500',
    code: 'VIVAH500',
    type: 'fixed',
    value: 500,
    minOrderValue: 3500,
    description: '₹500 off bridal thali & choodi gift bundles above ₹3,500',
    active: true,
    startsAt: '2026-01-01',
    endsAt: '2027-12-31',
    usageCount: 8,
  },
  {
    id: 'promo-freeship',
    code: 'FREESHIP',
    type: 'free_shipping',
    value: 0,
    minOrderValue: 499,
    description: 'Complimentary standard delivery on orders above ₹499',
    active: true,
    startsAt: '2026-01-01',
    endsAt: '2027-12-31',
    usageCount: 21,
  },
];
