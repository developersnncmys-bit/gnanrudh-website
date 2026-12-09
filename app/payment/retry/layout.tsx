import type { Metadata } from 'next';

// F17: payment retry is a per-visitor page tied to a failed Razorpay
// attempt. Noindex so the URL never ends up in search results.
export const metadata: Metadata = {
  title: 'Retry Payment',
  robots: { index: false, follow: true },
};

export default function PaymentRetryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
