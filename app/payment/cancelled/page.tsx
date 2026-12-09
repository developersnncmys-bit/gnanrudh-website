import type { Metadata } from 'next';
import { Suspense } from 'react';
import PaymentCancelledView from '@/components/payment/PaymentCancelledView';

export const metadata: Metadata = {
  title: 'Payment Cancelled',
  description:
    'Your payment was not completed. Your bag is still saved — retry with a different method or contact us for help.',
  robots: { index: false, follow: true },
};

export default function PaymentCancelledPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ivory" />}>
      <PaymentCancelledView />
    </Suspense>
  );
}
