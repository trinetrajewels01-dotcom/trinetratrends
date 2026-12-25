import React, { useState } from 'react';
import { CheckCircle2, CreditCard, Instagram, Landmark, QrCode, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { createOrder } from '../firebase/storeService';
import type { PaymentMethod } from '../types/store';
import { formatINR, generateOrderNumber } from '../utils/format';

export const PaymentPage: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    discountAmount,
    appliedPromo,
    shippingFee,
    taxAmount,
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

  const [method, setMethod] = useState<PaymentMethod>(cms.paymentCodEnabled ? 'cod' : 'gateway_pending');
  const [placing, setPlacing] = useState(false);

  if (lastOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E5DFD3] p-8 sm:p-10 text-center space-y-5">
          <CheckCircle2 className="w-12 h-12 text-[#6E1D27] mx-auto" strokeWidth={1.5} />
          <div>
            <p className="text-xs uppercase tracking-widest text-[#9E7C43] mb-1">Order Confirmed</p>
            <h1 className="font-display text-4xl text-[#171513]">Thank you, {lastOrder.customerName}</h1>
          </div>
          <p className="text-sm text-[#645D54] leading-relaxed">
            Your order <span className="font-semibold text-[#171513] tabular-nums">{lastOrder.orderNumber}</span> has been received and is preparing for studio verification.
            {lastOrder.paymentStatus === 'pending_gateway'
              ? ' Payment gateway is pending integration — Falguni Sharma’s team will share your payment link shortly.'
              : ' Selected payment method: Cash on Delivery (COD).'}
          </p>

          <div className="border-y border-[#E5DFD3] py-4 text-left text-xs space-y-1.5 text-[#645D54]">
            <div className="flex justify-between">
              <span>Invoice Reference</span>
              <span className="font-mono text-[#171513]">{lastOrder.invoiceNumber}</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery Address</span>
              <span className="text-[#171513] text-right max-w-[60%]">
                {lastOrder.shippingAddress}, {lastOrder.city} {lastOrder.postalCode}
              </span>
            </div>
            <div className="flex justify-between font-semibold text-[#171513] pt-2 border-t border-[#E5DFD3]">
              <span>Order Total</span>
              <span className="tabular-nums">{formatINR(lastOrder.total)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate({ name: 'track-order', orderNumber: lastOrder.orderNumber })}
              className="px-6 py-2.5 bg-[#6E1D27] text-white text-sm font-medium hover:bg-[#58161E] cursor-pointer"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-6 py-2.5 border border-[#171513] text-[#171513] text-sm font-medium hover:bg-[#171513] hover:text-white cursor-pointer"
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
              <span>DM Studio</span>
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
    if (!checkoutDraft.customerName || !checkoutDraft.shippingAddress) {
      navigate({ name: 'checkout' });
      return;
    }
    setPlacing(true);
    try {
      const orderNum = generateOrderNumber();
      const created = await createOrder({
        orderNumber: orderNum,
        invoiceNumber: `INV-${orderNum.replace('TT-', '')}`,
        userId: user.uid,
        customerName: checkoutDraft.customerName,
        customerEmail: checkoutDraft.customerEmail || user.email || '',
        customerPhone: checkoutDraft.customerPhone,
        shippingAddress: checkoutDraft.shippingAddress,
        city: checkoutDraft.city,
        state: checkoutDraft.state,
        postalCode: checkoutDraft.postalCode,
        notifyContact: checkoutDraft.notifyContact,
        specialRequests: checkoutDraft.specialRequests,
        items: cart.map((c) => ({
          productId: c.productId,
          title: c.title,
          sku: c.sku,
          price: c.price,
          quantity: c.quantity,
          image: c.image,
          variantLabel: c.variantLabel,
        })),
        subtotal: cartSubtotal,
        discountCode: appliedPromo?.code || '',
        discountAmount,
        shippingFee,
        taxAmount,
        total: cartTotal,
        paymentMethod: method,
        paymentStatus: method === 'cod' ? 'cod_pending' : 'pending_gateway',
      });
      setLastOrder(created);
      clearCart();
      showToast(`Order ${created.orderNumber} confirmed.`);
    } catch {
      showToast('Unable to place order right now. Please try again.');
    } finally {
      setPlacing(false);
    }
  };

  const options: { id: PaymentMethod; title: string; subtitle: string; icon: React.ReactNode; note?: string }[] = [
    {
      id: 'cod',
      title: 'Cash on Delivery (COD)',
      subtitle: 'Pay in cash or UPI upon delivery of your order.',
      icon: <Truck className="w-5 h-5 text-[#6E1D27]" />,
    },
    {
      id: 'upi',
      title: 'UPI QR / Instant App (Gateway Pending)',
      subtitle: 'Razorpay / Cashfree UPI integration will be activated here.',
      icon: <QrCode className="w-5 h-5 text-[#9E7C43]" />,
      note: 'Reserves your order now; no charge occurs on this screen. Our studio will send a verified UPI link.',
    },
    {
      id: 'card',
      title: 'Credit / Debit Card (Gateway Pending)',
      subtitle: 'Card checkout form activates automatically once gateway keys are connected.',
      icon: <CreditCard className="w-5 h-5 text-[#9E7C43]" />,
      note: 'For your security, card numbers are never collected prior to live gateway activation.',
    },
    {
      id: 'gateway_pending',
      title: 'Reserve Order & Pay via Invoice Link',
      subtitle: 'Confirm stock today and complete payment via direct studio link.',
      icon: <Landmark className="w-5 h-5 text-[#645D54]" />,
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-6 border-b border-[#E5DFD3] mb-10 flex items-baseline justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#9E7C43] mb-1">Step 2 of 2</p>
          <h1 className="font-display text-4xl text-[#171513]">Payment</h1>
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
        <div className="lg:col-span-7 space-y-5">
          <div className="p-4 bg-[#F2EFE9] border border-[#E5DFD3] text-xs text-[#171513] leading-relaxed">
            <p className="font-semibold mb-1">Payment Gateway Notice</p>
            <p className="text-[#645D54]">{cms.paymentGatewayNote}</p>
          </div>

          <div className="space-y-3">
            {options.map((opt) => {
              const selected = method === opt.id;
              return (
                <div
                  key={opt.id}
                  onClick={() => setMethod(opt.id)}
                  className={`p-5 border bg-white cursor-pointer transition-colors ${
                    selected ? 'border-[#6E1D27]' : 'border-[#E5DFD3] hover:border-[#171513]/40'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <input
                      type="radio"
                      checked={selected}
                      onChange={() => setMethod(opt.id)}
                      className="mt-1 accent-[#6E1D27]"
                      aria-label={opt.title}
                    />
                    <div className="shrink-0 mt-0.5">{opt.icon}</div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-[#171513]">{opt.title}</p>
                      <p className="text-xs text-[#645D54] mt-0.5">{opt.subtitle}</p>
                      {selected && opt.note && (
                        <p className="text-xs text-[#6E1D27] mt-3 pt-3 border-t border-[#E5DFD3]">
                          {opt.note}
                        </p>
                      )}
                      {selected && opt.id === 'upi' && (
                        <div className="mt-4 p-4 border border-dashed border-[#C8BFA9] bg-[#FAF9F6] flex items-center gap-4">
                          <div className="w-16 h-16 border border-[#E5DFD3] bg-white flex items-center justify-center shrink-0">
                            <QrCode className="w-10 h-10 text-[#171513]/40" />
                          </div>
                          <div className="text-xs text-[#645D54]">
                            <p className="font-medium text-[#171513]">UPI QR Slot Ready</p>
                            <p className="mt-0.5">Live dynamic QR will appear here once Razorpay or Cashfree is enabled.</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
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
              : `Confirm Order · ${formatINR(cartTotal)}`}
          </button>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5">
          <div className="bg-white border border-[#E5DFD3] p-6 space-y-4">
            <h2 className="font-display text-2xl text-[#171513]">Payment Summary</h2>
            <div className="text-xs text-[#645D54] space-y-1 pb-4 border-b border-[#E5DFD3]">
              <p className="font-medium text-[#171513]">{checkoutDraft.customerName || 'Delivery details pending'}</p>
              <p>{checkoutDraft.shippingAddress}</p>
              <p>{[checkoutDraft.city, checkoutDraft.state, checkoutDraft.postalCode].filter(Boolean).join(', ')}</p>
              <p>{checkoutDraft.customerPhone}</p>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-[#645D54]">
                <span>Subtotal ({cart.reduce((s, i) => s + i.quantity, 0)} items)</span>
                <span className="tabular-nums">{formatINR(cartSubtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#6E1D27]">
                  <span>Discount</span>
                  <span className="tabular-nums">−{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#645D54]">
                <span>Shipping</span>
                <span className="tabular-nums">{shippingFee === 0 ? 'Free' : formatINR(shippingFee)}</span>
              </div>
              <div className="flex justify-between text-[#645D54]">
                <span>GST ({cms.taxRatePercent}%)</span>
                <span className="tabular-nums">{formatINR(taxAmount)}</span>
              </div>
              <div className="flex justify-between font-semibold text-base text-[#171513] pt-3 border-t border-[#E5DFD3]">
                <span>Total</span>
                <span className="tabular-nums">{formatINR(cartTotal)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
