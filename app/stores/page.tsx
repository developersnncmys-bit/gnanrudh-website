import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { PiStorefront, PiPhone, PiClock, PiMapPin } from 'react-icons/pi';
import { LuArrowUpRight } from 'react-icons/lu';

export const metadata: Metadata = {
  title: 'Saree Shop in Nellore, Magunta Layout',
  description:
    'Visit House of GnanRudh, Sreeman Enclave, Magunta Layout, Nellore. Silk and handloom sarees, bridal suite and private viewings. Open daily.',
  alternates: { canonical: '/stores' },
};

// Store roster. Keep metadata flat so the per-card renderer stays simple.
// When a new branch opens, just push an entry onto the array.
type Store = {
  id: string;
  city: string;
  name: string;
  tagline: string;
  image: string;
  address: string;
  phone: string;
  hours: string;
  tier: string;
  mapsQuery: string;
  // Optional overrides for the embedded map + "Get Directions" link.
  // When a store has a canonical Google Maps place (CID / Place ID), its
  // embed and click URLs are pinned exactly to the business rather than
  // being approximated from the address string. Fall back to the derived
  // URLs when these aren't set.
  embedSrc?: string;
  placeUrl?: string;
};

// Fallback store roster. Each field is independently overridden by the
// admin's Settings → Store when the public settings endpoint returns a
// non-empty value — so a store with only a phone set still shows the
// admin phone but keeps the sample address below until that's set too.
const FALLBACK_STORE: Store = {
  id: 'nellore',
  city: 'Nellore',
  name: 'House of GnanRudh — Nellore',
  tagline: 'Our flagship atelier',
  image: '/homebanner/store.png',
  // F04 (NNC/DEV/HGR/081226): real address from the Google Business
  // Profile. Replaces the "Shop No. 12 · Trunk Road · 524001"
  // placeholder the SEO crawl picked up when the public
  // /settings/store call hadn't resolved.
  address: '1st Floor, Sreeman Enclave, Opp Varamahalakshmi, Above Coffee Day, Magunta Layout, Nellore, Andhra Pradesh 524003',
  phone: '+91 81063 91919',
  hours: 'Mon – Sat · 10:00 AM – 9:00 PM  ·  Sun · 11:00 AM – 8:00 PM',
  tier: 'Flagship · Bridal Suite · Heirloom Collection',
  mapsQuery: 'Sreeman+Enclave+Magunta+Layout+Nellore+524003',
  // Pinned to the real HOUSE OF GNANRUDH Google Maps listing (FTID
  // 0x3a4c9376e8c56845:0xa3c4a043fe7049a7, CID 11800733137509566887)
  // so the embedded map lands on the business pin itself instead of
  // Google's best-guess for the address string.
  embedSrc: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3863.5674690866836!2d79.8856824!3d14.452072699999999!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a4c9376e8c56845%3A0xa3c4a043fe7049a7!2sHOUSE%20OF%20GNANRUDH!5e0!3m2!1sen!2sin!4v1796117608133!5m2!1sen!2sin',
  placeUrl: 'https://www.google.com/maps?cid=11800733137509566887&g_mp=CiVnb29nbGUubWFwcy5wbGFjZXMudjEuUGxhY2VzLkdldFBsYWNlEAMYASAF',
};

// Server-side fetch of the admin's boutique settings. Public endpoint, no
// auth. Short revalidate so admin edits land on the next pageview within
// a minute without a redeploy; still cached between requests so the
// backend isn't hit on every visit. Failure falls back to the sample
// values above so the page always renders something coherent.
async function loadStores(): Promise<Store[]> {
  const base = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
  try {
    const res = await fetch(`${base.replace(/\/$/, '')}/api/public/settings/store`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return [FALLBACK_STORE];
    const s = (await res.json()) as { name?: string; address?: string; phone?: string };
    // Collapse multiline address to single-line for the stores card; the
    // card renders it on one line with the city under the heading.
    const address = (s.address || '').trim().replace(/\n+/g, ', ');
    return [{
      ...FALLBACK_STORE,
      name: s.name ? `${s.name} — ${FALLBACK_STORE.city}` : FALLBACK_STORE.name,
      address: address || FALLBACK_STORE.address,
      phone: s.phone || FALLBACK_STORE.phone,
      mapsQuery: address ? encodeURIComponent(address).replace(/%20/g, '+') : FALLBACK_STORE.mapsQuery,
    }];
  } catch {
    return [FALLBACK_STORE];
  }
}

export default async function StoresPage() {
  const STORES = await loadStores();
  return (
    <main className="bg-white text-ink">
      {/* Page header — editorial, no photograph. */}
      <section className="bg-ivory border-b border-gold-deep/15">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-12 md:py-16 text-center">
          <div className="text-[0.65rem] font-semibold tracking-[0.35em] uppercase text-gold-deep mb-3">
            Visit us
          </div>
          <h1 className="font-display text-4xl md:text-5xl lg:text-[3.25rem] text-ink leading-[1.05]">
            Our Stores
          </h1>
          <p className="mt-4 max-w-xl mx-auto text-sm md:text-base text-ink/65 leading-relaxed">
            Walk through our aisles of hand-woven silks, meet the drape in
            person, and let our studio help you pick the one that chooses you.
          </p>
        </div>
      </section>

      {/* Store list — alternating layout; each store is a self-contained
          card with photograph, meta, and an embedded map. */}
      <section className="max-w-[1400px] mx-auto px-6 lg:px-10 py-14 md:py-16">
        <div className="flex flex-col gap-16 md:gap-20">
          {STORES.map((s, i) => (
            <StoreBlock key={s.id} store={s} index={i} />
          ))}
        </div>
      </section>

      {/* Closing CTA — appointment nudge. */}
      <section className="bg-ivory border-t border-gold-deep/15">
        <div className="max-w-[900px] mx-auto px-6 lg:px-10 py-14 md:py-16 text-center">
          <div className="text-[0.65rem] font-semibold tracking-[0.35em] uppercase text-gold-deep mb-3">
            Private viewing
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-ink leading-tight mb-3 tracking-tight">
            Book an unhurried hour with our studio
          </h2>
          <p className="text-sm md:text-base text-ink/65 leading-relaxed mb-6 max-w-lg mx-auto">
            Tell us the occasion. We'll set aside pieces from the vault, pour
            you a cup of filter coffee, and walk you through the drapes at
            your pace.
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 bg-ink text-white px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] hover:bg-black transition-colors"
          >
            Request appointment
            <LuArrowUpRight size={14} strokeWidth={2} aria-hidden />
          </Link>
        </div>
      </section>
    </main>
  );
}

function StoreBlock({ store, index }: { store: Store; index: number }) {
  // Alternate image ↔ info side on desktop so the roster reads as a
  // scroll of varied compositions instead of a single rigid grid.
  const flip = index % 2 === 1;
  // Prefer the store's pinned embed + place URL when set (accurate pin on
  // the real business). Fall back to query-string URLs built from the
  // address so stores without a canonical Maps listing still render.
  const mapSrc = store.embedSrc || `https://www.google.com/maps?q=${store.mapsQuery}&output=embed`;
  const dirUrl = store.placeUrl || `https://www.google.com/maps/dir/?api=1&destination=${store.mapsQuery}`;

  return (
    <article className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-stretch">
      {/* Left (or right on flip): hero photo */}
      <div
        className={`relative w-full aspect-[4/3] lg:aspect-auto overflow-hidden bg-bone ${
          flip ? 'lg:order-2' : ''
        }`}
      >
        <Image
          src={store.image}
          alt={`${store.name} storefront`}
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/70 via-ink/30 to-transparent px-6 py-5 text-white">
          <div className="text-[0.6rem] font-semibold tracking-[0.3em] uppercase text-gold-soft mb-1">
            {store.tagline}
          </div>
          <div className="font-display text-2xl md:text-[1.75rem] leading-tight">
            {store.city}
          </div>
        </div>
      </div>

      {/* Info + map column */}
      <div className="flex flex-col">
        <div className="text-[0.6rem] font-semibold tracking-[0.3em] uppercase text-gold-deep mb-2">
          Store details
        </div>
        <h3 className="text-2xl md:text-[1.9rem] font-extrabold text-ink leading-tight mb-5 tracking-tight">
          {store.name}
        </h3>

        <dl className="space-y-4 text-sm text-ink mb-5">
          <MetaRow icon={<PiMapPin size={18} aria-hidden />} label="Address">
            {store.address}
          </MetaRow>
          <MetaRow icon={<PiPhone size={18} aria-hidden />} label="Phone">
            <a
              href={`tel:${store.phone.replace(/\s+/g, '')}`}
              className="hover:text-gold-deep transition-colors"
            >
              {store.phone}
            </a>
          </MetaRow>
          <MetaRow icon={<PiClock size={18} aria-hidden />} label="Hours">
            {store.hours}
          </MetaRow>
          <MetaRow icon={<PiStorefront size={18} aria-hidden />} label="Format">
            {store.tier}
          </MetaRow>
        </dl>

        {/* Embedded map */}
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-bone border border-ink/10 mb-5">
          <iframe
            src={mapSrc}
            width="100%"
            height="100%"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title={`Map to ${store.name}`}
            className="absolute inset-0 w-full h-full border-0"
          />
        </div>

        {/* Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <a
            href={dirUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 border border-ink text-ink py-3 text-[0.7rem] font-semibold uppercase tracking-[0.14em] hover:bg-ink hover:text-white transition-colors"
          >
            Get Directions
            <LuArrowUpRight size={12} strokeWidth={2.2} aria-hidden />
          </a>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center border border-ink text-ink py-3 text-[0.7rem] font-semibold uppercase tracking-[0.14em] hover:bg-ink hover:text-white transition-colors"
          >
            Book Appointment
          </Link>
          <Link
            href="/shop"
            className="inline-flex items-center justify-center bg-ink text-white py-3 text-[0.7rem] font-semibold uppercase tracking-[0.14em] hover:bg-black transition-colors"
          >
            View Collection
          </Link>
        </div>
      </div>
    </article>
  );
}

function MetaRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="text-gold-deep shrink-0 mt-0.5" aria-hidden>
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-[0.65rem] font-bold tracking-[0.22em] uppercase text-ink/60 mb-1">
          {label}
        </dt>
        <dd className="text-[0.95rem] font-semibold text-ink leading-relaxed">{children}</dd>
      </div>
    </div>
  );
}
