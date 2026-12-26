import React, { useEffect, useState } from 'react';
import { LogOut, Package, Heart, User as UserIcon, Sliders } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CATEGORIES } from '../data/seedCatalog';
import {
  cancelPendingOrder,
  fetchUserOrders,
  requestOrderReturn,
  updateUserProfile,
} from '../firebase/storeService';
import type { Order } from '../types/store';
import { formatDate, formatINR } from '../utils/format';
import {
  extractIndianPhoneDigits,
  formatIndianPhone,
  isValidIndianPhoneDigits,
  isValidIndianPincode,
  sanitizeIndianPincode,
} from '../utils/indiaLocation';
import {
  getOrderStatusLabel,
  getPaymentStatusLabel,
  getPaymentStatusTone,
  isOrderCancellable,
  isOrderReturnEligible,
} from '../utils/orderStatus';
import { ProductCard } from '../components/ProductCard';

export const AccountPage: React.FC<{ initialTab?: 'profile' | 'orders' | 'wishlist' | 'preferences' }> = ({
  initialTab,
}) => {
  const {
    user,
    profile,
    isAdmin,
    refreshProfile,
    logout,
    setAuthModalOpen,
    products,
    wishlistIds,
    navigate,
    cms,
    showToast,
  } = useStore();

  const [tab, setTab] = useState<'profile' | 'orders' | 'wishlist' | 'preferences'>(initialTab || 'orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [returnTargetId, setReturnTargetId] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState('');

  // Editable profile fields
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    postalCode: '',
    gender: '',
    website: '',
    photoURL: '',
    timeZone: 'Asia/Kolkata',
    language: 'English (India)',
    notifyContactName: '',
    notifyContactPhone: '',
    favoriteCategories: [] as string[],
    marketingConsent: false,
    newsletter: true,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({
        fullName: profile.fullName || '',
        phone: extractIndianPhoneDigits(profile.phone || ''),
        postalCode: sanitizeIndianPincode(profile.postalCode || ''),
        gender: profile.gender || '',
        website: profile.website || '',
        photoURL: profile.photoURL || '',
        timeZone: profile.timeZone || 'Asia/Kolkata',
        language: profile.language || 'English (India)',
        notifyContactName: profile.notifyContactName || '',
        notifyContactPhone: extractIndianPhoneDigits(profile.notifyContactPhone || ''),
        favoriteCategories: profile.favoriteCategories || [],
        marketingConsent: Boolean(profile.marketingConsent),
        newsletter: Boolean(profile.newsletter),
      });
    }
  }, [profile]);

  useEffect(() => {
    if (user) {
      void fetchUserOrders(user.uid).then(setOrders);
    }
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-6 py-24 text-center">
        <h1 className="font-display text-4xl text-[#171513] mb-3">Customer Account</h1>
        <p className="text-sm text-[#645D54] mb-8">
          Sign in to access your profile, preferences, saved wishlists, order history, and one-click return requests.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="px-8 py-3 bg-[#6E1D27] text-white text-sm font-medium hover:bg-[#58161E] cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.phone && !isValidIndianPhoneDigits(form.phone)) {
      showToast('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (form.notifyContactPhone && !isValidIndianPhoneDigits(form.notifyContactPhone)) {
      showToast('Please enter a valid 10-digit notification contact number.');
      return;
    }
    if (form.postalCode && !isValidIndianPincode(form.postalCode)) {
      showToast('Please enter a valid 6-digit Indian pincode.');
      return;
    }
    setSaving(true);
    try {
      await updateUserProfile(user.uid, {
        ...form,
        phone: form.phone ? formatIndianPhone(form.phone) : '',
        notifyContactPhone: form.notifyContactPhone ? formatIndianPhone(form.notifyContactPhone) : '',
        postalCode: sanitizeIndianPincode(form.postalCode),
      });
      await refreshProfile();
      showToast('Account details updated.');
    } catch {
      showToast('Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFavCategory = (cat: string) => {
    setForm((prev) => ({
      ...prev,
      favoriteCategories: prev.favoriteCategories.includes(cat)
        ? prev.favoriteCategories.filter((c) => c !== cat)
        : [...prev.favoriteCategories, cat],
    }));
  };

  const handleCancelOrder = async (orderId: string) => {
    await cancelPendingOrder(orderId);
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o)));
    showToast('Order cancelled.');
  };

  const handleSubmitReturn = async (orderId: string) => {
    if (!returnReason.trim()) return;
    await requestOrderReturn(orderId, returnReason);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status: 'return_requested', returnReason: returnReason.trim() } : o,
      ),
    );
    setReturnTargetId(null);
    setReturnReason('');
    showToast('Return request submitted.');
  };

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-6 border-b border-[#E5DFD3] mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#9E7C43] mb-1">Account Portal</p>
          <h1 className="font-display text-4xl text-[#171513]">{profile?.fullName || user.displayName || 'Welcome'}</h1>
          <p className="text-xs text-[#645D54] mt-1">
            {user.email}
            {isAdmin && <span className="ml-2 text-[#6E1D27] font-medium">· Administrator</span>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate({ name: 'admin' })}
              className="px-4 py-2 text-xs font-medium bg-[#6E1D27] text-white hover:bg-[#58161E] cursor-pointer"
            >
              Open Admin Console
            </button>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs border border-[#E5DFD3] text-[#171513] hover:border-[#6E1D27] hover:text-[#6E1D27] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        {[
          { id: 'orders', label: 'Orders & Returns', icon: <Package className="w-4 h-4" /> },
          { id: 'profile', label: 'Profile Details', icon: <UserIcon className="w-4 h-4" /> },
          { id: 'preferences', label: 'Preferences & Privacy', icon: <Sliders className="w-4 h-4" /> },
          { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})`, icon: <Heart className="w-4 h-4" /> },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 text-xs font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${
              tab === t.id ? 'bg-[#171513] text-white' : 'bg-[#F2EFE9] text-[#645D54] hover:text-[#171513]'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="border border-[#E5DFD3] bg-white p-12 text-center">
              <p className="font-display text-2xl text-[#171513] mb-2">No orders yet</p>
              <p className="text-sm text-[#645D54] mb-6">Your jewellery and wedding thali orders will appear here.</p>
              <button
                type="button"
                onClick={() => navigate({ name: 'products' })}
                className="px-6 py-2.5 bg-[#6E1D27] text-white text-sm font-medium cursor-pointer"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            orders.map((order) => {
              const hasRefundDetails =
                (typeof order.refundedAmount === 'number' && order.refundedAmount > 0) ||
                Boolean(order.refundTransactionDetails);

              return (
                <div key={order.id} className="bg-white border border-[#E5DFD3] p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#E5DFD3]">
                    <div className="space-y-1">
                      <p className="font-mono text-sm font-semibold text-[#171513]">{order.orderNumber}</p>
                      <p className="text-xs text-[#645D54]">
                        Placed {formatDate(order.createdAt)} · Order Status:{' '}
                        <span className="text-[#171513] font-medium">{getOrderStatusLabel(order.status)}</span>
                      </p>
                    </div>
                    <div className="text-right tabular-nums space-y-1">
                      <p className="text-sm font-semibold text-[#171513]">{formatINR(order.total)}</p>
                      <span
                        className={`inline-block px-2 py-0.5 text-[11px] font-medium border ${getPaymentStatusTone(order.paymentStatus)}`}
                      >
                        {getPaymentStatusLabel(order.paymentStatus)}
                      </span>
                    </div>
                  </div>

                  {/* Submitted Payment Details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-[#FAF9F6] border border-[#E5DFD3] p-3 text-xs">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#645D54]">Payment Method</p>
                      <p className="font-medium text-[#171513] uppercase">{order.paymentMethod}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#645D54]">Payment App</p>
                      <p className="font-medium text-[#171513]">{order.paymentApp || 'UPI App'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#645D54]">Transaction / UTR #</p>
                      <p className="font-mono text-[#171513] break-all">{order.paymentTransactionId || 'Pending reference'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#645D54]">Confirmation Status</p>
                      <p className="font-medium text-[#171513]">{getPaymentStatusLabel(order.paymentStatus)}</p>
                    </div>
                  </div>

                  {hasRefundDetails && (
                    <div className="bg-[#FBF6EB] border border-[#E6D1A3] p-3.5 text-xs space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C5B12]">
                        Refund Details
                      </p>
                      {typeof order.refundedAmount === 'number' && order.refundedAmount > 0 && (
                        <p className="text-[#171513]">
                          Refunded Amount: <span className="font-semibold tabular-nums">{formatINR(order.refundedAmount)}</span>
                        </p>
                      )}
                      {order.refundTransactionDetails && (
                        <p className="text-[#645D54]">
                          Transaction Details:{' '}
                          <span className="font-mono text-[#171513]">{order.refundTransactionDetails}</span>
                        </p>
                      )}
                    </div>
                  )}

                  {order.paymentStatusNote && (
                    <div className="p-3 bg-[#F2EFE9] border border-[#E5DFD3] text-xs text-[#645D54]">
                      <span className="font-medium text-[#171513]">Studio Update: </span>
                      <span>{order.paymentStatusNote}</span>
                    </div>
                  )}

                  {(order.courierName || order.trackingNumber) && (
                    <div className="flex flex-wrap justify-between gap-2 text-xs text-[#645D54]">
                      <span>
                        Courier: <strong className="text-[#171513]">{order.courierName || 'Studio Dispatch'}</strong>
                      </span>
                      <span className="font-mono text-[#171513]">AWB: {order.trackingNumber || 'Pending assignment'}</span>
                    </div>
                  )}

                  <ul className="space-y-2 text-xs text-[#645D54] pt-2 border-t border-[#E5DFD3]">
                    {order.items.map((item, i) => (
                      <li key={i} className="flex justify-between">
                        <span>{item.title} × {item.quantity}</span>
                        <span className="tabular-nums text-[#171513]">{formatINR(item.price * item.quantity)}</span>
                      </li>
                    ))}
                  </ul>

                  {order.returnReason && (
                    <p className="text-xs text-[#6E1D27]">Return reason: {order.returnReason}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    {isOrderCancellable(order.status) && (
                      <button
                        type="button"
                        onClick={() => void handleCancelOrder(order.id)}
                        className="px-4 py-1.5 text-xs border border-[#6E1D27] text-[#6E1D27] hover:bg-[#6E1D27] hover:text-white cursor-pointer"
                      >
                        Cancel Order
                      </button>
                    )}
                    {isOrderReturnEligible(order.status) && (
                      <button
                        type="button"
                        onClick={() => setReturnTargetId(returnTargetId === order.id ? null : order.id)}
                        className="px-4 py-1.5 text-xs bg-[#6E1D27] text-white hover:bg-[#58161E] cursor-pointer"
                      >
                        Request Return
                      </button>
                    )}
                  </div>

                {returnTargetId === order.id && (
                  <div className="pt-3 border-t border-[#E5DFD3] space-y-2">
                    <textarea
                      rows={2}
                      value={returnReason}
                      onChange={(e) => setReturnReason(e.target.value)}
                      placeholder="Briefly describe the reason for return or exchange..."
                      className="w-full px-3 py-2 text-xs border border-[#E5DFD3] bg-[#FAF9F6]"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSubmitReturn(order.id)}
                      className="px-4 py-1.5 text-xs bg-[#171513] text-white cursor-pointer"
                    >
                      Submit Return Request
                    </button>
                  </div>
                )}
                </div>
              );
            })
          )}
        </div>
      )}

      {(tab === 'profile' || tab === 'preferences') && (
        <form onSubmit={handleSave} className="bg-white border border-[#E5DFD3] p-6 sm:p-8 max-w-3xl space-y-6">
          {tab === 'profile' ? (
            <>
              <h2 className="font-display text-2xl text-[#171513]">Account Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#171513] mb-1">Full Name</label>
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E5DFD3] bg-[#FAF9F6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171513] mb-1">Email (Verified)</label>
                  <input
                    type="email"
                    value={user.email || ''}
                    disabled
                    className="w-full px-3 py-2 text-sm border border-[#E5DFD3] bg-[#F2EFE9] text-[#645D54]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171513] mb-1">Mobile Phone (India +91)</label>
                  <div className="flex border border-[#E5DFD3] bg-[#FAF9F6] focus-within:border-[#6E1D27]">
                    <span className="inline-flex items-center px-3 bg-[#F2EFE9] border-r border-[#E5DFD3] text-sm font-medium text-[#171513] select-none">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="9876543210"
                      value={form.phone}
                      onChange={(e) => setForm((p) => ({ ...p, phone: extractIndianPhoneDigits(e.target.value) }))}
                      className="flex-1 min-w-0 px-3 py-2 text-sm bg-[#FAF9F6] focus:outline-none tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171513] mb-1">Indian Pincode (6 digits)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="e.g. 302001"
                    value={form.postalCode}
                    onChange={(e) => setForm((p) => ({ ...p, postalCode: sanitizeIndianPincode(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm border border-[#E5DFD3] bg-[#FAF9F6] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171513] mb-1">Gender (Optional)</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E5DFD3] bg-[#FAF9F6]"
                  >
                    <option value="">Prefer not to say</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Non-binary">Non-binary</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171513] mb-1">Website (Optional)</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={form.website}
                    onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E5DFD3] bg-[#FAF9F6]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#171513] mb-1">Public Profile Picture URL (Optional)</label>
                  <input
                    type="url"
                    value={form.photoURL}
                    onChange={(e) => setForm((p) => ({ ...p, photoURL: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E5DFD3] bg-[#FAF9F6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171513] mb-1">Order Notification Contact Name</label>
                  <input
                    type="text"
                    value={form.notifyContactName}
                    onChange={(e) => setForm((p) => ({ ...p, notifyContactName: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E5DFD3] bg-[#FAF9F6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171513] mb-1">Order Notification Contact Phone</label>
                  <div className="flex border border-[#E5DFD3] bg-[#FAF9F6] focus-within:border-[#6E1D27]">
                    <span className="inline-flex items-center px-3 bg-[#F2EFE9] border-r border-[#E5DFD3] text-sm font-medium text-[#171513] select-none">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="9876543210"
                      value={form.notifyContactPhone}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, notifyContactPhone: extractIndianPhoneDigits(e.target.value) }))
                      }
                      className="flex-1 min-w-0 px-3 py-2 text-sm bg-[#FAF9F6] focus:outline-none tabular-nums"
                    />
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <h2 className="font-display text-2xl text-[#171513]">Preferences &amp; Data Settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#171513] mb-1">Time Zone</label>
                  <input
                    type="text"
                    value={form.timeZone}
                    onChange={(e) => setForm((p) => ({ ...p, timeZone: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E5DFD3] bg-[#FAF9F6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171513] mb-1">Language</label>
                  <select
                    value={form.language}
                    onChange={(e) => setForm((p) => ({ ...p, language: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E5DFD3] bg-[#FAF9F6]"
                  >
                    <option value="English (India)">English (India)</option>
                    <option value="Hindi">Hindi</option>
                  </select>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[#171513] mb-2">Favorite Categories</p>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.filter((c) => c !== 'All').map((cat) => {
                    const active = form.favoriteCategories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => handleToggleFavCategory(cat)}
                        className={`px-3 py-1.5 text-xs border cursor-pointer ${
                          active ? 'bg-[#6E1D27] text-white border-[#6E1D27]' : 'border-[#E5DFD3] text-[#645D54]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5 text-xs text-[#171513]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.newsletter}
                    onChange={(e) => setForm((p) => ({ ...p, newsletter: e.target.checked }))}
                    className="accent-[#6E1D27]"
                  />
                  <span>Receive festive launch &amp; wedding collection updates</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.marketingConsent}
                    onChange={(e) => setForm((p) => ({ ...p, marketingConsent: e.target.checked }))}
                    className="accent-[#6E1D27]"
                  />
                  <span>Allow personalized recommendations based on my searches and browsing activity</span>
                </label>
              </div>

              <div className="p-4 bg-[#F2EFE9] border border-[#E5DFD3] text-xs text-[#645D54] leading-relaxed">
                {cms.privacyNotice}
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-[#6E1D27] text-white text-sm font-medium hover:bg-[#58161E] cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}

      {tab === 'wishlist' && (
        wishlistProducts.length === 0 ? (
          <div className="border border-[#E5DFD3] bg-white p-12 text-center">
            <p className="font-display text-2xl text-[#171513] mb-2">Your wishlist is empty</p>
            <p className="text-sm text-[#645D54] mb-6">Tap the heart icon on any piece to save it here.</p>
            <button
              type="button"
              onClick={() => navigate({ name: 'products' })}
              className="px-6 py-2.5 bg-[#6E1D27] text-white text-sm font-medium cursor-pointer"
            >
              Browse Catalog
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {wishlistProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )
      )}
    </div>
  );
};
