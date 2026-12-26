import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Loader2, MapPin } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/format';
import {
  extractIndianPhoneDigits,
  isValidIndianPhoneDigits,
  isValidIndianPincode,
  lookupIndianPincode,
  sanitizeIndianPincode,
} from '../utils/indiaLocation';
import { SmartImage } from '../components/SmartImage';

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    discountAmount,
    shippingFee,
    shippingQuote,
    freeDeliveryThreshold,
    cartTotal,
    appliedPromo,
    profile,
    checkoutDraft,
    setCheckoutDraft,
    navigate,
  } = useStore();

  const [error, setError] = useState('');
  const [pinStatus, setPinStatus] = useState<'idle' | 'loading' | 'resolved' | 'invalid'>('idle');
  const [pinMessage, setPinMessage] = useState('');

  // Auto-lookup Indian pincode when 6 digits are present
  useEffect(() => {
    const clean = sanitizeIndianPincode(checkoutDraft.postalCode);
    if (clean.length === 0) {
      setPinStatus('idle');
      setPinMessage('');
      return;
    }
    if (clean.length < 6) {
      setPinStatus('idle');
      setPinMessage('Enter all 6 digits of an Indian pincode.');
      return;
    }
    if (!isValidIndianPincode(clean)) {
      setPinStatus('invalid');
      setPinMessage('Only valid Indian pincodes (6 digits, cannot start with 0) are supported.');
      return;
    }

    let cancelled = false;
    setPinStatus('loading');
    setPinMessage('Looking up district, city & state...');

    void lookupIndianPincode(clean).then((result) => {
      if (cancelled) return;
      if (result) {
        setCheckoutDraft((prev) => ({
          ...prev,
          city: result.city,
          district: result.district,
          state: result.state,
        }));
        setPinStatus('resolved');
        setPinMessage(
          `Auto-filled: ${result.city}${result.district && result.district !== result.city ? ` (${result.district} Dist.)` : ''}, ${result.state}`,
        );
      } else {
        setPinStatus('invalid');
        setPinMessage('Indian pincode not found. Please check and enter a valid 6-digit pincode.');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [checkoutDraft.postalCode, setCheckoutDraft]);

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
      district: city,
      state,
      postalCode: sanitizeIndianPincode(postalCode),
      customerPhone: phone ? extractIndianPhoneDigits(phone) : prev.customerPhone,
    }));
  };

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    const phoneDigits = extractIndianPhoneDigits(checkoutDraft.customerPhone);
    const cleanPin = sanitizeIndianPincode(checkoutDraft.postalCode);

    if (!checkoutDraft.customerName.trim() || !checkoutDraft.customerEmail.trim()) {
      setError('Please enter your full name and email address.');
      return;
    }
    if (!isValidIndianPhoneDigits(phoneDigits)) {
      setError('Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.');
      return;
    }
    if (!isValidIndianPincode(cleanPin) || pinStatus === 'invalid') {
      setError('Please enter a valid 6-digit Indian pincode so we can verify delivery & calculate shipping.');
      return;
    }
    if (checkoutDraft.shippingAddress.trim().length < 5) {
      setError('Please enter a complete street address & landmark (at least 5 characters).');
      return;
    }
    if (!checkoutDraft.city.trim() || !checkoutDraft.state.trim()) {
      setError('City and state are required. Please wait for pincode autofill or enter a valid Indian pincode.');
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
          <h1 className="font-display text-4xl text-[#171513]">Delivery Address</h1>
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
              <label className="block text-xs font-medium text-[#171513] mb-1.5">
                Mobile Phone (India +91) *
              </label>
              <div className="flex border border-[#E5DFD3] bg-white focus-within:border-[#6E1D27]">
                <span className="inline-flex items-center px-3 bg-[#F2EFE9] border-r border-[#E5DFD3] text-sm font-medium text-[#171513] select-none">
                  +91
                </span>
                <input
                  type="tel"
                  required
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  pattern="[6-9][0-9]{9}"
                  placeholder="9876543210"
                  value={checkoutDraft.customerPhone}
                  onChange={(e) =>
                    setCheckoutDraft((p) => ({
                      ...p,
                      customerPhone: extractIndianPhoneDigits(e.target.value),
                    }))
                  }
                  className="flex-1 min-w-0 px-3 py-2.5 text-sm bg-white focus:outline-none tabular-nums"
                />
              </div>
              <p className="text-[11px] text-[#645D54] mt-1">10-digit Indian mobile number only</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#171513] mb-1.5">
                Indian Pincode *
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={6}
                  pattern="[1-9][0-9]{5}"
                  placeholder="e.g. 302001"
                  value={checkoutDraft.postalCode}
                  onChange={(e) =>
                    setCheckoutDraft((p) => ({
                      ...p,
                      postalCode: sanitizeIndianPincode(e.target.value),
                    }))
                  }
                  className="w-full px-3.5 py-2.5 pr-9 text-sm border border-[#E5DFD3] bg-white focus:border-[#6E1D27] focus:outline-none tabular-nums"
                />
                {pinStatus === 'loading' && (
                  <Loader2 className="w-4 h-4 text-[#9E7C43] animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                )}
                {pinStatus === 'resolved' && (
                  <CheckCircle2 className="w-4 h-4 text-[#1D5B47] absolute right-3 top-1/2 -translate-y-1/2" />
                )}
              </div>
              {pinMessage ? (
                <p
                  className={`text-[11px] mt-1 ${
                    pinStatus === 'invalid'
                      ? 'text-[#6E1D27]'
                      : pinStatus === 'resolved'
                      ? 'text-[#1D5B47]'
                      : 'text-[#645D54]'
                  }`}
                >
                  {pinMessage}
                </p>
              ) : (
                <p className="text-[11px] text-[#645D54] mt-1">We currently deliver within India only</p>
              )}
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#171513] mb-1.5">City / Town *</label>
              <input
                type="text"
                required
                autoComplete="address-level2"
                placeholder="Auto-filled"
                value={checkoutDraft.city}
                onChange={(e) => setCheckoutDraft((p) => ({ ...p, city: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5DFD3] bg-[#FAF9F6] focus:border-[#6E1D27] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#171513] mb-1.5">District *</label>
              <input
                type="text"
                required
                placeholder="Auto-filled"
                value={checkoutDraft.district}
                onChange={(e) => setCheckoutDraft((p) => ({ ...p, district: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5DFD3] bg-[#FAF9F6] focus:border-[#6E1D27] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#171513] mb-1.5">State *</label>
              <input
                type="text"
                required
                autoComplete="address-level1"
                placeholder="Auto-filled"
                value={checkoutDraft.state}
                onChange={(e) => setCheckoutDraft((p) => ({ ...p, state: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5DFD3] bg-[#FAF9F6] focus:border-[#6E1D27] focus:outline-none"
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

          {error && <p className="text-xs text-[#6E1D27] font-medium">{error}</p>}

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
              <div className="space-y-0.5">
                <div className="flex justify-between text-[#645D54]">
                  <span>Delivery Charges</span>
                  <span className="tabular-nums">{shippingFee === 0 ? 'Free' : formatINR(shippingFee)}</span>
                </div>
                <p className="text-[11px] text-[#968E83]">
                  {shippingQuote.isFree
                    ? shippingQuote.reason === 'promo'
                      ? 'Free delivery promo applied.'
                      : `Free delivery unlocked on orders of ${formatINR(freeDeliveryThreshold)}+`
                    : shippingQuote.reason === 'distance' && shippingQuote.distanceKm !== null
                    ? `${shippingQuote.originLabel} → ${shippingQuote.destinationLabel} (~${shippingQuote.distanceKm} km)`
                    : `Estimated · Enter pincode for distance rate from ${shippingQuote.originLabel}`}
                </p>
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
