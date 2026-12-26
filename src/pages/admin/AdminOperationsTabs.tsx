import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, FileSpreadsheet, Printer, Trash2 } from 'lucide-react';
import {
  GoogleSheetsOrderSyncPanel,
  type PendingSheetAction,
} from '../../components/GoogleSheetsOrderSyncPanel';
import {
  createPurchaseOrder,
  deleteReview,
  replyEnquiryAdmin,
  replyToReview,
  updateOrderAdmin,
  updatePurchaseOrderStatus,
  upsertProduct,
} from '../../firebase/storeService';
import type {
  Enquiry,
  GoogleSheetsConfig,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  PurchaseOrder,
  Review,
  UserProfile,
} from '../../types/store';
import { formatDate, formatINR } from '../../utils/format';
import {
  ORDER_STATUS_OPTIONS,
  PAYMENT_STATUS_OPTIONS,
  getOrderStatusLabel,
  getPaymentStatusLabel,
  getPaymentStatusTone,
} from '../../utils/orderStatus';

// -------- Inventory & Purchase Orders --------
export const AdminInventoryTab: React.FC<{
  products: Product[];
  purchaseOrders: PurchaseOrder[];
  reloadAll: () => Promise<void>;
  showToast: (msg: string) => void;
}> = ({ products, purchaseOrders, reloadAll, showToast }) => {
  const lowStock = products.filter((p) => p.stock <= (p.reorderThreshold || 4));

  const triggerPo = async (p: Product) => {
    await createPurchaseOrder({
      sku: p.sku,
      productId: p.id,
      productTitle: p.title,
      quantity: Math.max(10, (p.reorderThreshold || 5) * 3),
      supplierName: p.vendor || 'Falguni Sharma Atelier',
      status: 'ordered',
      notes: 'Triggered from low-stock alert',
    });
    await reloadAll();
    showToast(`Purchase order created for ${p.sku}.`);
  };

  return (
    <div className="space-y-8">
      <div>
        <h3 className="font-display text-2xl text-[#171513] mb-3">
          Low &amp; Out-of-Stock Alerts ({lowStock.length})
        </h3>
        <div className="overflow-x-auto bg-white border border-[#E5DFD3]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F2EFE9] border-b border-[#E5DFD3] text-[#645D54] uppercase">
              <tr>
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Item</th>
                <th className="py-3 px-4 text-right">Stock</th>
                <th className="py-3 px-4 text-right">Threshold</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DFD3]">
              {lowStock.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-4 font-mono">{p.sku}</td>
                  <td className="py-3 px-4 font-medium">{p.title}</td>
                  <td className="py-3 px-4 text-right tabular-nums text-[#6E1D27] font-semibold">{p.stock}</td>
                  <td className="py-3 px-4 text-right tabular-nums">{p.reorderThreshold}</td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await upsertProduct({ ...p, stock: p.stock + 10 }, p.id);
                        await reloadAll();
                        showToast(`Added +10 stock to ${p.sku}.`);
                      }}
                      className="text-xs underline text-[#171513] cursor-pointer"
                    >
                      +10 Stock
                    </button>
                    <button
                      type="button"
                      onClick={() => void triggerPo(p)}
                      className="px-3 py-1 bg-[#6E1D27] text-white text-[11px] cursor-pointer"
                    >
                      Trigger PO
                    </button>
                  </td>
                </tr>
              ))}
              {lowStock.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#645D54]">All SKUs are above reorder thresholds.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="font-display text-2xl text-[#171513] mb-3">Purchase Orders</h3>
        <div className="overflow-x-auto bg-white border border-[#E5DFD3]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F2EFE9] border-b border-[#E5DFD3] text-[#645D54] uppercase">
              <tr>
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-4 text-right">Qty</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DFD3]">
              {purchaseOrders.map((po) => (
                <tr key={po.id}>
                  <td className="py-3 px-4 font-mono">{po.sku}</td>
                  <td className="py-3 px-4">{po.productTitle}</td>
                  <td className="py-3 px-4 text-[#645D54]">{po.supplierName}</td>
                  <td className="py-3 px-4 text-right tabular-nums">{po.quantity}</td>
                  <td className="py-3 px-4">
                    <select
                      value={po.status}
                      onChange={async (e) => {
                        await updatePurchaseOrderStatus(po.id, e.target.value as PurchaseOrder['status']);
                        await reloadAll();
                        showToast('Purchase order updated.');
                      }}
                      className="px-2 py-1 border border-[#E5DFD3] bg-white"
                    >
                      <option value="draft">Draft</option>
                      <option value="ordered">Ordered</option>
                      <option value="received">Received</option>
                    </select>
                  </td>
                </tr>
              ))}
              {purchaseOrders.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#645D54]">No purchase orders created yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

function normalizeOrderStatusForSelect(status: OrderStatus): OrderStatus {
  switch (status) {
    case 'pending':
      return 'order_received';
    case 'packed':
      return 'ready_for_dispatch';
    case 'shipped':
      return 'shipping';
    case 'delivered':
      return 'order_completed';
    case 'returned':
      return 'order_refunded';
    default:
      return status;
  }
}

function normalizePaymentStatusForSelect(status: PaymentStatus): PaymentStatus {
  switch (status) {
    case 'pending_gateway':
    case 'cod_pending':
      return 'under_review';
    case 'paid':
      return 'payment_confirmed';
    default:
      return status;
  }
}

function syncPaymentStatusFromOrderStatus(next: OrderStatus, current: PaymentStatus): PaymentStatus {
  switch (next) {
    case 'payment_under_review':
      return 'under_review';
    case 'payment_confirmed':
      return 'payment_confirmed';
    case 'payment_not_received':
      return 'payment_not_received';
    case 'partial_payment_refunded':
      return 'partial_payment_refunded';
    case 'order_refunded':
    case 'returned':
      return 'refunded';
    default:
      return current;
  }
}

// -------- Orders & Fulfillment --------
export const AdminOrdersTab: React.FC<{
  orders: Order[];
  reloadAll: () => Promise<void>;
  showToast: (msg: string) => void;
}> = ({ orders, reloadAll, showToast }) => {
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [savingDetailId, setSavingDetailId] = useState<string | null>(null);
  const [detailDraft, setDetailDraft] = useState({
    refundedAmount: '',
    refundTransactionDetails: '',
    paymentStatusNote: '',
    courierName: '',
  });
  const [sheetConfig, setSheetConfig] = useState<GoogleSheetsConfig | null>(null);
  const [sheetHasToken, setSheetHasToken] = useState(false);
  const [pendingSheetAction, setPendingSheetAction] = useState<PendingSheetAction | null>(null);

  const handleSheetConfigChange = React.useCallback((cfg: GoogleSheetsConfig | null, hasTok: boolean) => {
    setSheetConfig(cfg);
    setSheetHasToken(hasTok);
  }, []);

  const promptOrderSync = (updatedOrder: Order, reason: string) => {
    if (!sheetConfig) return;
    if (!sheetHasToken) {
      showToast('Saved. Sign in with Google in the Sheets panel above to sync this order.');
      return;
    }
    setPendingSheetAction({
      kind: 'sync_single',
      title: `Update ${updatedOrder.orderNumber} in Google Sheet?`,
      description: `${reason}. Confirm to add or update this order's row (with full details and product links) in "${sheetConfig.sheetName}".`,
      confirmLabel: 'Update Google Sheet',
      ordersToSync: [updatedOrder],
    });
  };

  const openEditor = (o: Order) => {
    setExpandedOrderId(o.id);
    setDetailDraft({
      refundedAmount: typeof o.refundedAmount === 'number' && o.refundedAmount > 0 ? String(o.refundedAmount) : '',
      refundTransactionDetails: o.refundTransactionDetails || '',
      paymentStatusNote: o.paymentStatusNote || '',
      courierName: o.courierName || '',
    });
  };

  const toggleEditor = (o: Order) => {
    if (expandedOrderId === o.id) {
      setExpandedOrderId(null);
    } else {
      openEditor(o);
    }
  };

  const handleSaveDetails = async (o: Order) => {
    const rawAmt = detailDraft.refundedAmount.trim();
    const parsedAmt = rawAmt === '' ? undefined : Number(rawAmt);
    if (parsedAmt !== undefined && (Number.isNaN(parsedAmt) || parsedAmt < 0)) {
      showToast('Please enter a valid refunded amount.');
      return;
    }
    setSavingDetailId(o.id);
    try {
      const updates: Partial<Order> = {
        refundTransactionDetails: detailDraft.refundTransactionDetails.trim().slice(0, 500),
        paymentStatusNote: detailDraft.paymentStatusNote.trim().slice(0, 500),
        courierName: detailDraft.courierName.trim().slice(0, 80),
      };
      if (parsedAmt !== undefined) {
        updates.refundedAmount = parsedAmt;
      }
      await updateOrderAdmin(o.id, updates);
      await reloadAll();
      showToast(`Saved refund & payment details for ${o.orderNumber}.`);
      promptOrderSync({ ...o, ...updates }, 'Refund & order details were saved');
    } catch {
      showToast('Could not save order details. Please try again.');
    } finally {
      setSavingDetailId(null);
    }
  };

  const handleQuickConfirmPayment = async (o: Order) => {
    const shouldAdvanceStatus =
      o.status === 'pending' ||
      o.status === 'order_received' ||
      o.status === 'payment_under_review' ||
      o.status === 'payment_not_received';
    const nextStatus = shouldAdvanceStatus ? 'payment_confirmed' : o.status;
    await updateOrderAdmin(o.id, {
      paymentStatus: 'payment_confirmed',
      status: nextStatus,
    });
    await reloadAll();
    showToast(`Payment confirmed for ${o.orderNumber}.`);
    promptOrderSync(
      { ...o, paymentStatus: 'payment_confirmed', status: nextStatus },
      'Payment has been confirmed',
    );
  };

  const filtered = orders.filter((o) => {
    if (filterStatus !== 'all' && normalizeOrderStatusForSelect(o.status) !== filterStatus && o.status !== filterStatus) {
      return false;
    }
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [o.orderNumber, o.customerName, o.customerEmail, o.paymentTransactionId || '', o.paymentApp || '']
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-4">
      <GoogleSheetsOrderSyncPanel
        orders={orders}
        showToast={showToast}
        externalPendingAction={pendingSheetAction}
        onClearExternalAction={() => setPendingSheetAction(null)}
        onConfigChange={handleSheetConfigChange}
      />

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order #, name, email, UTR..."
          className="px-3 py-2 text-xs border border-[#E5DFD3] bg-white w-64"
        />
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 text-xs border border-[#E5DFD3] bg-white"
        >
          <option value="all">All Statuses</option>
          {ORDER_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
          <option value="return_requested">Return Requested</option>
        </select>
        <button
          type="button"
          onClick={() => window.print()}
          className="ml-auto px-3 py-2 text-xs border border-[#E5DFD3] bg-white inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print Invoices</span>
        </button>
      </div>

      <div className="overflow-x-auto bg-white border border-[#E5DFD3]">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F2EFE9] border-b border-[#E5DFD3] text-[#645D54] uppercase">
            <tr>
              <th className="py-3 px-4">Order</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4 text-right">Total</th>
              <th className="py-3 px-4">Payment Verification</th>
              <th className="py-3 px-4">Tracking</th>
              <th className="py-3 px-4">Order Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DFD3]">
            {filtered.map((o) => {
              const normPayment = normalizePaymentStatusForSelect(o.paymentStatus);
              const normStatus = normalizeOrderStatusForSelect(o.status);
              const needsPaymentConfirmation =
                normPayment === 'under_review' || normPayment === 'payment_not_received';
              const isExpanded = expandedOrderId === o.id;

              return (
                <React.Fragment key={o.id}>
                  <tr className="align-top">
                    <td className="py-3 px-4">
                      <p className="font-mono font-semibold text-[#171513]">{o.orderNumber}</p>
                      <p className="text-[11px] text-[#645D54]">{formatDate(o.createdAt)}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#171513]">{o.customerName}</p>
                      <p className="text-[11px] text-[#645D54]">{o.customerEmail}</p>
                      {o.customerPhone && <p className="text-[11px] text-[#645D54] tabular-nums">{o.customerPhone}</p>}
                      {o.specialRequests && (
                        <p className="text-[11px] text-[#645D54] mt-1">Note: {o.specialRequests}</p>
                      )}
                      {o.returnReason && <p className="text-[11px] text-[#6E1D27] mt-1">Return: {o.returnReason}</p>}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      <p className="font-medium text-[#171513]">{formatINR(o.total)}</p>
                      {typeof o.refundedAmount === 'number' && o.refundedAmount > 0 && (
                        <p className="text-[11px] text-[#8C5B12] mt-0.5">Refunded: {formatINR(o.refundedAmount)}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 space-y-2 min-w-[220px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`px-2 py-0.5 text-[10px] font-medium border ${getPaymentStatusTone(o.paymentStatus)}`}>
                          {getPaymentStatusLabel(o.paymentStatus)}
                        </span>
                        <span className="text-[10px] uppercase text-[#645D54]">{o.paymentMethod}</span>
                      </div>
                      <div className="text-[11px] text-[#645D54] space-y-0.5">
                        {o.paymentApp && (
                          <p>
                            App: <span className="text-[#171513] font-medium">{o.paymentApp}</span>
                          </p>
                        )}
                        {o.paymentTransactionId && (
                          <p className="break-all">
                            UTR: <span className="font-mono text-[#171513]">{o.paymentTransactionId}</span>
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Payment confirmation status for ${o.orderNumber}`}
                          value={normPayment}
                          onChange={async (e) => {
                            const nextPay = e.target.value as PaymentStatus;
                            await updateOrderAdmin(o.id, { paymentStatus: nextPay });
                            await reloadAll();
                            showToast(`Payment status updated to ${getPaymentStatusLabel(nextPay)}.`);
                            if (nextPay === 'partial_payment_refunded' || nextPay === 'refunded') {
                              openEditor(o);
                            } else {
                              promptOrderSync(
                                { ...o, paymentStatus: nextPay },
                                `Payment status updated to ${getPaymentStatusLabel(nextPay)}`,
                              );
                            }
                          }}
                          className="px-2 py-1 border border-[#E5DFD3] bg-white text-[11px]"
                        >
                          {PAYMENT_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        {needsPaymentConfirmation && (
                          <button
                            type="button"
                            onClick={() => void handleQuickConfirmPayment(o)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1D5B47] text-white text-[11px] font-medium hover:bg-[#164636] cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Confirm Payment</span>
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <input
                        defaultValue={o.trackingNumber || ''}
                        placeholder="AWB #"
                        onBlur={async (e) => {
                          if (e.target.value !== (o.trackingNumber || '')) {
                            const trackingNumber = e.target.value.trim().slice(0, 80);
                            const courierName = o.courierName || 'Delhivery';
                            await updateOrderAdmin(o.id, {
                              trackingNumber,
                              courierName,
                            });
                            showToast('Tracking updated.');
                            promptOrderSync({ ...o, trackingNumber, courierName }, 'Tracking number updated');
                          }
                        }}
                        className="w-28 px-2 py-1 border border-[#E5DFD3] font-mono text-[11px]"
                      />
                    </td>
                    <td className="py-3 px-4 space-y-2 min-w-[230px]">
                      <select
                        aria-label={`Order status for ${o.orderNumber}`}
                        value={normStatus}
                        onChange={async (e) => {
                          const next = e.target.value as OrderStatus;
                          const nextPay = syncPaymentStatusFromOrderStatus(next, o.paymentStatus);
                          await updateOrderAdmin(o.id, {
                            status: next,
                            paymentStatus: nextPay,
                          });
                          await reloadAll();
                          showToast(`Order ${o.orderNumber} updated to ${getOrderStatusLabel(next)}.`);
                          if (next === 'partial_payment_refunded' || next === 'order_refunded') {
                            openEditor(o);
                          } else {
                            promptOrderSync(
                              { ...o, status: next, paymentStatus: nextPay },
                              `Order status updated to ${getOrderStatusLabel(next)}`,
                            );
                          }
                        }}
                        className="w-full px-2 py-1 border border-[#E5DFD3] bg-white text-[11px]"
                      >
                        {ORDER_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                        {o.status === 'return_requested' && (
                          <option value="return_requested">Return Requested</option>
                        )}
                      </select>
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => toggleEditor(o)}
                          className="inline-flex items-center gap-1 text-[11px] text-[#6E1D27] hover:underline cursor-pointer"
                        >
                          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          <span>{isExpanded ? 'Hide Refund / Details' : 'Details / Refund'}</span>
                        </button>
                        {sheetConfig && sheetHasToken && (
                          <button
                            type="button"
                            onClick={() => promptOrderSync(o, 'Manual row sync requested')}
                            className="inline-flex items-center gap-1 text-[11px] text-[#1D5B47] hover:underline cursor-pointer"
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                            <span>Sync to Sheet</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-[#FAF9F6]">
                      <td colSpan={6} className="px-4 py-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                          <div>
                            <label className="block text-[10px] uppercase tracking-wider text-[#645D54] mb-1">
                              Refunded Amount (₹)
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={detailDraft.refundedAmount}
                              onChange={(e) => setDetailDraft((p) => ({ ...p, refundedAmount: e.target.value }))}
                              placeholder="0"
                              className="w-full px-2.5 py-1.5 border border-[#E5DFD3] bg-white tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] uppercase tracking-wider text-[#645D54] mb-1">
                              Refund Transaction Details (UTR / Ref)
                            </label>
                            <input
                              type="text"
                              value={detailDraft.refundTransactionDetails}
                              onChange={(e) =>
                                setDetailDraft((p) => ({ ...p, refundTransactionDetails: e.target.value }))
                              }
                              placeholder="e.g. Refunded via GPay UTR 4359..."
                              className="w-full px-2.5 py-1.5 border border-[#E5DFD3] bg-white font-mono text-[11px]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] uppercase tracking-wider text-[#645D54] mb-1">
                              Courier Name
                            </label>
                            <input
                              type="text"
                              value={detailDraft.courierName}
                              onChange={(e) => setDetailDraft((p) => ({ ...p, courierName: e.target.value }))}
                              placeholder="e.g. Delhivery / DTDC"
                              className="w-full px-2.5 py-1.5 border border-[#E5DFD3] bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] uppercase tracking-wider text-[#645D54] mb-1">
                              Customer Update Note (My Orders)
                            </label>
                            <input
                              type="text"
                              value={detailDraft.paymentStatusNote}
                              onChange={(e) => setDetailDraft((p) => ({ ...p, paymentStatusNote: e.target.value }))}
                              placeholder="Shown to customer in My Orders"
                              className="w-full px-2.5 py-1.5 border border-[#E5DFD3] bg-white"
                            />
                          </div>
                        </div>
                        <div className="mt-3 flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setExpandedOrderId(null)}
                            className="px-3 py-1.5 border border-[#E5DFD3] bg-white text-[#645D54] text-[11px] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={savingDetailId === o.id}
                            onClick={() => void handleSaveDetails(o)}
                            className="px-4 py-1.5 bg-[#6E1D27] text-white text-[11px] font-medium hover:bg-[#58161E] disabled:opacity-60 cursor-pointer"
                          >
                            {savingDetailId === o.id ? 'Saving...' : 'Save Details'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="py-10 text-center text-[#645D54]">No orders match this filter.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// -------- Customer Reviews Moderation --------
export const AdminReviewsTab: React.FC<{
  reviews: Review[];
  products: Product[];
  reloadAll: () => Promise<void>;
  showToast: (msg: string) => void;
}> = ({ reviews, products, reloadAll, showToast }) => {
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  return (
    <div className="space-y-4">
      {reviews.length === 0 ? (
        <div className="bg-white border border-[#E5DFD3] p-10 text-center text-sm text-[#645D54]">
          No customer comments yet.
        </div>
      ) : (
        reviews.map((rev) => {
          const prod = products.find((p) => p.id === rev.productId);
          return (
            <div key={rev.id} className="bg-white border border-[#E5DFD3] p-5 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold text-[#171513]">
                    {rev.userName} · <span className="text-[#9E7C43]">{rev.rating}/5 stars</span>
                  </p>
                  <p className="text-[#645D54]">{prod?.title || rev.productId} · {formatDate(rev.createdAt)}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteReview(rev.id);
                    await reloadAll();
                    showToast('Comment removed.');
                  }}
                  className="text-[#6E1D27] inline-flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
              <p className="text-sm text-[#171513]">{rev.comment}</p>
              {rev.adminReply && (
                <div className="p-3 bg-[#F2EFE9] border border-[#E5DFD3]">
                  <span className="font-semibold text-[#6E1D27]">Your Reply: </span>
                  <span>{rev.adminReply}</span>
                </div>
              )}
              <div className="flex gap-2">
                <input
                  value={drafts[rev.id] ?? ''}
                  onChange={(e) => setDrafts((p) => ({ ...p, [rev.id]: e.target.value }))}
                  placeholder={rev.adminReply ? 'Update reply...' : 'Write a reply to this customer...'}
                  className="flex-1 px-3 py-1.5 border border-[#E5DFD3] bg-[#FAF9F6]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const txt = (drafts[rev.id] || '').trim();
                    if (!txt) return;
                    await replyToReview(rev.id, txt);
                    setDrafts((p) => ({ ...p, [rev.id]: '' }));
                    await reloadAll();
                    showToast('Reply published.');
                  }}
                  className="px-4 py-1.5 bg-[#6E1D27] text-white cursor-pointer"
                >
                  Reply
                </button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};

// -------- Customer CRM & Enquiries --------
export const AdminCrmTab: React.FC<{
  users: UserProfile[];
  orders: Order[];
  enquiries: Enquiry[];
  reloadAll: () => Promise<void>;
  showToast: (msg: string) => void;
}> = ({ users, orders, enquiries, reloadAll, showToast }) => {
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  return (
    <div className="space-y-8">
      <div>
        <h3 className="font-display text-2xl text-[#171513] mb-3">Customer Profiles ({users.length})</h3>
        <div className="overflow-x-auto bg-white border border-[#E5DFD3]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F2EFE9] border-b border-[#E5DFD3] text-[#645D54] uppercase">
              <tr>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Phone / Postal</th>
                <th className="py-3 px-4">Preferences</th>
                <th className="py-3 px-4 text-right">Orders</th>
                <th className="py-3 px-4">Segment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DFD3]">
              {users.map((u) => {
                const count = orders.filter((o) => o.userId === u.uid).length;
                return (
                  <tr key={u.uid}>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#171513]">{u.fullName || '—'}</p>
                      <p className="text-[11px] text-[#645D54]">{u.email}</p>
                    </td>
                    <td className="py-3 px-4 text-[#645D54] tabular-nums">
                      {u.phone || '—'} · {u.postalCode || '—'}
                    </td>
                    <td className="py-3 px-4 text-[#645D54]">
                      {u.language || 'English'} · {(u.favoriteCategories || []).slice(0, 2).join(', ') || 'All'}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">{count}</td>
                    <td className="py-3 px-4">
                      {count >= 2 ? 'Repeat Buyer' : count === 1 ? 'Customer' : 'Lead'}
                    </td>
                  </tr>
                );
              })}
              {users.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#645D54]">No registered customer profiles yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="font-display text-2xl text-[#171513] mb-3">Support &amp; Custom Thali Enquiries ({enquiries.length})</h3>
        <div className="space-y-3">
          {enquiries.map((enq) => (
            <div key={enq.id} className="bg-white border border-[#E5DFD3] p-5 space-y-2 text-xs">
              <div className="flex justify-between">
                <p className="font-semibold text-[#171513]">{enq.subject} · <span className="capitalize font-normal text-[#645D54]">{enq.type.replace('_', ' ')}</span></p>
                <span className="capitalize text-[#6E1D27]">{enq.status}</span>
              </div>
              <p className="text-[#645D54]">{enq.name} ({enq.email}) {enq.phone ? `· ${enq.phone}` : ''}</p>
              <p className="text-sm text-[#171513]">{enq.message}</p>
              {enq.adminReply && (
                <p className="p-2.5 bg-[#F2EFE9] border border-[#E5DFD3]">Reply: {enq.adminReply}</p>
              )}
              <div className="flex gap-2 pt-1">
                <input
                  value={replyDrafts[enq.id] || ''}
                  onChange={(e) => setReplyDrafts((p) => ({ ...p, [enq.id]: e.target.value }))}
                  placeholder="Record reply note..."
                  className="flex-1 px-3 py-1.5 border border-[#E5DFD3]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const txt = (replyDrafts[enq.id] || '').trim();
                    if (!txt) return;
                    await replyEnquiryAdmin(enq.id, txt, 'replied');
                    setReplyDrafts((p) => ({ ...p, [enq.id]: '' }));
                    await reloadAll();
                    showToast('Enquiry marked replied.');
                  }}
                  className="px-4 py-1.5 bg-[#171513] text-white cursor-pointer"
                >
                  Mark Replied
                </button>
              </div>
            </div>
          ))}
          {enquiries.length === 0 && (
            <div className="bg-white border border-[#E5DFD3] p-8 text-center text-xs text-[#645D54]">
              No customer enquiries yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
