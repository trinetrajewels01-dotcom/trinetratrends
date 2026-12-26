import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Plus, Trash2 } from 'lucide-react';
import {
  deletePromotion,
  saveCmsSettings,
  upsertPromotion,
  upsertVendor,
} from '../../firebase/storeService';
import type {
  AnalyticsEvent,
  CmsSettings,
  Order,
  Product,
  Promotion,
  PromoType,
  Vendor,
} from '../../types/store';
import { formatDate, formatINR } from '../../utils/format';

// -------- Dashboard & KPIs + Reports --------
export const AdminDashboardTab: React.FC<{
  products: Product[];
  orders: Order[];
  analytics: AnalyticsEvent[];
}> = ({ products, orders, analytics }) => {
  const revenue = useMemo(
    () => orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0),
    [orders],
  );
  const aov = orders.length > 0 ? Math.round(revenue / orders.length) : 0;
  const returnedCount = orders.filter((o) => o.status === 'returned' || o.status === 'return_requested').length;
  const returnRate = orders.length > 0 ? Math.round((returnedCount / orders.length) * 100) : 0;
  const lowStockCount = products.filter((p) => p.stock <= (p.reorderThreshold || 4)).length;

  const uniqueBuyers = new Set(orders.map((o) => o.userId)).size;
  const repeatBuyers = useMemo(() => {
    const counts: Record<string, number> = {};
    orders.forEach((o) => { counts[o.userId] = (counts[o.userId] || 0) + 1; });
    return Object.values(counts).filter((c) => c >= 2).length;
  }, [orders]);
  const repeatRate = uniqueBuyers > 0 ? Math.round((repeatBuyers / uniqueBuyers) * 100) : 0;

  const categoryChart = useMemo(() => {
    const map: Record<string, number> = {};
    products.forEach((p) => {
      map[p.category] = (map[p.category] || 0) + (p.salesCount || 1) * p.price;
    });
    return Object.entries(map).map(([category, value]) => ({ category, value }));
  }, [products]);

  const topSkus = useMemo(
    () => [...products].sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0)).slice(0, 5),
    [products],
  );

  const searchLogs = analytics.filter((e) => e.eventType === 'search' && e.queryText).slice(0, 8);

  return (
    <div className="space-y-8">
      {/* Flat KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 border border-[#E5DFD3] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#E5DFD3]">
        {[
          { label: 'Total Revenue', value: formatINR(revenue) },
          { label: 'Orders', value: String(orders.length) },
          { label: 'Avg Order Value', value: formatINR(aov) },
          { label: 'Return Rate', value: `${returnRate}%` },
          { label: 'Low Stock SKUs', value: String(lowStockCount), alert: lowStockCount > 0 },
        ].map((kpi) => (
          <div key={kpi.label} className="p-5">
            <p className="text-[11px] uppercase tracking-wider text-[#645D54] mb-1.5">{kpi.label}</p>
            <p className={`font-display text-3xl tabular-nums ${kpi.alert ? 'text-[#6E1D27]' : 'text-[#171513]'}`}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Category Revenue Chart */}
      <div className="bg-white border border-[#E5DFD3] p-6">
        <div className="flex items-baseline justify-between mb-5">
          <h3 className="font-display text-2xl text-[#171513]">Category Attribution &amp; Demand</h3>
          <span className="text-xs text-[#645D54] tabular-nums">Repeat-buyer rate: {repeatRate}%</span>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD3" vertical={false} />
              <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#645D54' }} />
              <YAxis tick={{ fontSize: 11, fill: '#645D54' }} />
              <Tooltip formatter={(val) => formatINR(Number(val) || 0)} />
              <Bar dataKey="value" fill="#6E1D27" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E5DFD3] p-6">
          <h3 className="font-display text-2xl text-[#171513] mb-4">Top-Selling SKUs</h3>
          <div className="divide-y divide-[#E5DFD3] text-xs">
            {topSkus.map((p) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                <span className="truncate text-[#171513] font-medium">{p.title}</span>
                <span className="tabular-nums text-[#645D54] shrink-0">{p.salesCount || 0} sold · {formatINR(p.price)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E5DFD3] p-6">
          <h3 className="font-display text-2xl text-[#171513] mb-4">Recent Customer Searches</h3>
          {searchLogs.length === 0 ? (
            <p className="text-xs text-[#645D54]">Customer search queries and activity events appear here once logged.</p>
          ) : (
            <div className="divide-y divide-[#E5DFD3] text-xs">
              {searchLogs.map((evt) => (
                <div key={evt.id} className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-[#171513]">"{evt.queryText}"</span>
                  <span className="text-[#645D54]">{formatDate(evt.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// -------- Promotions & Coupons --------
export const AdminPromotionsTab: React.FC<{
  promotions: Promotion[];
  reloadAll: () => Promise<void>;
  showToast: (msg: string) => void;
}> = ({ promotions, reloadAll, showToast }) => {
  const [form, setForm] = useState({
    code: '',
    type: 'percentage' as PromoType,
    value: 10,
    minOrderValue: 999,
    description: '',
    startsAt: '2026-01-01',
    endsAt: '2027-12-31',
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim()) return;
    await upsertPromotion({ ...form, code: form.code.trim().toUpperCase(), active: true, usageCount: 0 });
    setForm({ ...form, code: '', description: '' });
    await reloadAll();
    showToast('Promotion created.');
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="bg-white border border-[#E5DFD3] p-6 grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs items-end">
        <div>
          <label className="block mb-1 font-medium">Code *</label>
          <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="DIWALI15" className="w-full px-3 py-2 border border-[#E5DFD3] uppercase font-mono" />
        </div>
        <div>
          <label className="block mb-1 font-medium">Type</label>
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as PromoType })} className="w-full px-3 py-2 border border-[#E5DFD3] bg-white">
            <option value="percentage">% Off</option>
            <option value="fixed">Fixed ₹ Off</option>
            <option value="bundle">Bundle Discount</option>
            <option value="free_shipping">Free Shipping</option>
          </select>
        </div>
        <div>
          <label className="block mb-1 font-medium">Value</label>
          <input type="number" min={0} value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} className="w-full px-3 py-2 border border-[#E5DFD3] tabular-nums" />
        </div>
        <div>
          <label className="block mb-1 font-medium">Min Order (₹)</label>
          <input type="number" min={0} value={form.minOrderValue} onChange={(e) => setForm({ ...form, minOrderValue: Number(e.target.value) })} className="w-full px-3 py-2 border border-[#E5DFD3] tabular-nums" />
        </div>
        <div>
          <label className="block mb-1 font-medium">Description</label>
          <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Festive offer" className="w-full px-3 py-2 border border-[#E5DFD3]" />
        </div>
        <button type="submit" className="py-2 bg-[#6E1D27] text-white font-medium inline-flex items-center justify-center gap-1 cursor-pointer">
          <Plus className="w-3.5 h-3.5" />
          <span>Add Code</span>
        </button>
      </form>

      <div className="bg-white border border-[#E5DFD3] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F2EFE9] border-b border-[#E5DFD3] uppercase text-[#645D54]">
            <tr>
              <th className="py-3 px-4">Code</th>
              <th className="py-3 px-4">Rule</th>
              <th className="py-3 px-4">Min Order</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DFD3]">
            {promotions.map((p) => (
              <tr key={p.id}>
                <td className="py-3 px-4 font-mono font-semibold">{p.code}</td>
                <td className="py-3 px-4">{p.type === 'percentage' ? `${p.value}% off` : p.type === 'free_shipping' ? 'Free shipping' : `${formatINR(p.value)} off`}</td>
                <td className="py-3 px-4 tabular-nums">{formatINR(p.minOrderValue)}</td>
                <td className="py-3 px-4">{p.active ? 'Active' : 'Paused'}</td>
                <td className="py-3 px-4 text-right space-x-3">
                  <button
                    type="button"
                    onClick={async () => {
                      await upsertPromotion({ ...p, active: !p.active }, p.id);
                      await reloadAll();
                    }}
                    className="underline cursor-pointer"
                  >
                    {p.active ? 'Pause' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deletePromotion(p.id);
                      await reloadAll();
                      showToast('Promo removed.');
                    }}
                    className="text-[#6E1D27] inline-flex align-middle cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// -------- CMS, SEO, Shipping, Tax & Payments --------
export const AdminCmsSettingsTab: React.FC<{
  cms: CmsSettings;
  refreshCms: () => Promise<void>;
  showToast: (msg: string) => void;
}> = ({ cms, refreshCms, showToast }) => {
  const [draft, setDraft] = useState<CmsSettings>({ ...cms });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveCmsSettings(draft);
      await refreshCms();
      showToast('CMS, SEO, shipping & payment settings published.');
    } catch {
      showToast('Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="bg-white border border-[#E5DFD3] p-6 sm:p-8 space-y-6 text-xs max-w-4xl">
      <h3 className="font-display text-2xl text-[#171513]">CMS, SEO &amp; Store Settings</h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="block font-medium mb-1">Announcement Bar Text</label>
          <input value={draft.announcementBarText} onChange={(e) => setDraft({ ...draft, announcementBarText: e.target.value })} className="w-full px-3 py-2 border border-[#E5DFD3]" />
        </div>
        <div>
          <label className="block font-medium mb-1">SEO Meta Title</label>
          <input value={draft.seoTitle} onChange={(e) => setDraft({ ...draft, seoTitle: e.target.value })} className="w-full px-3 py-2 border border-[#E5DFD3]" />
        </div>
        <div>
          <label className="block font-medium mb-1">Instagram Handle</label>
          <input value={draft.instagramHandle} onChange={(e) => setDraft({ ...draft, instagramHandle: e.target.value })} className="w-full px-3 py-2 border border-[#E5DFD3]" />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-medium mb-1">Instagram Direct DM URL</label>
          <input value={draft.instagramDmUrl} onChange={(e) => setDraft({ ...draft, instagramDmUrl: e.target.value })} className="w-full px-3 py-2 border border-[#E5DFD3]" />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-medium mb-1">SEO Meta Description</label>
          <textarea rows={2} value={draft.seoDescription} onChange={(e) => setDraft({ ...draft, seoDescription: e.target.value })} className="w-full px-3 py-2 border border-[#E5DFD3]" />
        </div>
        <div>
          <label className="block font-medium mb-1">Fallback Delivery Charge (₹)</label>
          <input type="number" value={draft.standardShippingFee} onChange={(e) => setDraft({ ...draft, standardShippingFee: Number(e.target.value) })} className="w-full px-3 py-2 border border-[#E5DFD3] tabular-nums" />
          <p className="text-[11px] text-[#645D54] mt-1">Dynamic rates calculate from Sri Ganganagar (Jaipur ₹49, Ahmedabad ₹89).</p>
        </div>
        <div>
          <label className="block font-medium mb-1">Free Delivery Threshold (₹)</label>
          <input type="number" value={draft.shippingFreeThreshold} onChange={(e) => setDraft({ ...draft, shippingFreeThreshold: Number(e.target.value) })} className="w-full px-3 py-2 border border-[#E5DFD3] tabular-nums" />
          <p className="text-[11px] text-[#645D54] mt-1">Orders at or above this amount ship free.</p>
        </div>
        <div>
          <label className="block font-medium mb-1">UPI Mobile Number</label>
          <input value={draft.upiPhone || ''} onChange={(e) => setDraft({ ...draft, upiPhone: e.target.value })} placeholder="9274744636" className="w-full px-3 py-2 border border-[#E5DFD3] tabular-nums" />
        </div>
        <div>
          <label className="block font-medium mb-1">UPI ID (VPA for QR Code)</label>
          <input value={draft.upiId || ''} onChange={(e) => setDraft({ ...draft, upiId: e.target.value })} placeholder="9274744636@ptyes" className="w-full px-3 py-2 border border-[#E5DFD3]" />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-medium mb-1">UPI Payment Instructions</label>
          <textarea rows={2} value={draft.paymentGatewayNote} onChange={(e) => setDraft({ ...draft, paymentGatewayNote: e.target.value })} className="w-full px-3 py-2 border border-[#E5DFD3]" />
        </div>
        <div>
          <label className="block font-medium mb-1">Contact Email</label>
          <input value={draft.contactEmail} onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })} className="w-full px-3 py-2 border border-[#E5DFD3]" />
        </div>
        <div>
          <label className="block font-medium mb-1">Contact Phone</label>
          <input value={draft.contactPhone} onChange={(e) => setDraft({ ...draft, contactPhone: e.target.value })} className="w-full px-3 py-2 border border-[#E5DFD3]" />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-medium mb-1">Terms &amp; Conditions Copy</label>
          <textarea rows={5} value={draft.tcContent} onChange={(e) => setDraft({ ...draft, tcContent: e.target.value })} className="w-full px-3 py-2 border border-[#E5DFD3]" />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-medium mb-1">Refund Policy Copy</label>
          <textarea rows={5} value={draft.refundPolicyContent} onChange={(e) => setDraft({ ...draft, refundPolicyContent: e.target.value })} className="w-full px-3 py-2 border border-[#E5DFD3]" />
        </div>
      </div>

      <button type="submit" disabled={saving} className="px-6 py-2.5 bg-[#6E1D27] text-white font-medium cursor-pointer">
        {saving ? 'Publishing...' : 'Publish Changes'}
      </button>
    </form>
  );
};

// -------- Seller / Marketplace Vendors --------
export const AdminVendorsTab: React.FC<{
  vendors: Vendor[];
  reloadAll: () => Promise<void>;
  showToast: (msg: string) => void;
}> = ({ vendors, reloadAll, showToast }) => {
  const [form, setForm] = useState({ name: '', email: '', commissionPercent: 15, skuCount: 0, pendingPayout: 0 });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    await upsertVendor({ ...form, payoutStatus: 'pending', active: true });
    setForm({ name: '', email: '', commissionPercent: 15, skuCount: 0, pendingPayout: 0 });
    await reloadAll();
    showToast('Artisan vendor added.');
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-white border border-[#E5DFD3] p-6 grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs items-end">
        <div>
          <label className="block mb-1 font-medium">Artisan / Vendor *</label>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-[#E5DFD3]" />
        </div>
        <div>
          <label className="block mb-1 font-medium">Email *</label>
          <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 border border-[#E5DFD3]" />
        </div>
        <div>
          <label className="block mb-1 font-medium">Commission (%)</label>
          <input type="number" min={0} max={100} value={form.commissionPercent} onChange={(e) => setForm({ ...form, commissionPercent: Number(e.target.value) })} className="w-full px-3 py-2 border border-[#E5DFD3] tabular-nums" />
        </div>
        <div>
          <label className="block mb-1 font-medium">Pending Payout (₹)</label>
          <input type="number" min={0} value={form.pendingPayout} onChange={(e) => setForm({ ...form, pendingPayout: Number(e.target.value) })} className="w-full px-3 py-2 border border-[#E5DFD3] tabular-nums" />
        </div>
        <button type="submit" className="py-2 bg-[#6E1D27] text-white font-medium cursor-pointer">Onboard Vendor</button>
      </form>

      <div className="bg-white border border-[#E5DFD3] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F2EFE9] border-b border-[#E5DFD3] uppercase text-[#645D54]">
            <tr>
              <th className="py-3 px-4">Vendor</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4 text-right">Commission</th>
              <th className="py-3 px-4 text-right">Pending Payout</th>
              <th className="py-3 px-4">Payout Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DFD3]">
            {vendors.map((v) => (
              <tr key={v.id}>
                <td className="py-3 px-4 font-medium">{v.name}</td>
                <td className="py-3 px-4 text-[#645D54]">{v.email}</td>
                <td className="py-3 px-4 text-right tabular-nums">{v.commissionPercent}%</td>
                <td className="py-3 px-4 text-right tabular-nums">{formatINR(v.pendingPayout || 0)}</td>
                <td className="py-3 px-4">
                  <select
                    value={v.payoutStatus}
                    onChange={async (e) => {
                      await upsertVendor({ ...v, payoutStatus: e.target.value as Vendor['payoutStatus'] }, v.id);
                      await reloadAll();
                    }}
                    className="px-2 py-1 border border-[#E5DFD3] bg-white"
                  >
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="paid">Paid</option>
                  </select>
                </td>
              </tr>
            ))}
            {vendors.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-[#645D54]">No multi-vendor sellers onboarded yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
