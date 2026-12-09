import type { Metadata } from 'next';
import { Suspense } from 'react';
import OrderTrackerView from '@/components/order/OrderTrackerView';

export const metadata: Metadata = {
  title: 'Track Order',
  description: 'Live status for your order — placed, paid, shipped, delivered.',
  robots: { index: false, follow: true },
};

export default async function TrackOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="min-h-screen bg-bone/40" />}>
      <OrderTrackerView id={id} />
    </Suspense>
  );
}
