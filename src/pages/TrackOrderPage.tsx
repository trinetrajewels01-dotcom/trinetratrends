import React, { useEffect, useState } from 'react';
import { Check, Package, Search, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { fetchUserOrders } from '../firebase/storeService';
import type { Order } from '../types/store';
import { formatDate, formatINR } from '../utils/format';
import {
  TRACKING_MILESTONES,
  getOrderStatusLabel,
  getPaymentStatusLabel,
  getPaymentStatusTone,
  getTrackingStepIndex,
} from '../utils/orderStatus';

export const TrackOrderPage: React.FC<{ initialOrderNumber?: string }> = ({ initialOrderNumber }) => {
  const { user, lastOrder, setAuthModalOpen } = useStore();
  const [queryNum, setQueryNum] = useState(initialOrderNumber || lastOrder?.orderNumber || '');
  const [orders, setOrders] = useState<Order[]>([]);
  const [found, setFound] = useState<Order | null>(lastOrder);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (user) {
      void fetchUserOrders(user.uid).then((list) => {
        setOrders(list);
        if (initialOrderNumber) {
          const match = list.find((o) => o.orderNumber.toUpperCase() === initialOrderNumber.toUpperCase());
          if (match) setFound(match);
        }
      });
    }
  }, [user, initialOrderNumber]);

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    setSearched(true);
    const cleaned = queryNum.trim().toUpperCase();
    if (lastOrder && lastOrder.orderNumber.toUpperCase() === cleaned) {
      setFound(lastOrder);
      return;
    }
    const match = orders.find((o) => o.orderNumber.toUpperCase() === cleaned);
    setFound(match || null);
  };

  const currentIdx = found ? getTrackingStepIndex(found.status) : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
      <div className="text-center mb-10">
        <p className="text-xs uppercase tracking-widest text-[#9E7C43] mb-2">Delivery Milestones</p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#171513] mb-3">Track Your Order</h1>
        <p className="text-sm text-[#645D54]">
          Enter your Trinetra Trends order number (e.g. TT-123456) to inspect fulfillment status.
        </p>
      </div>

      <form onSubmit={handleTrack} className="flex gap-2 mb-8">
        <input
          type="text"
          value={queryNum}
          onChange={(e) => setQueryNum(e.target.value)}
          placeholder="TT-123456"
          className="flex-1 px-4 py-3 text-sm border border-[#E5DFD3] bg-white focus:border-[#6E1D27] focus:outline-none font-mono"
        />
        <button
          type="submit"
          className="px-6 py-3 bg-[#171513] text-white text-sm font-medium hover:bg-[#6E1D27] transition-colors inline-flex items-center gap-2 cursor-pointer"
        >
          <Search className="w-4 h-4" />
          <span>Track</span>
        </button>
      </form>

      {!user && (
        <div className="mb-8 p-4 bg-[#F2EFE9] border border-[#E5DFD3] text-xs text-[#645D54] flex items-center justify-between gap-4">
          <span>Sign in to view all orders linked to your account.</span>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="text-[#6E1D27] font-semibold hover:underline cursor-pointer whitespace-nowrap"
          >
            Sign In
          </button>
        </div>
      )}

      {found ? (
        <div className="bg-white border border-[#E5DFD3] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E5DFD3]">
            <div>
              <p className="font-mono text-base font-semibold text-[#171513]">{found.orderNumber}</p>
              <p className="text-xs text-[#645D54]">Placed on {formatDate(found.createdAt)}</p>
            </div>
            <div className="text-right tabular-nums space-y-1">
              <p className="text-sm font-semibold text-[#171513]">{formatINR(found.total)}</p>
              <p className="text-xs text-[#6E1D27] font-medium">{getOrderStatusLabel(found.status)}</p>
              <span
                className={`inline-block px-2 py-0.5 text-[11px] font-medium border ${getPaymentStatusTone(found.paymentStatus)}`}
              >
                {getPaymentStatusLabel(found.paymentStatus)}
              </span>
            </div>
          </div>

          {/* 8-Step Milestones */}
          {currentIdx >= 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 py-2">
              {TRACKING_MILESTONES.map((step, i) => {
                const done = i <= currentIdx;
                return (
                  <div key={step.key} className="text-center">
                    <div
                      className={`w-8 h-8 mx-auto flex items-center justify-center border mb-1.5 ${
                        done ? 'bg-[#6E1D27] border-[#6E1D27] text-white' : 'bg-[#FAF9F6] border-[#E5DFD3] text-[#968E83]'
                      }`}
                    >
                      {step.key === 'shipping' || step.key === 'arrived_at_city' || step.key === 'arriving_today' ? (
                        <Truck className="w-4 h-4" />
                      ) : step.key === 'ready_for_dispatch' ? (
                        <Package className="w-4 h-4" />
                      ) : (
                        <Check className="w-4 h-4" />
                      )}
                    </div>
                    <p className={`text-[11px] leading-tight ${done ? 'text-[#171513] font-medium' : 'text-[#968E83]'}`}>
                      {step.label}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Payment Verification Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#FAF9F6] border border-[#E5DFD3] p-3.5 text-xs">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#645D54]">Payment App</p>
              <p className="font-medium text-[#171513]">{found.paymentApp || 'UPI App'}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#645D54]">Transaction / UTR #</p>
              <p className="font-mono text-[#171513] break-all">{found.paymentTransactionId || 'Pending reference'}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#645D54]">Payment Confirmation</p>
              <p className="font-medium text-[#171513]">{getPaymentStatusLabel(found.paymentStatus)}</p>
            </div>
          </div>

          {((typeof found.refundedAmount === 'number' && found.refundedAmount > 0) || found.refundTransactionDetails) && (
            <div className="bg-[#FBF6EB] border border-[#E6D1A3] p-3.5 text-xs space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C5B12]">Refund Details</p>
              {typeof found.refundedAmount === 'number' && found.refundedAmount > 0 && (
                <p className="text-[#171513]">
                  Refunded Amount: <span className="font-semibold tabular-nums">{formatINR(found.refundedAmount)}</span>
                </p>
              )}
              {found.refundTransactionDetails && (
                <p className="text-[#645D54]">
                  Transaction Details: <span className="font-mono text-[#171513]">{found.refundTransactionDetails}</span>
                </p>
              )}
            </div>
          )}

          {found.paymentStatusNote && (
            <div className="p-3 bg-[#F2EFE9] border border-[#E5DFD3] text-xs text-[#645D54]">
              <span className="font-medium text-[#171513]">Studio Update: </span>
              <span>{found.paymentStatusNote}</span>
            </div>
          )}

          {(found.courierName || found.trackingNumber) && (
            <div className="p-3 bg-[#F2EFE9] border border-[#E5DFD3] text-xs flex flex-wrap justify-between gap-2">
              <span>Courier: <strong className="text-[#171513]">{found.courierName || 'Studio Dispatch'}</strong></span>
              <span className="font-mono">AWB: {found.trackingNumber || 'Pending assignment'}</span>
            </div>
          )}

          <div className="space-y-2 pt-2 border-t border-[#E5DFD3] text-xs text-[#645D54]">
            {found.items.map((item, idx) => (
              <div key={idx} className="flex justify-between">
                <span>{item.title} × {item.quantity}</span>
                <span className="tabular-nums text-[#171513]">{formatINR(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>
        </div>
      ) : searched ? (
        <div className="border border-[#E5DFD3] bg-white p-8 text-center text-sm text-[#645D54]">
          No order found matching <span className="font-mono text-[#171513]">{queryNum}</span> in your account.
        </div>
      ) : null}
    </div>
  );
};
