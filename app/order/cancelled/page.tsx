import type { Metadata } from 'next';
import { Suspense } from 'react';
import OrderCancelledView from '@/components/order/OrderCancelledView';

export const metadata: Metadata = {
  title: 'Order Cancelled',
  description:
    'Your order has been cancelled. Any payment will be refunded to the original payment method within 5–7 working days.',
  robots: { index: false, follow: true },
};

export default function OrderCancelledPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ivory" />}>
      <OrderCancelledView />
    </Suspense>
  );
}
