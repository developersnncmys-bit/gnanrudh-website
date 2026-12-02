'use client';

import { useState } from 'react';
import { useLiveHomeBanners } from '@/lib/catalog';

// Admin-controlled brand story block on the home page. The background
// image lives on the `story` HomeBanner slot (Admin → Storefront pages →
// "Homepage story block"). When no image is uploaded, the block falls
// back to the flat cream background so the section is never visually
// broken on a fresh DB.
export default function BrandSeoBlock() {
  const [expanded, setExpanded] = useState(false);
  const { banners } = useLiveHomeBanners();
  const bg = banners.story?.image || '';
  const heading = banners.story?.title
    || 'House Of GnanRudh — Buy Handloom Silk Sarees & Heirloom Weaves Online in India';

  return (
    <section
      className="relative border-t border-ink/10 overflow-hidden"
      style={bg ? { backgroundImage: `url(${bg})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
    >
      {/* Readability scrim — dark gradient from the RIGHT edge fading out to
          the left so the text column on the right reads cleanly over any
          photograph while the left side of the image stays visible. When
          no banner image is set the whole section just uses the plain cream
          background and no scrim is rendered. */}
      {bg ? (
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-l from-black/70 via-black/45 to-transparent"
        />
      ) : null}
      {!bg ? <div aria-hidden className="absolute inset-0 bg-bone" /> : null}

      <div className="relative max-w-[1720px] mx-auto px-6 lg:px-10 py-14 md:py-20">
        <div className="max-w-xl md:max-w-2xl ml-auto">
          <h1
            className={`font-display text-xl md:text-2xl font-semibold leading-tight mb-5 ${
              bg ? 'text-ivory' : 'text-ink'
            }`}
          >
            {heading}
          </h1>

          <div
            className={`text-sm md:text-[0.95rem] leading-relaxed space-y-4 ${
              bg ? 'text-ivory/85' : 'text-ink/75'
            } ${expanded ? '' : 'line-clamp-3 md:line-clamp-2'}`}
          >
            <p>
              Rooted in the weaving villages of South and North India, House Of GnanRudh is a
              curated house of hand-woven silk sarees — Kanjeevaram from
              Kanchipuram, Banarasi from Varanasi, Mysore Silk from Mysuru,
              Mangalagiri from Andhra Pradesh, Pochampally and Gadwal from
              Telangana, Patola from Patan, and contemporary Fancy &amp; Mixed Pattu
              drapes for the modern wardrobe. Each saree is designer-quality,
              hand-finished, and chosen for its loom, its weave story, and the
              artisan behind it.
            </p>
            <p>
              Our atelier works directly with master weavers to bring you heirloom
              pieces — pure zari borders, traditional motifs, and the honest
              irregularities that mark a true handloom. Whether you&apos;re shopping
              for a bridal Kanjeevaram, a festive Banarasi, an everyday Mangalagiri
              cotton-silk, or a statement Patola ikat, every drape in our
              collection is built to be worn for a lifetime and passed down with
              pride.
            </p>
            <p>
              We ship across India with free, insured delivery and offer secure
              worldwide shipping to over 40 countries. Every parcel is tracked
              and signed for, with easy returns, authenticated zari, and a
              dedicated concierge for bridal consultations and bespoke
              commissions. From a quiet Mysore silk for a morning puja to a
              heavy Kanjeevaram for the mandap, House Of GnanRudh is where India&apos;s weaving
              traditions meet the way you live today.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className={`mt-4 text-sm font-semibold transition-colors ${
              bg ? 'text-ivory hover:text-gold' : 'text-ink hover:text-maroon'
            }`}
            aria-expanded={expanded}
          >
            {expanded ? 'Read Less' : 'Read More...'}
          </button>
        </div>
      </div>
    </section>
  );
}
