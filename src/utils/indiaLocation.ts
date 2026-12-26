export interface PincodeLookupResult {
  pincode: string;
  city: string;
  district: string;
  state: string;
  postOffice?: string;
}

export interface ShippingQuote {
  fee: number;
  distanceKm: number | null;
  originLabel: string;
  destinationLabel: string;
  isFree: boolean;
  reason: 'empty' | 'threshold' | 'promo' | 'distance' | 'estimate';
}

export const FREE_DELIVERY_THRESHOLD = 999;

// Origin: Sri Ganganagar, Rajasthan
export const ORIGIN_NAME = 'Sri Ganganagar';
const ORIGIN_COORDS: [number, number] = [29.9038, 73.8772];

// Calibration anchors provided by store:
// Sri Ganganagar -> Jaipur = ₹49
// Sri Ganganagar -> Ahmedabad = ₹89
const JAIPUR_COORDS: [number, number] = [26.9124, 75.7873];
const AHMEDABAD_COORDS: [number, number] = [23.0225, 72.5714];

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLon = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

const JAIPUR_DISTANCE_KM = haversineKm(ORIGIN_COORDS, JAIPUR_COORDS);
const AHMEDABAD_DISTANCE_KM = haversineKm(ORIGIN_COORDS, AHMEDABAD_COORDS);
const RATE_PER_KM = (89 - 49) / (AHMEDABAD_DISTANCE_KM - JAIPUR_DISTANCE_KM);
const BASE_FEE = 49 - JAIPUR_DISTANCE_KM * RATE_PER_KM;

// Major Indian cities & districts coordinates for accurate distance calculation
const CITY_COORDS: Record<string, [number, number]> = {
  // Rajasthan
  'sri ganganagar': ORIGIN_COORDS,
  ganganagar: ORIGIN_COORDS,
  suratgarh: [29.3228, 73.9022],
  hanumangarh: [29.5815, 74.3294],
  anupgarh: [29.1904, 73.2082],
  bikaner: [28.0229, 73.3119],
  churu: [28.2921, 74.9672],
  jhunjhunu: [28.1289, 75.3995],
  sikar: [27.6094, 75.1399],
  jaipur: JAIPUR_COORDS,
  alwar: [27.553, 76.6346],
  ajmer: [26.4499, 74.6399],
  pushkar: [26.4897, 74.5511],
  nagaur: [27.202, 73.7336],
  jodhpur: [26.2389, 73.0243],
  jaisalmer: [26.9157, 70.9083],
  barmer: [25.7521, 71.3967],
  pali: [25.7711, 73.3234],
  bhilwara: [25.3407, 74.6313],
  kota: [25.2138, 75.8648],
  bundi: [25.4305, 75.6499],
  bharatpur: [27.2152, 77.4898],
  udaipur: [24.5854, 73.7125],
  chittorgarh: [24.8887, 74.6269],
  tonk: [26.1664, 75.7885],
  sirohi: [24.8826, 72.8588],
  jalore: [25.3452, 72.6152],
  banswara: [23.5461, 74.435],
  // Gujarat
  ahmedabad: AHMEDABAD_COORDS,
  gandhinagar: [23.2156, 72.6369],
  surat: [21.1702, 72.8311],
  vadodara: [22.3072, 73.1812],
  baroda: [22.3072, 73.1812],
  rajkot: [22.3039, 70.8022],
  bhavnagar: [21.7645, 72.1519],
  jamnagar: [22.4707, 70.0577],
  junagadh: [21.5222, 70.4579],
  anand: [22.5645, 72.9289],
  mehsana: [23.588, 72.3693],
  kutch: [23.7337, 69.8597],
  bhuj: [23.242, 69.6669],
  vapi: [20.3893, 72.9106],
  // Punjab & Haryana & Chandigarh
  abohar: [30.1453, 74.1993],
  fazilka: [30.4036, 74.028],
  bathinda: [30.211, 74.9455],
  firozpur: [30.9257, 74.6131],
  ferozepur: [30.9257, 74.6131],
  amritsar: [31.634, 74.8723],
  jalandhar: [31.326, 75.5762],
  ludhiana: [30.901, 75.8573],
  patiala: [30.3398, 76.3869],
  mohali: [30.7046, 76.7179],
  chandigarh: [30.7333, 76.7794],
  panchkula: [30.6942, 76.8606],
  ambala: [30.3752, 76.7821],
  sirsa: [29.5349, 75.0289],
  hisar: [29.1492, 75.7217],
  rohtak: [28.8955, 76.6066],
  karnal: [29.6857, 76.9905],
  panipat: [29.3909, 76.9635],
  gurugram: [28.4595, 77.0266],
  gurgaon: [28.4595, 77.0266],
  faridabad: [28.4089, 77.3178],
  sonipat: [28.9931, 77.0151],
  // Delhi NCR & UP & UK
  delhi: [28.6139, 77.209],
  'new delhi': [28.6139, 77.209],
  noida: [28.5355, 77.391],
  'gautam buddha nagar': [28.5355, 77.391],
  ghaziabad: [28.6692, 77.4538],
  meerut: [28.9845, 77.7064],
  agra: [27.1767, 78.0081],
  mathura: [27.4924, 77.6737],
  aligarh: [27.8974, 78.088],
  bareilly: [28.367, 79.4304],
  moradabad: [28.8386, 78.7733],
  lucknow: [26.8467, 80.9462],
  kanpur: [26.4499, 80.3319],
  varanasi: [25.3176, 82.9739],
  prayagraj: [25.4358, 81.8463],
  allahabad: [25.4358, 81.8463],
  gorakhpur: [26.7606, 83.3732],
  jhansi: [25.4484, 78.5685],
  dehradun: [30.3165, 78.0322],
  haridwar: [29.9457, 78.1642],
  rishikesh: [30.0869, 78.2676],
  nainital: [29.3919, 79.4542],
  // North hills
  shimla: [31.1048, 77.1734],
  dharamshala: [32.219, 76.3234],
  manali: [32.2432, 77.1892],
  jammu: [32.7266, 74.857],
  srinagar: [34.0837, 74.7973],
  leh: [34.1526, 77.577],
  // Central India
  indore: [22.7196, 75.8577],
  bhopal: [23.2599, 77.4126],
  gwalior: [26.2183, 78.1828],
  jabalpur: [23.1815, 79.9864],
  ujjain: [23.1765, 75.7885],
  raipur: [21.2514, 81.6296],
  bilaspur: [22.0797, 82.1409],
  // Maharashtra & Goa
  mumbai: [19.076, 72.8777],
  'mumbai suburban': [19.1136, 72.8697],
  thane: [19.2183, 72.9781],
  'navi mumbai': [19.033, 73.0297],
  pune: [18.5204, 73.8567],
  nagpur: [21.1458, 79.0882],
  nashik: [19.9975, 73.7898],
  aurangabad: [19.8762, 75.3433],
  kolhapur: [16.705, 74.2433],
  panaji: [15.4909, 73.8278],
  // South India
  hyderabad: [17.385, 78.4867],
  secunderabad: [17.4399, 78.4983],
  warangal: [17.9689, 79.5941],
  visakhapatnam: [17.6868, 83.2185],
  vijayawada: [16.5062, 80.648],
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  mysuru: [12.2958, 76.6394],
  mysore: [12.2958, 76.6394],
  mangaluru: [12.9141, 74.856],
  chennai: [13.0827, 80.2707],
  coimbatore: [11.0168, 76.9558],
  madurai: [9.9252, 78.1198],
  kochi: [9.9312, 76.2673],
  ernakulam: [9.9816, 76.2999],
  thiruvananthapuram: [8.5241, 76.9366],
  kozhikode: [11.2588, 75.7804],
  puducherry: [11.9416, 79.8083],
  // East & Northeast India
  kolkata: [22.5726, 88.3639],
  howrah: [22.5958, 88.2636],
  siliguri: [26.7271, 88.3953],
  darjeeling: [27.041, 88.2663],
  patna: [25.5941, 85.1376],
  gaya: [24.7955, 85.0002],
  ranchi: [23.3441, 85.3096],
  jamshedpur: [22.8046, 86.2029],
  bhubaneswar: [20.2961, 85.8245],
  cuttack: [20.4625, 85.883],
  puri: [19.8135, 85.8312],
  guwahati: [26.1445, 91.7362],
  shillong: [25.5788, 91.8933],
  gangtok: [27.3389, 88.6065],
  agartala: [23.8315, 91.2868],
  imphal: [24.817, 93.9368],
};

// State centroid fallbacks when exact city/district isn't in CITY_COORDS
const STATE_COORDS: Record<string, [number, number]> = {
  rajasthan: [26.9124, 75.7873],
  punjab: [30.901, 75.8573],
  haryana: [29.0588, 76.0856],
  delhi: [28.6139, 77.209],
  chandigarh: [30.7333, 76.7794],
  'uttar pradesh': [26.8467, 80.9462],
  uttarakhand: [30.0668, 79.0193],
  'himachal pradesh': [31.1048, 77.1734],
  'jammu and kashmir': [33.7782, 76.5762],
  'jammu & kashmir': [33.7782, 76.5762],
  ladakh: [34.1526, 77.577],
  gujarat: [22.2587, 71.1924],
  'madhya pradesh': [22.9734, 78.6569],
  chhattisgarh: [21.2787, 81.8661],
  maharashtra: [19.7515, 75.7139],
  goa: [15.2993, 74.124],
  bihar: [25.0961, 85.3131],
  jharkhand: [23.6102, 85.2799],
  'west bengal': [22.9868, 87.855],
  odisha: [20.9517, 85.0985],
  sikkim: [27.533, 88.5122],
  assam: [26.2006, 92.9376],
  meghalaya: [25.467, 91.3662],
  manipur: [24.6637, 93.9063],
  tripura: [23.9408, 91.9882],
  nagaland: [26.1584, 94.5624],
  mizoram: [23.1645, 92.9376],
  'arunachal pradesh': [28.218, 94.7278],
  telangana: [18.1124, 79.0193],
  'andhra pradesh': [15.9129, 79.74],
  karnataka: [15.3173, 75.7139],
  tamil: [11.1271, 78.6569],
  'tamil nadu': [11.1271, 78.6569],
  kerala: [10.8505, 76.2711],
  puducherry: [11.9416, 79.8083],
  'dadra and nagar haveli and daman and diu': [20.4283, 72.8397],
  'andaman and nicobar islands': [11.7401, 92.6586],
  lakshadweep: [10.5667, 72.6417],
};

// Built-in instant lookup for key cities & fallback if postal API is offline
const PINCODE_PREFIX_FALLBACK: Record<string, { city: string; district: string; state: string }> = {
  '335': { city: 'Sri Ganganagar', district: 'Sri Ganganagar', state: 'Rajasthan' },
  '334': { city: 'Bikaner', district: 'Bikaner', state: 'Rajasthan' },
  '302': { city: 'Jaipur', district: 'Jaipur', state: 'Rajasthan' },
  '303': { city: 'Jaipur', district: 'Jaipur', state: 'Rajasthan' },
  '305': { city: 'Ajmer', district: 'Ajmer', state: 'Rajasthan' },
  '313': { city: 'Udaipur', district: 'Udaipur', state: 'Rajasthan' },
  '324': { city: 'Kota', district: 'Kota', state: 'Rajasthan' },
  '342': { city: 'Jodhpur', district: 'Jodhpur', state: 'Rajasthan' },
  '380': { city: 'Ahmedabad', district: 'Ahmedabad', state: 'Gujarat' },
  '382': { city: 'Gandhinagar', district: 'Gandhinagar', state: 'Gujarat' },
  '390': { city: 'Vadodara', district: 'Vadodara', state: 'Gujarat' },
  '395': { city: 'Surat', district: 'Surat', state: 'Gujarat' },
  '360': { city: 'Rajkot', district: 'Rajkot', state: 'Gujarat' },
  '110': { city: 'New Delhi', district: 'New Delhi', state: 'Delhi' },
  '122': { city: 'Gurugram', district: 'Gurugram', state: 'Haryana' },
  '201': { city: 'Noida', district: 'Gautam Buddha Nagar', state: 'Uttar Pradesh' },
  '160': { city: 'Chandigarh', district: 'Chandigarh', state: 'Chandigarh' },
  '141': { city: 'Ludhiana', district: 'Ludhiana', state: 'Punjab' },
  '143': { city: 'Amritsar', district: 'Amritsar', state: 'Punjab' },
  '151': { city: 'Bathinda', district: 'Bathinda', state: 'Punjab' },
  '400': { city: 'Mumbai', district: 'Mumbai', state: 'Maharashtra' },
  '411': { city: 'Pune', district: 'Pune', state: 'Maharashtra' },
  '440': { city: 'Nagpur', district: 'Nagpur', state: 'Maharashtra' },
  '452': { city: 'Indore', district: 'Indore', state: 'Madhya Pradesh' },
  '462': { city: 'Bhopal', district: 'Bhopal', state: 'Madhya Pradesh' },
  '500': { city: 'Hyderabad', district: 'Hyderabad', state: 'Telangana' },
  '560': { city: 'Bengaluru', district: 'Bengaluru', state: 'Karnataka' },
  '600': { city: 'Chennai', district: 'Chennai', state: 'Tamil Nadu' },
  '682': { city: 'Kochi', district: 'Ernakulam', state: 'Kerala' },
  '700': { city: 'Kolkata', district: 'Kolkata', state: 'West Bengal' },
  '226': { city: 'Lucknow', district: 'Lucknow', state: 'Uttar Pradesh' },
  '282': { city: 'Agra', district: 'Agra', state: 'Uttar Pradesh' },
  '248': { city: 'Dehradun', district: 'Dehradun', state: 'Uttarakhand' },
  '800': { city: 'Patna', district: 'Patna', state: 'Bihar' },
  '751': { city: 'Bhubaneswar', district: 'Khordha', state: 'Odisha' },
  '781': { city: 'Guwahati', district: 'Kamrup', state: 'Assam' },
};

// First-digit India Post zone centroids fallback
const ZONE_FALLBACK_COORDS: Record<string, [number, number]> = {
  '1': [29.5, 76.5],
  '2': [27.0, 80.5],
  '3': [25.5, 73.5],
  '4': [20.5, 75.5],
  '5': [15.5, 77.5],
  '6': [11.5, 77.5],
  '7': [23.5, 87.5],
  '8': [24.5, 85.5],
};

export function isValidIndianPincode(raw: string): boolean {
  return /^[1-9][0-9]{5}$/.test(raw.trim());
}

export function sanitizeIndianPincode(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 6);
}

export function extractIndianPhoneDigits(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}

export function isValidIndianPhoneDigits(digits: string): boolean {
  return /^[6-9]\d{9}$/.test(digits);
}

export function formatIndianPhone(digits: string): string {
  const clean = extractIndianPhoneDigits(digits);
  return clean ? `+91 ${clean}` : '';
}

const lookupCache = new Map<string, PincodeLookupResult>();

export async function lookupIndianPincode(pincode: string): Promise<PincodeLookupResult | null> {
  const clean = sanitizeIndianPincode(pincode);
  if (!isValidIndianPincode(clean)) return null;

  const cached = lookupCache.get(clean);
  if (cached) return cached;

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`https://api.postalpincode.in/pincode/${clean}`, {
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as {
        Status?: string;
        PostOffice?: {
          Name?: string;
          District?: string;
          State?: string;
          Block?: string;
          Division?: string;
        }[];
      }[];
      const entry = data?.[0];
      if (entry?.Status === 'Success' && entry.PostOffice && entry.PostOffice.length > 0) {
        const po = entry.PostOffice[0];
        const district = (po.District || '').trim();
        const block = (po.Block && po.Block !== 'NA' ? po.Block : '').trim();
        const state = (po.State || '').trim();
        const city = block || district || (po.Name || '').trim();
        const result: PincodeLookupResult = {
          pincode: clean,
          city,
          district: district || city,
          state,
          postOffice: (po.Name || '').trim() || undefined,
        };
        lookupCache.set(clean, result);
        return result;
      }
      if (entry?.Status === 'Error') {
        return null;
      }
    }
  } catch {
    // Fall back to local prefix lookup below
  }

  const prefix3 = clean.slice(0, 3);
  const fallback = PINCODE_PREFIX_FALLBACK[prefix3];
  if (fallback) {
    const result: PincodeLookupResult = { pincode: clean, ...fallback };
    lookupCache.set(clean, result);
    return result;
  }
  return null;
}

function resolveCoords(city?: string, district?: string, state?: string, pincode?: string): [number, number] | null {
  const candidates = [city, district].filter(Boolean).map((s) => s!.trim().toLowerCase());

  for (const name of candidates) {
    if (CITY_COORDS[name]) return CITY_COORDS[name];
    // Partial match for names like "Jaipur Urban", "Ahmedabad City", "Sri Ganganagar HO"
    for (const key of Object.keys(CITY_COORDS)) {
      if (name.includes(key) || key.includes(name)) {
        return CITY_COORDS[key];
      }
    }
  }

  const cleanState = state?.trim().toLowerCase();
  if (cleanState && STATE_COORDS[cleanState]) {
    return STATE_COORDS[cleanState];
  }

  const cleanPin = sanitizeIndianPincode(pincode || '');
  if (cleanPin.length === 6) {
    const prefix3 = cleanPin.slice(0, 3);
    const fb = PINCODE_PREFIX_FALLBACK[prefix3];
    if (fb) {
      const fbKey = fb.city.toLowerCase();
      if (CITY_COORDS[fbKey]) return CITY_COORDS[fbKey];
    }
    const zone = ZONE_FALLBACK_COORDS[cleanPin[0]];
    if (zone) return zone;
  }

  return null;
}

export function calculateDynamicShipping(params: {
  subtotal: number;
  discountAmount: number;
  itemCount: number;
  freeDeliveryPromo?: boolean;
  freeThreshold?: number;
  pincode?: string;
  city?: string;
  district?: string;
  state?: string;
}): ShippingQuote {
  const {
    subtotal,
    discountAmount,
    itemCount,
    freeDeliveryPromo,
    freeThreshold = FREE_DELIVERY_THRESHOLD,
    pincode,
    city,
    district,
    state,
  } = params;

  if (itemCount === 0) {
    return {
      fee: 0,
      distanceKm: null,
      originLabel: ORIGIN_NAME,
      destinationLabel: '',
      isFree: true,
      reason: 'empty',
    };
  }

  if (freeDeliveryPromo) {
    return {
      fee: 0,
      distanceKm: null,
      originLabel: ORIGIN_NAME,
      destinationLabel: city || district || state || '',
      isFree: true,
      reason: 'promo',
    };
  }

  const effectiveSubtotal = Math.max(0, subtotal - discountAmount);
  if (freeThreshold > 0 && effectiveSubtotal >= freeThreshold) {
    return {
      fee: 0,
      distanceKm: null,
      originLabel: ORIGIN_NAME,
      destinationLabel: city || district || state || '',
      isFree: true,
      reason: 'threshold',
    };
  }

  const coords = resolveCoords(city, district, state, pincode);
  if (!coords) {
    return {
      fee: 49,
      distanceKm: null,
      originLabel: ORIGIN_NAME,
      destinationLabel: '',
      isFree: false,
      reason: 'estimate',
    };
  }

  const dist = haversineKm(ORIGIN_COORDS, coords);
  // Local Sri Ganganagar delivery (within 40 km)
  const rawFee = dist < 40 ? 29 : Math.round(BASE_FEE + dist * RATE_PER_KM);
  const fee = Math.max(29, Math.min(249, rawFee));
  const destLabel = [city || district, state].filter(Boolean).join(', ');

  return {
    fee,
    distanceKm: Math.round(dist),
    originLabel: ORIGIN_NAME,
    destinationLabel: destLabel || pincode || '',
    isFree: false,
    reason: 'distance',
  };
}
