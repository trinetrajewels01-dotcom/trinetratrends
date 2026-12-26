import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, CheckCircle2, Copy, ExternalLink, Instagram } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { createOrder } from '../firebase/storeService';
import { formatINR, generateOrderNumber } from '../utils/format';
import {
  formatIndianPhone,
  isValidIndianPhoneDigits,
  isValidIndianPincode,
} from '../utils/indiaLocation';
import {
  getOrderStatusLabel,
  getPaymentStatusLabel,
  getPaymentStatusTone,
} from '../utils/orderStatus';
import { getUpiAppRule, validateUpiReference } from '../utils/upiValidation';

export const PaymentPage: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    discountAmount,
    appliedPromo,
    shippingFee,
    shippingQuote,
    freeDeliveryThreshold,
    cartTotal,
    checkoutDraft,
    cms,
    user,
    setAuthModalOpen,
    clearCart,
    setLastOrder,
    lastOrder,
    navigate,
    showToast,
  } = useStore();

  const [utrRef, setUtrRef] = useState('');
  const [paymentApp, setPaymentApp] = useState('');
  const [otherAppName, setOtherAppName] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [copiedKey, setCopiedKey] = useState<'id' | 'phone' | null>(null);
  const [placing, setPlacing] = useState(false);

  const upiPhone = (cms.upiPhone || '9274744636').trim();
  const upiId = (cms.upiId || '9274744636@ptyes').trim();
  const payableAmount = useMemo(() => Number(cartTotal.toFixed(2)), [cartTotal]);
  const activeRule = useMemo(() => getUpiAppRule(paymentApp || 'Other'), [paymentApp]);
  const utrCheck = useMemo(
    () => (paymentApp && utrRef.trim() ? validateUpiReference(paymentApp, utrRef) : null),
    [paymentApp, utrRef],
  );

  const upiUri = useMemo(() => {
    const params = new URLSearchParams({
      pa: upiId,
      pn: 'Trinetra Trends',
      am: payableAmount.toFixed(2),
      cu: 'INR',
      tn: 'Trinetra Trends Order',
    });
    return `upi://pay?${params.toString()}`;
  }, [payableAmount, upiId]);

  const handleCopy = async (value: string, key: 'id' | 'phone') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      showToast(key === 'id' ? 'UPI ID copied.' : 'UPI number copied.');
      window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 2000);
    } catch {
      showToast('Could not copy. Please select and copy manually.');
    }
  };

  if (lastOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E5DFD3] p-8 sm:p-10 text-center space-y-5">
          <CheckCircle2 className="w-12 h-12 text-[#6E1D27] mx-auto" strokeWidth={1.5} />
          <div>
            <p className="text-xs uppercase tracking-widest text-[#9E7C43] mb-1">
              {getOrderStatusLabel(lastOrder.status)}
            </p>
            <h1 className="font-display text-4xl text-[#171513]">Thank you, {lastOrder.customerName}</h1>
          </div>
          <p className="text-sm text-[#645D54] leading-relaxed">
            Your order <span className="font-semibold text-[#171513] tabular-nums">{lastOrder.orderNumber}</span> has been submitted. Your payment confirmation status is currently <span className="font-semibold text-[#6E1D27]">{getPaymentStatusLabel(lastOrder.paymentStatus)}</span> while our studio manually verifies your UPI transaction. You can check live updates anytime in <span className="font-medium text-[#171513]">My Orders</span>.
          </p>

          <div className="border-y border-[#E5DFD3] py-4 text-left text-xs space-y-2 text-[#645D54]">
            <div className="flex items-center justify-between gap-2">
              <span>Order Status</span>
              <span className="font-medium text-[#171513]">{getOrderStatusLabel(lastOrder.status)}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>Payment Confirmation</span>
              <span className={`px-2 py-0.5 text-[11px] font-medium border ${getPaymentStatusTone(lastOrder.paymentStatus)}`}>
                {getPaymentStatusLabel(lastOrder.paymentStatus)}
              </span>
            </div>
            {lastOrder.paymentApp && (
              <div className="flex items-center justify-between gap-2">
                <span>Payment App</span>
                <span className="font-medium text-[#171513]">{lastOrder.paymentApp}</span>
              </div>
            )}
            {lastOrder.paymentTransactionId && (
              <div className="flex items-center justify-between gap-2">
                <span>Transaction / UTR #</span>
                <span className="font-mono text-[#171513]">{lastOrder.paymentTransactionId}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Invoice Reference</span>
              <span className="font-mono text-[#171513]">{lastOrder.invoiceNumber}</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery Charges</span>
              <span className="tabular-nums text-[#171513]">
                {lastOrder.shippingFee ? formatINR(lastOrder.shippingFee) : 'Free'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Delivery Address</span>
              <span className="text-[#171513] text-right max-w-[60%]">
                {lastOrder.shippingAddress}, {lastOrder.city} {lastOrder.postalCode}
              </span>
            </div>
            <div className="flex justify-between font-semibold text-[#171513] pt-2 border-t border-[#E5DFD3]">
              <span>Amount Submitted via UPI</span>
              <span className="tabular-nums">{formatINR(lastOrder.total)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate({ name: 'account', tab: 'orders' })}
              className="px-6 py-2.5 bg-[#6E1D27] text-white text-sm font-medium hover:bg-[#58161E] cursor-pointer"
            >
              View My Orders
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-6 py-2.5 border border-[#E5DFD3] text-[#171513] text-sm font-medium hover:border-[#171513] cursor-pointer"
            >
              Print Receipt
            </button>
            <a
              href={cms.instagramDmUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-2.5 border border-[#E5DFD3] text-[#171513] text-sm font-medium hover:border-[#6E1D27] inline-flex items-center gap-2"
            >
              <Instagram className="w-4 h-4 text-[#6E1D27]" />
              <span>Share Screenshot on DM</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24 text-center">
        <h1 className="font-display text-4xl text-[#171513] mb-3">No pending payment</h1>
        <p className="text-sm text-[#645D54] mb-8">Your shopping bag is currently empty.</p>
        <button
          type="button"
          onClick={() => navigate({ name: 'products' })}
          className="px-8 py-3 bg-[#6E1D27] text-white text-sm font-medium hover:bg-[#58161E] cursor-pointer"
        >
          Shop Collection
        </button>
      </div>
    );
  }

  const handlePlaceOrder = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    const cleanName = checkoutDraft.customerName.trim();
    const cleanEmail = (checkoutDraft.customerEmail || user.email || '').trim();
    const cleanAddress = checkoutDraft.shippingAddress.trim();
    if (
      !cleanName ||
      !cleanEmail ||
      cleanAddress.length < 5 ||
      !isValidIndianPhoneDigits(checkoutDraft.customerPhone) ||
      !isValidIndianPincode(checkoutDraft.postalCode)
    ) {
      setPaymentError('Please complete your valid Indian delivery address, 10-digit phone (+91), and 6-digit pincode before placing the order.');
      navigate({ name: 'checkout' });
      return;
    }

    const resolvedAppName = paymentApp === 'Other' ? otherAppName.trim() : paymentApp.trim();
    if (!paymentApp || !resolvedAppName) {
      setPaymentError('Please select the payment app name used for payment.');
      return;
    }

    const refValidation = validateUpiReference(paymentApp, utrRef);
    if (!refValidation.valid) {
      setPaymentError(refValidation.message || 'Please enter a valid UPI transaction / UTR reference number.');
      return;
    }

    setPaymentError('');
    setPlacing(true);
    try {
      const orderNum = generateOrderNumber();
      const trimmedApp = resolvedAppName.slice(0, 80);
      const trimmedUtr = utrRef.trim().toUpperCase().slice(0, 120);
      const customerNotes = checkoutDraft.specialRequests.trim().slice(0, 600);
      const cityWithDistrict =
        checkoutDraft.district &&
        checkoutDraft.district.trim().toLowerCase() !== checkoutDraft.city.trim().toLowerCase()
          ? `${checkoutDraft.city.trim()} (${checkoutDraft.district.trim()})`
          : checkoutDraft.city.trim();

      const safeItems = cart.map((c) => {
        const item: {
          productId: string;
          title: string;
          sku: string;
          price: number;
          quantity: number;
          image: string;
          variantLabel?: string;
        } = {
          productId: c.productId || '',
          title: (c.title || 'Product').slice(0, 160),
          sku: (c.sku || '').slice(0, 64),
          price: Number.isFinite(Number(c.price)) ? Math.max(0, Number(c.price)) : 0,
          quantity: Math.max(1, Math.round(Number(c.quantity) || 1)),
          image: c.image || '',
        };
        if (c.variantLabel && c.variantLabel.trim()) {
          item.variantLabel = c.variantLabel.trim().slice(0, 120);
        }
        return item;
      });

      const created = await createOrder({
        orderNumber: orderNum,
        invoiceNumber: `INV-${orderNum.replace('TT-', '')}`,
        userId: user.uid,
        customerName: cleanName.slice(0, 120),
        customerEmail: cleanEmail.slice(0, 180),
        customerPhone: formatIndianPhone(checkoutDraft.customerPhone).slice(0, 32),
        shippingAddress: cleanAddress.slice(0, 500),
        city: cityWithDistrict.slice(0, 100),
        state: checkoutDraft.state.trim().slice(0, 100),
        postalCode: checkoutDraft.postalCode.trim().slice(0, 20),
        notifyContact: checkoutDraft.notifyContact.trim().slice(0, 160),
        specialRequests: customerNotes,
        items: safeItems,
        subtotal: Math.max(0, Number(cartSubtotal) || 0),
        discountCode: (appliedPromo?.code || '').trim().slice(0, 40),
        discountAmount: Math.max(0, Number(discountAmount) || 0),
        shippingFee: Math.max(0, Number(shippingFee) || 0),
        taxAmount: 0,
        total: Math.max(0, Number(cartTotal) || 0),
        paymentMethod: 'upi',
        paymentStatus: 'under_review',
        paymentApp: trimmedApp,
        paymentTransactionId: trimmedUtr,
        status: 'payment_under_review',
      });
      setLastOrder(created);
      clearCart();
      showToast(`Order ${created.orderNumber} submitted — payment under review.`);
    } catch (err) {
      console.error('Order submission failed:', err);
      let friendly = 'Unable to place order right now. Please check your delivery details and try again.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          if (parsed.error?.toLowerCase().includes('permission')) {
            friendly = 'Order could not be saved due to account verification or address format. Please sign out, sign in with a verified Google account, and check that your street address is at least 5 characters.';
          } else if (parsed.error) {
            friendly = `Order could not be saved: ${parsed.error}`;
          }
        } catch {
          if (err.message.toLowerCase().includes('sign in')) {
            friendly = err.message;
          }
        }
      }
      setPaymentError(friendly);
      showToast(friendly);
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-6 border-b border-[#E5DFD3] mb-10 flex items-baseline justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#9E7C43] mb-1">Step 2 of 2</p>
          <h1 className="font-display text-4xl text-[#171513]">UPI Payment</h1>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'checkout' })}
          className="text-xs text-[#645D54] hover:text-[#171513] underline cursor-pointer"
        >
          Edit delivery address
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E5DFD3] p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
              {/* Dynamic UPI QR Code */}
              <div className="p-4 bg-white border border-[#171513]/20 shrink-0 flex flex-col items-center">
                <QRCodeSVG
                  value={upiUri}
                  size={188}
                  level="M"
                  includeMargin={false}
                />
                <p className="mt-3 text-[11px] font-semibold tracking-wider uppercase text-[#6E1D27] tabular-nums">
                  Pay {formatINR(cartTotal)}
                </p>
              </div>

              <div className="flex-1 space-y-4 text-center sm:text-left">
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-[#9E7C43]">Scan &amp; Pay via UPI</p>
                  <h2 className="font-display text-2xl text-[#171513] mt-0.5">Trinetra Trends</h2>
                  <p className="text-xs text-[#645D54] mt-1 leading-relaxed">
                    {cms.paymentGatewayNote ||
                      'Scan with Google Pay, PhonePe, Paytm, or BHIM. Free delivery on orders of ₹999 or more.'}
                  </p>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#FAF9F6] border border-[#E5DFD3]">
                    <div className="text-left min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-[#645D54]">UPI Number</p>
                      <p className="font-mono text-sm font-semibold text-[#171513] tabular-nums">{upiPhone}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopy(upiPhone, 'phone')}
                      className="px-2.5 py-1.5 border border-[#E5DFD3] bg-white text-[#171513] hover:border-[#6E1D27] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {copiedKey === 'phone' ? <Check className="w-3.5 h-3.5 text-[#1D5B47]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'phone' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#FAF9F6] border border-[#E5DFD3]">
                    <div className="text-left min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-[#645D54]">UPI ID</p>
                      <p className="font-mono text-xs font-medium text-[#171513] truncate">{upiId}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopy(upiId, 'id')}
                      className="px-2.5 py-1.5 border border-[#E5DFD3] bg-white text-[#171513] hover:border-[#6E1D27] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {copiedKey === 'id' ? <Check className="w-3.5 h-3.5 text-[#1D5B47]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'id' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                <a
                  href={upiUri}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 border border-[#171513] text-[#171513] text-xs font-medium hover:bg-[#171513] hover:text-white transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open in UPI App ({formatINR(cartTotal)})</span>
                </a>
              </div>
            </div>

            <div className="pt-5 border-t border-[#E5DFD3] space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#171513] mb-1.5">
                  Payment App Name *
                </label>
                <select
                  required
                  value={paymentApp}
                  onChange={(e) => {
                    const nextApp = e.target.value;
                    setPaymentApp(nextApp);
                    if (nextApp) {
                      const nextRule = getUpiAppRule(nextApp);
                      setUtrRef((curr) => nextRule.sanitize(curr));
                    } else {
                      setUtrRef('');
                    }
                    if (paymentError) setPaymentError('');
                  }}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5DFD3] bg-[#FAF9F6] focus:border-[#6E1D27] focus:outline-none"
                >
                  <option value="">Select the app used for payment</option>
                  <option value="Google Pay">Google Pay</option>
                  <option value="PhonePe">PhonePe</option>
                  <option value="Paytm">Paytm</option>
                  <option value="BHIM UPI">BHIM UPI</option>
                  <option value="Amazon Pay">Amazon Pay</option>
                  <option value="CRED">CRED</option>
                  <option value="Other">Other UPI App</option>
                </select>
              </div>

              {paymentApp === 'Other' && (
                <div>
                  <label className="block text-xs font-medium text-[#171513] mb-1.5">
                    Specify Payment App Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={otherAppName}
                    onChange={(e) => {
                      setOtherAppName(e.target.value);
                      if (paymentError) setPaymentError('');
                    }}
                    placeholder="Enter UPI app name"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E5DFD3] bg-[#FAF9F6] focus:border-[#6E1D27] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-medium text-[#171513]">
                    UPI Transaction / UTR Reference Number *
                  </label>
                  {paymentApp && (
                    <span className="text-[11px] font-mono text-[#645D54] tabular-nums">
                      {utrRef.length}/{activeRule.maxLength}
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  required
                  disabled={!paymentApp}
                  inputMode={activeRule.inputMode}
                  maxLength={activeRule.maxLength}
                  value={utrRef}
                  onChange={(e) => {
                    const sanitized = activeRule.sanitize(e.target.value);
                    setUtrRef(sanitized);
                    if (paymentError) setPaymentError('');
                  }}
                  placeholder={paymentApp ? activeRule.placeholder : 'Select a UPI app above first'}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#E5DFD3] bg-[#FAF9F6] disabled:bg-[#F2EFE9] disabled:text-[#968E83] focus:border-[#6E1D27] focus:outline-none"
                />
                {paymentApp && (
                  <p
                    className={`text-[11px] mt-1 ${
                      utrCheck && !utrCheck.valid
                        ? 'text-[#6E1D27]'
                        : utrCheck?.valid
                        ? 'text-[#1D5B47]'
                        : 'text-[#645D54]'
                    }`}
                  >
                    {utrCheck
                      ? utrCheck.valid
                        ? `Valid ${activeRule.label} reference format.`
                        : utrCheck.message
                      : activeRule.hint}
                  </p>
                )}
              </div>

              {paymentError && (
                <p className="text-xs text-[#6E1D27] font-medium">{paymentError}</p>
              )}

              <p className="text-[11px] text-[#645D54]">
                After completing payment, click Confirm Order below. You may also share your screenshot on Instagram DM ({cms.instagramHandle}) or WhatsApp ({cms.contactPhone}).
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={placing}
            onClick={() => void handlePlaceOrder()}
            className="w-full py-3.5 bg-[#6E1D27] text-white text-sm font-medium hover:bg-[#58161E] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {!user
              ? 'Sign in to Confirm Order'
              : placing
              ? 'Confirming Order...'
              : `Confirm Order After Paying · ${formatINR(cartTotal)}`}
          </button>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5">
          <div className="bg-white border border-[#E5DFD3] p-6 space-y-4">
            <h2 className="font-display text-2xl text-[#171513]">Bill Summary</h2>
            <div className="text-xs text-[#645D54] space-y-1 pb-4 border-b border-[#E5DFD3]">
              <p className="font-medium text-[#171513]">{checkoutDraft.customerName || 'Delivery details pending'}</p>
              <p>{checkoutDraft.shippingAddress}</p>
              <p>
                {[
                  checkoutDraft.city,
                  checkoutDraft.district && checkoutDraft.district !== checkoutDraft.city
                    ? `${checkoutDraft.district} Dist.`
                    : '',
                  checkoutDraft.state,
                  checkoutDraft.postalCode,
                ]
                  .filter(Boolean)
                  .join(', ')}
              </p>
              <p>{formatIndianPhone(checkoutDraft.customerPhone)}</p>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-[#645D54]">
                <span>Subtotal ({cart.reduce((s, i) => s + i.quantity, 0)} items)</span>
                <span className="tabular-nums">{formatINR(cartSubtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#6E1D27]">
                  <span>Discount{appliedPromo?.code ? ` (${appliedPromo.code})` : ''}</span>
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
                    : `Calculated from ${shippingQuote.originLabel}`}
                </p>
              </div>
              <div className="flex justify-between font-semibold text-base text-[#171513] pt-3 border-t border-[#E5DFD3]">
                <span>Total Payable (UPI)</span>
                <span className="tabular-nums">{formatINR(cartTotal)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
