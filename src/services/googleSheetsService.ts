import {
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithPopup,
} from 'firebase/auth';
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase/config';
import type { GoogleSheetsConfig, Order } from '../types/store';
import { formatDate } from '../utils/format';
import { getOrderStatusLabel, getPaymentStatusLabel } from '../utils/orderStatus';

export const GOOGLE_SHEETS_SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
] as const;

const sheetsProvider = new GoogleAuthProvider();
for (const scope of GOOGLE_SHEETS_SCOPES) {
  sheetsProvider.addScope(scope);
}

// Keep access token strictly in memory — never localStorage or sessionStorage.
let cachedAccessToken: string | null = null;
let cachedUid: string | null = null;

// Automatically clear token on sign-out or account switch.
onAuthStateChanged(auth, (user) => {
  if (!user || user.uid !== cachedUid) {
    cachedAccessToken = null;
    cachedUid = user ? user.uid : null;
  }
});

export function getCachedSheetsToken(): string | null {
  if (!auth.currentUser || auth.currentUser.uid !== cachedUid) {
    return null;
  }
  return cachedAccessToken;
}

export function clearCachedSheetsToken(): void {
  cachedAccessToken = null;
}

export async function connectGoogleSheets(): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in with your admin Google account first.');
  }
  sheetsProvider.setCustomParameters({
    login_hint: currentUser.email || '',
    prompt: 'consent',
  });
  const result = await reauthenticateWithPopup(currentUser, sheetsProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error('Google Sheets permission was not granted. Please try again.');
  }
  cachedAccessToken = credential.accessToken;
  cachedUid = result.user.uid;
  return cachedAccessToken;
}

export function getDefaultStoreBaseUrl(): string {
  if (typeof window === 'undefined') return '';
  const rawBase = (import.meta.env.BASE_URL || '/').trim();
  const normalizedBase =
    !rawBase || rawBase === './' || rawBase === '/'
      ? '/'
      : `/${rawBase.replace(/^\/+|\/+$/g, '')}/`;
  return `${window.location.origin}${normalizedBase}`;
}

export function buildProductUrl(productId: string, baseUrl?: string): string {
  const rawBase = (baseUrl || getDefaultStoreBaseUrl()).trim();
  if (!rawBase) return `/product/${encodeURIComponent(productId)}`;
  const cleanBase = rawBase.replace(/\/+$/, '');
  return `${cleanBase}/product/${encodeURIComponent(productId)}`;
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match?.[1]) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

export const ORDER_SHEET_HEADERS = [
  'Order Number',
  'Invoice Number',
  'Order Date',
  'Order Status',
  'Payment Confirmation',
  'Payment Method',
  'Payment App',
  'UPI Transaction / UTR #',
  'Customer Name',
  'Customer Email',
  'Customer Phone',
  'Shipping Address',
  'City',
  'State',
  'Postal Code',
  'Items Ordered',
  'Product Links',
  'Total Quantity',
  'Subtotal (INR)',
  'Discount Code',
  'Discount Amount (INR)',
  'Delivery Charge (INR)',
  'Order Total (INR)',
  'Refunded Amount (INR)',
  'Refund Transaction Details',
  'Studio / Payment Note',
  'Courier Name',
  'Tracking / AWB #',
  'Special Requests',
  'Last Synced At',
] as const;

export function orderToSheetRow(order: Order, storeBaseUrl?: string): (string | number)[] {
  const itemsText = order.items
    .map((item) => {
      const variant = item.variantLabel ? ` (${item.variantLabel})` : '';
      return `${item.title}${variant} x${item.quantity} (INR ${item.price})`;
    })
    .join('\n');

  const uniqueProductLinks = Array.from(
    new Set(order.items.map((item) => buildProductUrl(item.productId, storeBaseUrl))),
  ).join('\n');

  const totalQty = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return [
    order.orderNumber,
    order.invoiceNumber || '',
    formatDate(order.createdAt),
    getOrderStatusLabel(order.status),
    getPaymentStatusLabel(order.paymentStatus),
    order.paymentMethod.toUpperCase(),
    order.paymentApp || '',
    order.paymentTransactionId ? `'${order.paymentTransactionId}` : '',
    order.customerName,
    order.customerEmail,
    order.customerPhone ? `'${order.customerPhone}` : '',
    order.shippingAddress,
    order.city || '',
    order.state || '',
    order.postalCode ? `'${order.postalCode}` : '',
    itemsText,
    uniqueProductLinks,
    totalQty,
    order.subtotal ?? 0,
    order.discountCode || '',
    order.discountAmount ?? 0,
    order.shippingFee ?? 0,
    order.total ?? 0,
    order.refundedAmount ?? 0,
    order.refundTransactionDetails || '',
    order.paymentStatusNote || '',
    order.courierName || '',
    order.trackingNumber ? `'${order.trackingNumber}` : '',
    order.specialRequests || '',
    new Date().toISOString().replace('T', ' ').slice(0, 19),
  ];
}

export class SheetsApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'SheetsApiError';
    this.status = status;
  }
}

async function sheetsFetch<T>(url: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  if (res.status === 401) {
    clearCachedSheetsToken();
    throw new SheetsApiError('Your Google Sheets session expired. Please reconnect with Google.', 401);
  }
  if (!res.ok) {
    let errMsg = `Google Sheets request failed (${res.status}).`;
    try {
      const body = (await res.json()) as { error?: { message?: string } };
      if (body.error?.message) errMsg = body.error.message;
    } catch {
      // ignore parse error
    }
    throw new SheetsApiError(errMsg, res.status);
  }
  return (await res.json()) as T;
}

function quoteSheetName(name: string): string {
  return `'${name.replace(/'/g, "''")}'`;
}

export interface SheetMetadata {
  spreadsheetId: string;
  spreadsheetUrl: string;
  title: string;
  sheetName: string;
  sheetId: number;
}

export async function fetchSpreadsheetMetadata(spreadsheetId: string, token: string): Promise<SheetMetadata> {
  const data = await sheetsFetch<{
    spreadsheetId: string;
    spreadsheetUrl?: string;
    properties?: { title?: string };
    sheets?: { properties?: { sheetId?: number; title?: string } }[];
  }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(sheetId,title)`,
    token,
  );
  const firstSheet = data.sheets?.[0]?.properties;
  if (!firstSheet?.title) {
    throw new SheetsApiError('No sheet tabs found inside this spreadsheet.', 400);
  }
  return {
    spreadsheetId: data.spreadsheetId,
    spreadsheetUrl: data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
    title: data.properties?.title || 'Orders Sheet',
    sheetName: firstSheet.title,
    sheetId: firstSheet.sheetId ?? 0,
  };
}

export async function ensureHeaderRow(
  spreadsheetId: string,
  sheetName: string,
  sheetId: number,
  token: string,
): Promise<void> {
  const range = encodeURIComponent(`${quoteSheetName(sheetName)}!A1:AD1`);
  const existing = await sheetsFetch<{ values?: string[][] }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${range}`,
    token,
  );
  const hasHeaders = Boolean(existing.values?.[0]?.some((cell) => String(cell).trim().length > 0));
  if (hasHeaders) return;

  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${range}?valueInputOption=RAW`,
    token,
    {
      method: 'PUT',
      body: JSON.stringify({
        range: `${quoteSheetName(sheetName)}!A1:AD1`,
        majorDimension: 'ROWS',
        values: [Array.from(ORDER_SHEET_HEADERS)],
      }),
    },
  );

  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            repeatCell: {
              range: { sheetId, startRowIndex: 0, endRowIndex: 1 },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.43, green: 0.11, blue: 0.15 },
                  textFormat: {
                    foregroundColor: { red: 1, green: 1, blue: 1 },
                    bold: true,
                  },
                },
              },
              fields: 'userEnteredFormat(backgroundColor,textFormat)',
            },
          },
          {
            updateSheetProperties: {
              properties: { sheetId, gridProperties: { frozenRowCount: 1 } },
              fields: 'gridProperties.frozenRowCount',
            },
          },
        ],
      }),
    },
  );
}

export async function createOrderSpreadsheet(token: string): Promise<GoogleSheetsConfig> {
  const created = await sheetsFetch<{
    spreadsheetId: string;
    spreadsheetUrl?: string;
    sheets?: { properties?: { sheetId?: number; title?: string } }[];
  }>('https://sheets.googleapis.com/v4/spreadsheets', token, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title: 'Trinetra Trends — Orders' },
      sheets: [
        {
          properties: {
            title: 'Orders',
            gridProperties: { frozenRowCount: 1, columnCount: ORDER_SHEET_HEADERS.length },
          },
        },
      ],
    }),
  });

  const sheetTitle = created.sheets?.[0]?.properties?.title || 'Orders';
  const sheetId = created.sheets?.[0]?.properties?.sheetId ?? 0;

  await ensureHeaderRow(created.spreadsheetId, sheetTitle, sheetId, token);

  return {
    spreadsheetId: created.spreadsheetId,
    spreadsheetUrl:
      created.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${created.spreadsheetId}/edit`,
    sheetName: sheetTitle,
    storeBaseUrl: getDefaultStoreBaseUrl(),
    lastSyncedAt: new Date().toISOString(),
  };
}

export async function syncOrdersToSheet(
  config: GoogleSheetsConfig,
  orders: Order[],
  token: string,
): Promise<{ added: number; updated: number; sheetName: string; spreadsheetUrl: string }> {
  const meta = await fetchSpreadsheetMetadata(config.spreadsheetId, token);
  const sheetName = meta.sheetName;
  await ensureHeaderRow(config.spreadsheetId, sheetName, meta.sheetId, token);

  // Read existing Order Numbers in column A to update matching rows in place instead of duplicating.
  const colRange = encodeURIComponent(`${quoteSheetName(sheetName)}!A:A`);
  const colData = await sheetsFetch<{ values?: string[][] }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(config.spreadsheetId)}/values/${colRange}`,
    token,
  );

  const existingRowByOrderNum = new Map<string, number>();
  (colData.values || []).forEach((row, idx) => {
    const val = (row?.[0] || '').toString().trim().toUpperCase();
    if (idx > 0 && val) {
      existingRowByOrderNum.set(val, idx + 1); // 1-indexed sheet row
    }
  });

  const updates: { range: string; values: (string | number)[][] }[] = [];
  const appends: (string | number)[][] = [];

  for (const order of orders) {
    const key = order.orderNumber.trim().toUpperCase();
    const rowValues = orderToSheetRow(order, config.storeBaseUrl);
    const existingRow = existingRowByOrderNum.get(key);
    if (existingRow) {
      updates.push({
        range: `${quoteSheetName(sheetName)}!A${existingRow}:AD${existingRow}`,
        values: [rowValues],
      });
    } else {
      appends.push(rowValues);
    }
  }

  if (updates.length > 0) {
    await sheetsFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(config.spreadsheetId)}/values:batchUpdate`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({
          valueInputOption: 'USER_ENTERED',
          data: updates,
        }),
      },
    );
  }

  if (appends.length > 0) {
    const appendRange = encodeURIComponent(`${quoteSheetName(sheetName)}!A:AD`);
    await sheetsFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(config.spreadsheetId)}/values/${appendRange}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({ values: appends }),
      },
    );
  }

  return {
    added: appends.length,
    updated: updates.length,
    sheetName,
    spreadsheetUrl: meta.spreadsheetUrl,
  };
}

// ---------- Admin-Only Firestore Persistence ----------
const SHEETS_DOC_PATH = 'integrations/googleSheets';

export async function fetchGoogleSheetsConfigAdmin(): Promise<GoogleSheetsConfig | null> {
  try {
    const snap = await getDoc(doc(db, 'integrations', 'googleSheets'));
    if (!snap.exists()) return null;
    return snap.data() as GoogleSheetsConfig;
  } catch (err) {
    console.warn('Could not read Google Sheets config:', err);
    return null;
  }
}

export async function saveGoogleSheetsConfigAdmin(config: Omit<GoogleSheetsConfig, 'updatedAt'>): Promise<void> {
  try {
    await setDoc(doc(db, 'integrations', 'googleSheets'), {
      spreadsheetId: config.spreadsheetId.trim().slice(0, 160),
      spreadsheetUrl: config.spreadsheetUrl.trim().slice(0, 400),
      sheetName: config.sheetName.trim().slice(0, 120),
      ...(config.storeBaseUrl ? { storeBaseUrl: config.storeBaseUrl.trim().slice(0, 300) } : {}),
      ...(config.lastSyncedAt ? { lastSyncedAt: config.lastSyncedAt.trim().slice(0, 64) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, SHEETS_DOC_PATH);
  }
}

export async function removeGoogleSheetsConfigAdmin(): Promise<void> {
  try {
    await deleteDoc(doc(db, 'integrations', 'googleSheets'));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, SHEETS_DOC_PATH);
  }
}
