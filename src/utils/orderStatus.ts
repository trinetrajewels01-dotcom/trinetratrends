import type { OrderStatus, PaymentStatus } from '../types/store';

export const ORDER_STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: 'order_received', label: 'Order Received' },
  { value: 'payment_under_review', label: 'Payment Under Review' },
  { value: 'payment_confirmed', label: 'Payment Confirmed' },
  { value: 'payment_not_received', label: 'Payment Not Received' },
  { value: 'partial_payment_refunded', label: 'Partial Payment Received (Amount Refunded)' },
  { value: 'ready_for_dispatch', label: 'Order Ready for Dispatch' },
  { value: 'shipping', label: 'Shipping' },
  { value: 'arrived_at_city', label: 'Arrived at Your City' },
  { value: 'arriving_today', label: 'Arriving Today' },
  { value: 'order_completed', label: 'Order Completed' },
  { value: 'order_refunded', label: 'Order Refunded' },
  { value: 'cancelled', label: 'Order Cancelled' },
];

export const PAYMENT_STATUS_OPTIONS: { value: PaymentStatus; label: string }[] = [
  { value: 'under_review', label: 'Under Review' },
  { value: 'payment_confirmed', label: 'Payment Confirmed' },
  { value: 'payment_not_received', label: 'Payment Not Received' },
  { value: 'partial_payment_refunded', label: 'Partial Payment Received (Amount Refunded)' },
  { value: 'refunded', label: 'Refunded' },
];

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: 'Order Received',
  order_received: 'Order Received',
  payment_under_review: 'Payment Under Review',
  payment_confirmed: 'Payment Confirmed',
  payment_not_received: 'Payment Not Received',
  partial_payment_refunded: 'Partial Payment Received (Amount Refunded)',
  packed: 'Order Ready for Dispatch',
  ready_for_dispatch: 'Order Ready for Dispatch',
  shipped: 'Shipping',
  shipping: 'Shipping',
  arrived_at_city: 'Arrived at Your City',
  arriving_today: 'Arriving Today',
  delivered: 'Order Completed',
  order_completed: 'Order Completed',
  order_refunded: 'Order Refunded',
  cancelled: 'Order Cancelled',
  return_requested: 'Return Requested',
  returned: 'Order Refunded',
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  under_review: 'Under Review',
  pending_gateway: 'Under Review',
  cod_pending: 'Under Review',
  payment_confirmed: 'Payment Confirmed',
  paid: 'Payment Confirmed',
  payment_not_received: 'Payment Not Received',
  partial_payment_refunded: 'Partial Payment Received (Amount Refunded)',
  refunded: 'Order Refunded',
};

export function getOrderStatusLabel(status?: string): string {
  if (!status) return 'Order Received';
  return ORDER_STATUS_LABELS[status] || status.replace(/_/g, ' ');
}

export function getPaymentStatusLabel(status?: string): string {
  if (!status) return 'Under Review';
  return PAYMENT_STATUS_LABELS[status] || status.replace(/_/g, ' ');
}

export function getPaymentStatusTone(status?: string): string {
  switch (status) {
    case 'payment_confirmed':
    case 'paid':
      return 'text-[#1D5B47] bg-[#EAF3EE] border-[#B8DAC7]';
    case 'payment_not_received':
    case 'refunded':
      return 'text-[#6E1D27] bg-[#FBF0F1] border-[#E7C2C7]';
    case 'partial_payment_refunded':
      return 'text-[#8C5B12] bg-[#FBF6EB] border-[#E6D1A3]';
    default:
      return 'text-[#6E1D27] bg-[#F2EFE9] border-[#E5DFD3]';
  }
}

export function isOrderCancellable(status?: string): boolean {
  return status === 'pending' || status === 'order_received' || status === 'payment_under_review';
}

export function isOrderReturnEligible(status?: string): boolean {
  return status === 'delivered' || status === 'order_completed';
}

export const TRACKING_MILESTONES: { key: OrderStatus; label: string; aliases: string[] }[] = [
  { key: 'order_received', label: 'Received', aliases: ['pending', 'order_received'] },
  { key: 'payment_under_review', label: 'Under Review', aliases: ['payment_under_review'] },
  { key: 'payment_confirmed', label: 'Paid', aliases: ['payment_confirmed'] },
  { key: 'ready_for_dispatch', label: 'Ready', aliases: ['packed', 'ready_for_dispatch'] },
  { key: 'shipping', label: 'Shipping', aliases: ['shipped', 'shipping'] },
  { key: 'arrived_at_city', label: 'In Your City', aliases: ['arrived_at_city'] },
  { key: 'arriving_today', label: 'Arriving Today', aliases: ['arriving_today'] },
  { key: 'order_completed', label: 'Completed', aliases: ['delivered', 'order_completed'] },
];

export function getTrackingStepIndex(status?: string): number {
  if (!status) return 0;
  return TRACKING_MILESTONES.findIndex((m) => m.aliases.includes(status));
}
