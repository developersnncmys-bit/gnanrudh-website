import type { Metadata } from 'next';
import { Suspense } from 'react';
import PaymentSuccessView from '@/components/payment/PaymentSuccessView';

// F17: per-visitor payment confirmation. Noindex so the thank-you URL
// never ends up in Google's index with a stranger's order id.
export const metadata: Metadata = {
  title: 'Payment Successful',
  description: 'Your payment has been received. Redirecting to your order confirmation.',
  robots: { index: false, follow: true },
};

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ivory" />}>
      <PaymentSuccessView />
    </Suspense>
  );
}
