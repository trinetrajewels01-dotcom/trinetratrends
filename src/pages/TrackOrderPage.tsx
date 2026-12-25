import React, { useEffect, useState } from 'react';
import { Check, Package, Search, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { fetchUserOrders } from '../firebase/storeService';
import type { Order } from '../types/store';
import { formatDate, formatINR } from '../utils/format';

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

  const steps = ['pending', 'packed', 'shipped', 'delivered'];
  const currentIdx = found ? Math.max(0, steps.indexOf(found.status)) : -1;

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
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E5DFD3]">
            <div>
              <p className="font-mono text-base font-semibold text-[#171513]">{found.orderNumber}</p>
              <p className="text-xs text-[#645D54]">Placed on {formatDate(found.createdAt)}</p>
            </div>
            <div className="text-right tabular-nums">
              <p className="text-sm font-semibold text-[#171513]">{formatINR(found.total)}</p>
              <p className="text-xs capitalize text-[#6E1D27] font-medium">{found.status.replace('_', ' ')}</p>
            </div>
          </div>

          {/* Milestones */}
          {found.status !== 'cancelled' && found.status !== 'returned' && found.status !== 'return_requested' && (
            <div className="grid grid-cols-4 gap-2 py-2">
              {steps.map((step, i) => {
                const done = i <= currentIdx;
                return (
                  <div key={step} className="text-center">
                    <div
                      className={`w-8 h-8 mx-auto flex items-center justify-center border mb-2 ${
                        done ? 'bg-[#6E1D27] border-[#6E1D27] text-white' : 'bg-[#FAF9F6] border-[#E5DFD3] text-[#968E83]'
                      }`}
                    >
                      {i === 2 ? <Truck className="w-4 h-4" /> : i === 1 ? <Package className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                    </div>
                    <p className={`text-xs capitalize ${done ? 'text-[#171513] font-medium' : 'text-[#968E83]'}`}>
                      {step}
                    </p>
                  </div>
                );
              })}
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
