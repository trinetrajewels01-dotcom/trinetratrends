import React, { useState } from 'react';
import { Printer, Trash2 } from 'lucide-react';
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
  Order,
  OrderStatus,
  Product,
  PurchaseOrder,
  Review,
  UserProfile,
} from '../../types/store';
import { formatDate, formatINR } from '../../utils/format';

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

// -------- Orders & Fulfillment --------
export const AdminOrdersTab: React.FC<{
  orders: Order[];
  reloadAll: () => Promise<void>;
  showToast: (msg: string) => void;
}> = ({ orders, reloadAll, showToast }) => {
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [search, setSearch] = useState('');

  const filtered = orders.filter((o) => {
    if (filterStatus !== 'all' && o.status !== filterStatus) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [o.orderNumber, o.customerName, o.customerEmail].join(' ').toLowerCase().includes(q);
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order #, name, email..."
          className="px-3 py-2 text-xs border border-[#E5DFD3] bg-white w-64"
        />
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 text-xs border border-[#E5DFD3] bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="packed">Packed</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="return_requested">Return Requested</option>
          <option value="returned">Returned</option>
          <option value="cancelled">Cancelled</option>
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
              <th className="py-3 px-4">Payment</th>
              <th className="py-3 px-4">Tracking</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DFD3]">
            {filtered.map((o) => (
              <tr key={o.id}>
                <td className="py-3 px-4">
                  <p className="font-mono font-semibold text-[#171513]">{o.orderNumber}</p>
                  <p className="text-[11px] text-[#645D54]">{formatDate(o.createdAt)}</p>
                </td>
                <td className="py-3 px-4">
                  <p className="font-medium text-[#171513]">{o.customerName}</p>
                  <p className="text-[11px] text-[#645D54]">{o.customerEmail}</p>
                  {o.returnReason && <p className="text-[11px] text-[#6E1D27] mt-1">Return: {o.returnReason}</p>}
                </td>
                <td className="py-3 px-4 text-right tabular-nums font-medium">{formatINR(o.total)}</td>
                <td className="py-3 px-4 capitalize text-[#645D54]">
                  {o.paymentMethod} · {o.paymentStatus.replace('_', ' ')}
                </td>
                <td className="py-3 px-4">
                  <input
                    defaultValue={o.trackingNumber || ''}
                    placeholder="AWB #"
                    onBlur={async (e) => {
                      if (e.target.value !== (o.trackingNumber || '')) {
                        await updateOrderAdmin(o.id, { trackingNumber: e.target.value, courierName: o.courierName || 'Delhivery' });
                        showToast('Tracking updated.');
                      }
                    }}
                    className="w-28 px-2 py-1 border border-[#E5DFD3] font-mono text-[11px]"
                  />
                </td>
                <td className="py-3 px-4">
                  <select
                    value={o.status}
                    onChange={async (e) => {
                      const next = e.target.value as OrderStatus;
                      await updateOrderAdmin(o.id, {
                        status: next,
                        paymentStatus: next === 'returned' ? 'refunded' : o.paymentStatus,
                      });
                      await reloadAll();
                      showToast(`Order ${o.orderNumber} updated to ${next}.`);
                    }}
                    className="px-2 py-1 border border-[#E5DFD3] bg-white"
                  >
                    <option value="pending">Pending</option>
                    <option value="packed">Packed</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="return_requested">Return Requested</option>
                    <option value="returned">Returned / Refunded</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </td>
              </tr>
            ))}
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
