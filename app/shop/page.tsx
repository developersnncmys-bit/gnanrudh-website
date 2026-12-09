import { Suspense } from 'react';
import type { Metadata } from 'next';
import ShopView from '@/components/shop/ShopView';

// F07 + F22 + section D of NNC/DEV/HGR/081226: single canonical per
// page, "{Topic} | House of GnanRudh" title pattern (root layout
// template appends the brand). Filter / sort query strings canonicalise
// to the clean `/shop` route — those were the 22 duplicate URLs Google
// was collapsing into one empty "Shop" page.
export const metadata: Metadata = {
  title: 'Buy Sarees Online in India',
  description:
    'Browse every hand-woven saree at House of GnanRudh. Filter by weave, occasion and price. Free shipping across India.',
  alternates: { canonical: '/shop' },
};

/**
 * /shop — the catalogue.
 *
 * A single URL handles every category state via search params:
 *   ?tier=bridal | festive | everyday          (comma-separated multi)
 *   ?weave=Banarasi | Kanjivaram | ...        (comma-separated multi)
 *   ?bracket=under-5k | 5-15k | ...           (single price band)
 *   ?sale=1                                   (atelier sale)
 *   ?sort=price-asc | price-desc | name
 *   ?wishlist=1                               (wishlist mode)
 *   ?bag=1                                    (bag/cart mode)
 *
 * ShopView is a client component that uses `useSearchParams`, which requires
 * a Suspense boundary at the route entry.
 */
// Soft-launch gate for /shop lives inside ShopView (client-side). The
// site is statically exported, so reading searchParams at this server
// component isn't permitted — ShopView already has useSearchParams and
// handles the redirect-to-home for anything that isn't `?sort=new`.
export default function ShopPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ivory" />}>
      <ShopView />
    </Suspense>
  );
}
