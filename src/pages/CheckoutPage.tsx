import React, { useState } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/format';
import { SmartImage } from '../components/SmartImage';

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    discountAmount,
    shippingFee,
    taxAmount,
    cartTotal,
    appliedPromo,
    cms,
    profile,
    checkoutDraft,
    setCheckoutDraft,
    navigate,
  } = useStore();

  const [error, setError] = useState('');

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center">
        <h1 className="font-display text-4xl text-[#171513] mb-3">Your bag is empty</h1>
        <p className="text-sm text-[#645D54] mb-8">Add pieces from our collection before checking out.</p>
        <button
          type="button"
          onClick={() => navigate({ name: 'products' })}
          className="px-8 py-3 bg-[#6E1D27] text-white text-sm font-medium hover:bg-[#58161E] cursor-pointer"
        >
          Browse Catalog
        </button>
      </div>
    );
  }

  const handleSavedAddress = (street: string, city: string, state: string, postalCode: string, phone: string) => {
    setCheckoutDraft((prev) => ({
      ...prev,
      shippingAddress: street,
      city,
      state,
      postalCode,
      customerPhone: phone || prev.customerPhone,
    }));
  };

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !checkoutDraft.customerName.trim() ||
      !checkoutDraft.customerEmail.trim() ||
      !checkoutDraft.customerPhone.trim() ||
      !checkoutDraft.postalCode.trim() ||
      !checkoutDraft.shippingAddress.trim() ||
      !checkoutDraft.city.trim() ||
      !checkoutDraft.state.trim()
    ) {
      setError('Please complete all required fields: name, email, mobile phone, postal code, address, city, and state.');
      return;
    }
    if (checkoutDraft.shippingAddress.trim().length < 5) {
      setError('Please enter a complete street address & landmark (at least 5 characters).');
      return;
    }
    setError('');
    navigate({ name: 'payment' });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-6 border-b border-[#E5DFD3] mb-10 flex items-baseline justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#9E7C43] mb-1">Step 1 of 2</p>
          <h1 className="font-display text-4xl text-[#171513]">Express Checkout</h1>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'products' })}
          className="text-xs text-[#645D54] hover:text-[#171513] underline cursor-pointer"
        >
          Continue shopping
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <form onSubmit={handleContinue} className="lg:col-span-7 space-y-6">
          {profile?.savedAddresses && profile.savedAddresses.length > 0 && (
            <div className="space-y-2 pb-4 border-b border-[#E5DFD3]">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#645D54]">Saved Addresses</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {profile.savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => handleSavedAddress(addr.street, addr.city, addr.state, addr.postalCode, addr.phone)}
                    className="p-3 text-left border border-[#E5DFD3] bg-white hover:border-[#6E1D27] transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-[#171513] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#6E1D27]" />
                      <span>{addr.label}</span>
                    </p>
                    <p className="text-xs text-[#645D54] mt-1 line-clamp-2">
                      {addr.street}, {addr.city} {addr.postalCode}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#171513] mb-1.5">Full Name *</label>
              <input
                type="text"
                required
                autoComplete="name"
                value={checkoutDraft.customerName}
                onChange={(e) => setCheckoutDraft((p) => ({ ...p, customerName: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5DFD3] bg-white focus:border-[#6E1D27] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#171513] mb-1.5">Email Address *</label>
              <input
                type="email"
                required
                autoComplete="email"
                value={checkoutDraft.customerEmail}
                onChange={(e) => setCheckoutDraft((p) => ({ ...p, customerEmail: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5DFD3] bg-white focus:border-[#6E1D27] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#171513] mb-1.5">Mobile Phone *</label>
              <input
                type="tel"
                required
                autoComplete="tel"
                placeholder="+91 98290 00000"
                value={checkoutDraft.customerPhone}
                onChange={(e) => setCheckoutDraft((p) => ({ ...p, customerPhone: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5DFD3] bg-white focus:border-[#6E1D27] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#171513] mb-1.5">Postal Code *</label>
              <input
                type="text"
                required
                autoComplete="postal-code"
                value={checkoutDraft.postalCode}
                onChange={(e) => setCheckoutDraft((p) => ({ ...p, postalCode: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5DFD3] bg-white focus:border-[#6E1D27] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#171513] mb-1.5">Street Address &amp; Landmark *</label>
            <input
              type="text"
              required
              autoComplete="street-address"
              placeholder="House no., street, area, landmark"
              value={checkoutDraft.shippingAddress}
              onChange={(e) => setCheckoutDraft((p) => ({ ...p, shippingAddress: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5DFD3] bg-white focus:border-[#6E1D27] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#171513] mb-1.5">City *</label>
              <input
                type="text"
                required
                autoComplete="address-level2"
                value={checkoutDraft.city}
                onChange={(e) => setCheckoutDraft((p) => ({ ...p, city: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5DFD3] bg-white focus:border-[#6E1D27] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#171513] mb-1.5">State *</label>
              <input
                type="text"
                required
                autoComplete="address-level1"
                value={checkoutDraft.state}
                onChange={(e) => setCheckoutDraft((p) => ({ ...p, state: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5DFD3] bg-white focus:border-[#6E1D27] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#171513] mb-1.5">
              Notify Another Contact (Optional)
            </label>
            <input
              type="text"
              placeholder="Recipient name & phone for wedding gift deliveries"
              value={checkoutDraft.notifyContact}
              onChange={(e) => setCheckoutDraft((p) => ({ ...p, notifyContact: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5DFD3] bg-white focus:border-[#6E1D27] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#171513] mb-1.5">
              Special Requests / Custom Thali Notes
            </label>
            <textarea
              rows={3}
              placeholder="Wedding date, custom colour preference, gift message..."
              value={checkoutDraft.specialRequests}
              onChange={(e) => setCheckoutDraft((p) => ({ ...p, specialRequests: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5DFD3] bg-white focus:border-[#6E1D27] focus:outline-none"
            />
          </div>

          {error && <p className="text-xs text-[#6E1D27]">{error}</p>}

          <button
            type="submit"
            className="w-full py-3.5 bg-[#6E1D27] text-white text-sm font-medium hover:bg-[#58161E] transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Continue to Payment Page</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Order Summary */}
        <aside className="lg:col-span-5">
          <div className="bg-white border border-[#E5DFD3] p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="font-display text-2xl text-[#171513]">Order Summary</h2>
            <ul className="divide-y divide-[#E5DFD3]">
              {cart.map((item) => (
                <li key={item.key} className="py-3 flex items-center gap-3">
                  <SmartImage
                    src={item.image}
                    alt={item.title}
                    containerClassName="w-14 h-14 shrink-0 bg-[#F2EFE9]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-[#171513] truncate">{item.title}</p>
                    <p className="text-xs text-[#645D54]">
                      Qty {item.quantity}{item.variantLabel ? ` · ${item.variantLabel}` : ''}
                    </p>
                  </div>
                  <span className="text-sm tabular-nums text-[#171513]">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="pt-4 border-t border-[#E5DFD3] space-y-2 text-sm">
              <div className="flex justify-between text-[#645D54]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatINR(cartSubtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#6E1D27]">
                  <span>Promo ({appliedPromo?.code})</span>
                  <span className="tabular-nums">−{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#645D54]">
                <span>Shipping</span>
                <span className="tabular-nums">{shippingFee === 0 ? 'Free' : formatINR(shippingFee)}</span>
              </div>
              <div className="flex justify-between text-[#645D54]">
                <span>Estimated GST ({cms.taxRatePercent}%)</span>
                <span className="tabular-nums">{formatINR(taxAmount)}</span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#171513] pt-3 border-t border-[#E5DFD3]">
                <span>Total Due</span>
                <span className="tabular-nums">{formatINR(cartTotal)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
