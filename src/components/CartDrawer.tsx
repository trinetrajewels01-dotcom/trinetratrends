import React, { useState } from 'react';
import { Minus, Plus, Trash2, X, Tag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/format';
import { SmartImage } from './SmartImage';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    cartSubtotal,
    appliedPromo,
    promoError,
    applyPromoCode,
    clearPromo,
    discountAmount,
    shippingFee,
    shippingQuote,
    freeDeliveryThreshold,
    cartTotal,
    navigate,
  } = useStore();

  const [promoInput, setPromoInput] = useState('');

  if (!cartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={() => setCartOpen(false)}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-md bg-[#FAF9F6] border-l border-[#E5DFD3] h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E5DFD3] flex items-center justify-between">
          <h2 className="font-display text-2xl font-medium text-[#171513]">Your Bag</h2>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close bag"
            className="p-1.5 text-[#645D54] hover:text-[#171513] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Delivery Progress Notice */}
        {cart.length > 0 && (() => {
          const effectiveSubtotal = Math.max(0, cartSubtotal - discountAmount);
          const remaining = Math.max(0, freeDeliveryThreshold - effectiveSubtotal);
          const progress = Math.min(100, Math.round((effectiveSubtotal / freeDeliveryThreshold) * 100));
          return (
            <div className="px-6 py-3 bg-[#F2EFE9] border-b border-[#E5DFD3] space-y-1.5">
              <p className="text-xs text-[#171513]">
                {shippingQuote.isFree
                  ? shippingQuote.reason === 'promo'
                    ? 'Free delivery promo applied to your order!'
                    : `Congratulations! You unlocked free delivery (₹${freeDeliveryThreshold}+).`
                  : `Add ${formatINR(remaining)} more for free delivery at ${formatINR(freeDeliveryThreshold)}.`}
              </p>
              {!shippingQuote.isFree && (
                <div className="w-full h-1 bg-[#E5DFD3] overflow-hidden">
                  <div className="h-full bg-[#6E1D27] transition-all duration-300" style={{ width: `${progress}%` }} />
                </div>
              )}
            </div>
          );
        })()}

        {/* Line Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <p className="font-display text-2xl text-[#171513] mb-2">Your bag is empty</p>
              <p className="text-sm text-[#645D54] mb-6 max-w-xs">
                Explore handcrafted jewellery, customised wedding thalis, and bridal choodi packs.
              </p>
              <button
                type="button"
                onClick={() => navigate({ name: 'products' })}
                className="px-6 py-2.5 bg-[#6E1D27] text-white text-sm font-medium hover:bg-[#58161E] transition-colors cursor-pointer"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E5DFD3]">
              {cart.map((item) => (
                <li key={item.key} className="py-4 flex gap-4">
                  <SmartImage
                    src={item.image}
                    alt={item.title}
                    containerClassName="w-20 h-20 shrink-0 bg-[#F2EFE9] overflow-hidden"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => navigate({ name: 'product', id: item.productId })}
                        className="text-sm font-medium text-[#171513] hover:text-[#6E1D27] text-left truncate cursor-pointer"
                      >
                        {item.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        aria-label={`Remove ${item.title}`}
                        className="text-[#968E83] hover:text-[#6E1D27] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {item.variantLabel && (
                      <p className="text-xs text-[#645D54] mt-0.5">{item.variantLabel}</p>
                    )}
                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#E5DFD3] bg-white">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="w-7 h-7 flex items-center justify-center text-[#171513] hover:bg-[#F2EFE9] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center text-xs tabular-nums font-medium">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="w-7 h-7 flex items-center justify-center text-[#171513] hover:bg-[#F2EFE9] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-sm font-medium tabular-nums text-[#171513]">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Summary & Promo */}
        {cart.length > 0 && (
          <div className="p-6 border-t border-[#E5DFD3] bg-white space-y-4">
            {/* Promo Code */}
            <div>
              {appliedPromo ? (
                <div className="flex items-center justify-between text-xs bg-[#F2EFE9] px-3 py-2 border border-[#E5DFD3]">
                  <span className="flex items-center gap-1.5 text-[#171513] font-medium">
                    <Tag className="w-3.5 h-3.5 text-[#6E1D27]" />
                    <span>Code {appliedPromo.code} applied</span>
                  </span>
                  <button
                    type="button"
                    onClick={clearPromo}
                    className="text-[#6E1D27] hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (applyPromoCode(promoInput)) setPromoInput('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Enter promo code"
                    className="flex-1 px-3 py-2 text-xs border border-[#E5DFD3] bg-[#FAF9F6] text-[#171513] focus:outline-none focus:border-[#6E1D27]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium border border-[#171513] text-[#171513] hover:bg-[#171513] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Apply
                  </button>
                </form>
              )}
              {promoError && <p className="text-xs text-[#6E1D27] mt-1">{promoError}</p>}
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#645D54]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatINR(cartSubtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#6E1D27]">
                  <span>Discount</span>
                  <span className="tabular-nums">−{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#645D54]">
                <span>
                  Delivery
                  {!shippingQuote.isFree && shippingQuote.reason === 'estimate' ? ' (est.)' : ''}
                </span>
                <span className="tabular-nums">{shippingFee === 0 ? 'Free' : formatINR(shippingFee)}</span>
              </div>
              <div className="flex justify-between font-semibold text-[#171513] pt-2 border-t border-[#E5DFD3] text-base">
                <span>Total</span>
                <span className="tabular-nums">{formatINR(cartTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate({ name: 'checkout' })}
              className="w-full py-3 bg-[#6E1D27] text-[#FAF9F6] text-sm font-medium hover:bg-[#58161E] transition-colors cursor-pointer"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
