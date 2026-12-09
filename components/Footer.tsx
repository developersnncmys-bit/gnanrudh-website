'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  FaInstagram,
  FaFacebookF,
  FaPinterestP,
  FaYoutube,
  FaWhatsapp,
  FaXTwitter,
} from 'react-icons/fa6';
import { LuMapPin, LuPhone, LuMail, LuArrowRight } from 'react-icons/lu';
import { navHref } from '@/lib/soft-launch';
import { useLiveCategories, useLiveOccasions, useLiveStoreSettings } from '@/lib/catalog';

// Fallback values used when the admin hasn't filled in Settings → Store yet
// or the public /settings/store call hasn't resolved on first paint. The
// footer picks each field independently, so a store with only a phone set
// still renders the admin's phone but keeps the sample address below until
// that's set too. `hours` isn't admin-managed yet — kept hardcoded.
// F04 (NNC/DEV/HGR/081226): fallback values match the Google Business
// Profile + the admin's Settings → Store. Used only when the live
// `/api/public/settings/store` call hasn't resolved on first paint —
// the moment the response lands, store.* overrides each field. Keeping
// the fallback real means the SEO crawl (and the first-paint HTML)
// never shows the legacy "Shop No. 12 · Trunk Road · 98765 43210"
// placeholders that drifted into the index.
const BOUTIQUE_FALLBACK = {
  address: '1st Floor, Sreeman Enclave, Opp Varamahalakshmi, Above Coffee Day, Magunta Layout\nNellore, Andhra Pradesh 524003',
  phoneLabel: '+91 81063 91919',
  email: 'care@houseofgnanrudh.com',
};

const HOURS = [
  { days: 'Monday – Saturday', time: '10:00 AM – 9:00 PM' },
  { days: 'Sunday', time: '11:00 AM – 8:00 PM' },
];

// Strip everything except + and digits so the admin can type "+91 98765
// 43210" / "+91-98765-43210" / "+91 (98765) 43210" and we still produce a
// dialable tel: URI.
const telHref = (phone: string) => `tel:${phone.replace(/[^+\d]/g, '')}`;
// WhatsApp's wa.me format expects digits only, no +. We also drop any
// leading 0 after the country code since a single admin keystroke of
// "0" before the number would otherwise produce a non-dialable link.
const waHref = (phone: string) => {
  const digits = phone.replace(/\D/g, '').replace(/^0+/, '');
  return `https://wa.me/${digits}`;
};
const mapsHref = (address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.replace(/\n/g, ', '))}`;

// Soft-launch helper — identical to a <Link>, but during the gated
// pre-launch it renders as an inert <span> with the same classes so
// the footer reads the same but nothing navigates. Flipping SOFT_LAUNCH
// restores navigation automatically.
function FooterLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  const safe = navHref(href);
  if (safe) {
    return (
      <Link href={safe} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <span className={`${className ?? ''} cursor-default`.trim()}>
      {children}
    </span>
  );
}

// Social icons. Each entry with an `href` renders as an external anchor
// that opens in a new tab; entries without an href stay decorative. The
// hrefs point at the live House of GnanRudh brand accounts — update
// here when the handles change.
const socials: { label: string; icon: React.ReactNode; href?: string }[] = [
  { label: 'Instagram', icon: <FaInstagram />, href: 'https://www.instagram.com/houseofgnanrudh' },
  { label: 'Facebook', icon: <FaFacebookF />, href: 'https://www.facebook.com/profile.php?id=61597094921169' },
  { label: 'Pinterest', icon: <FaPinterestP />, href: 'https://pin.it/6wZQ2u8bE' },
  { label: 'YouTube', icon: <FaYoutube />, href: 'https://youtube.com/@houseofgnanrudh' },
  { label: 'WhatsApp', icon: <FaWhatsapp /> },
  { label: 'X', icon: <FaXTwitter />, href: 'https://x.com/HouseOfGnanrudh' },
];

const linkCls =
  'text-sm text-ivory/70 hover:text-ivory transition-colors leading-relaxed';

function ColumnTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[0.78rem] font-bold tracking-[0.2em] uppercase text-ivory mb-5">
      {children}
    </h3>
  );
}

export default function Footer() {
  // Live-data pulls for the Shop + Weaves columns. Each falls back to an
  // empty array on first paint; the footer renders fine in that state and
  // the links appear once the fetch resolves (seen only on a hard refresh).
  const { categories: sareeCategories } = useLiveCategories({ sareeOnly: true });
  const { categories: allCategories } = useLiveCategories({ sareeOnly: false });
  const { occasions: liveOccasions } = useLiveOccasions();
  // Boutique contact details come from the admin's Settings → Store. Each
  // field falls back to the sample values above independently so a store
  // that has only filled in phone + email still shows them while keeping
  // the placeholder address until that's set too.
  const { store } = useLiveStoreSettings();
  const addressBlock = (store.address || BOUTIQUE_FALLBACK.address).trim();
  const [addressLine1, ...restAddr] = addressBlock.split('\n').map((l) => l.trim()).filter(Boolean);
  const addressLine2 = restAddr.join(', ');
  const phoneLabel = store.phone || BOUTIQUE_FALLBACK.phoneLabel;
  const email = store.email || BOUTIQUE_FALLBACK.email;
  // WhatsApp sits in the `socials` list without a baked-in href so we
  // can fill it from the live store phone here — this way the admin's
  // Settings → Store phone is the single source of truth for both the
  // "Call us" row above and the WhatsApp icon below. A missing / all
  // non-digit phone drops back to decorative (no href).
  const resolvedSocials = socials.map((s) => {
    if (s.label !== 'WhatsApp' || s.href) return s;
    const digits = phoneLabel.replace(/\D/g, '').replace(/^0+/, '');
    return digits ? { ...s, href: waHref(phoneLabel) } : s;
  });
  // Non-saree categories go under "Collections" (Cotton & Handloom,
  // Designer & Party Wear, etc.). sareeCategories handles the Weaves column
  // on its own so we don't double-list.
  const sareeIdSet = new Set(sareeCategories.map((c) => c._id));
  const collections = allCategories.filter((c) => !sareeIdSet.has(c._id));
  // Occasions are flat in the API — parent and sub rows mixed. The
  // storefront's tier/occasion landing takes the sub names, so render
  // children first (parent==non-null) and only fall back to parents when
  // children haven't been curated yet.
  const subOccasions = liveOccasions.filter((o) => o.parent);
  const topOccasions = liveOccasions.filter((o) => !o.parent);
  const footerOccasions = (subOccasions.length ? subOccasions : topOccasions).slice(0, 2);
  // Pre-built lists for the Shop column: 2 weaves + 2 occasions + 2
  // collections. Pulled first-to-last from the live arrays so the admin
  // controls which 2 surface here by reordering in the admin panel.
  const shopExtraWeaves = sareeCategories.slice(0, 2);
  const shopExtraCollections = collections.slice(0, 2);

  // Weaves column caps at 5 visible items so the footer stays compact
  // when the admin catalogues 10+ weave categories. Overflow sits behind
  // a "More" disclosure the user can expand in-place.
  const WEAVES_INITIAL = 5;
  const [weavesExpanded, setWeavesExpanded] = useState(false);
  const visibleWeaves = weavesExpanded
    ? sareeCategories
    : sareeCategories.slice(0, WEAVES_INITIAL);
  const hasHiddenWeaves = sareeCategories.length > WEAVES_INITIAL;

  return (
    <footer className="bg-maroon-deep text-ivory">
      {/* The GnanRudh Circle — centred editorial newsletter band. Reads
          as a quiet letter from the house instead of a split marketing
          banner. Gold hairline + diamond ornament top and bottom, a
          single centred column with the headline, a short note, and an
          inline subscribe form. */}
      <div className="bg-bone text-ink border-b border-ink/10">
        <div className="max-w-[720px] mx-auto px-6 md:px-10 py-16 md:py-20 text-center">
          {/* Decorative rangoli ornament — slow 360° rotation + gentle
              breathing scale. Pauses when the user prefers reduced
              motion (see globals.css). */}
          <Image
            src="/homebanner/rangoli3.png"
            alt=""
            width={120}
            height={120}
            draggable={false}
            aria-hidden
            className="newsletter-rangoli mx-auto h-10 md:h-12 w-auto select-none mb-6"
          />

          <div className="text-[0.68rem] md:text-[0.72rem] tracking-[0.35em] uppercase font-bold text-gold mb-5">
            The GnanRudh Circle
          </div>

          <h2
            className="text-3xl md:text-[2.75rem] lg:text-5xl leading-[1.05] mb-5"
            style={{
              fontFamily: 'var(--font-hero), "Italiana", Georgia, serif',
              fontWeight: 700,
              backgroundImage:
                'linear-gradient(135deg, #5A3610 0%, #8A5A1F 25%, #B07A2A 50%, #8A5A1F 75%, #5A3610 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              color: 'transparent',
            }}
          >
            Be first to see new arrivals
          </h2>

          <p className="text-sm md:text-base text-ink/70 leading-relaxed max-w-md mx-auto mb-8">
            Festive drops, trunk shows and early previews — a quiet note
            from the house, once a month, never more.
          </p>

          <form
            className="max-w-[460px] mx-auto"
            onSubmit={(e) => e.preventDefault()}
          >
            {/* Minimal inline field — hairline border on top & bottom
                only, no card. Gold focus accent. */}
            <div className="flex items-center border-y border-ink/25 focus-within:border-gold transition-colors">
              <LuMail
                size={18}
                strokeWidth={1.5}
                className="ml-1 text-ink/45 shrink-0"
                aria-hidden
              />
              <input
                type="email"
                required
                placeholder="your@email.com"
                aria-label="Email address"
                className="newsletter-input flex-1 bg-transparent px-3 py-4 font-sans text-sm font-medium text-ink placeholder:font-normal placeholder:text-ink/40 outline-none text-center"
              />
              <button
                type="submit"
                aria-label="Subscribe"
                className="group inline-flex items-center gap-2 text-ink hover:text-maroon text-[0.7rem] md:text-[0.78rem] font-bold tracking-[0.25em] uppercase pl-3 pr-1 py-4 transition-colors"
              >
                Subscribe
                <LuArrowRight
                  size={16}
                  strokeWidth={2.25}
                  aria-hidden
                  className="transition-transform group-hover:translate-x-0.5"
                />
              </button>
            </div>
            <p className="mt-4 text-[0.7rem] md:text-xs text-ink/50 italic">
              No spam. Unsubscribe any time. We&apos;ll never share your email.
            </p>
          </form>

        </div>
      </div>

      <div className="max-w-[1720px] mx-auto px-6 md:px-10 lg:px-16 pt-12 md:pt-14 pb-5">
        {/* Brand mast — logo lockup + short house description, centered
            above the link grid. Reads as the footer's "signature line"
            before the dense linkage beneath. */}
        <div className="text-center max-w-2xl mx-auto pb-10 md:pb-12 border-b border-ivory/10 mb-10 md:mb-12">
          <Image
            src="/footer-logo.png"
            alt="House Of GnanRudh"
            width={320}
            height={320}
            className="mx-auto h-28 md:h-32 lg:h-36 w-auto select-none"
            draggable={false}
          />
          <p className="mt-4 text-sm md:text-base text-ivory/70 leading-relaxed">
            A house of heirloom silk sarees. Each drape is hand-woven,
            hand-finished, and made to be passed on across generations.
            Shipped worldwide from India.
          </p>
        </div>

        {/* Link grid. Four content columns on the left, then a Client
            Care action column (Track Order / Store Locator / Contact),
            then socials & currency on the far right — Nalli pattern. */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-x-8 gap-y-10 pb-10 md:pb-12">
          <div>
            <ColumnTitle>Shop</ColumnTitle>
            <ul className="space-y-2.5">
              <li><FooterLink href="/shop" className={linkCls}>All Sarees</FooterLink></li>
              <li><FooterLink href="/shop?sort=new" className={linkCls}>New In</FooterLink></li>
              {/* Shop by weave — first 2 saree categories from the admin.
                  Linked via ?cat=<id> so an admin rename doesn't break the
                  landing (the storefront resolves cat ids live). */}
              {shopExtraWeaves.map((c) => (
                <li key={`sw-${c._id}`}>
                  <FooterLink href={`/shop?cat=${encodeURIComponent(c._id)}`} className={linkCls}>
                    {c.name}
                  </FooterLink>
                </li>
              ))}
              {/* Shop by occasion — first 2 occasions (sub-occasions
                  preferred, parent occasions as a fallback). Tier=festive
                  keeps the URL inside the isLiveTier soft-launch allow-list. */}
              {footerOccasions.map((o) => (
                <li key={`so-${o._id}`}>
                  <FooterLink
                    href={`/shop?tier=festive&occasion=${encodeURIComponent(o.name.toLowerCase())}`}
                    className={linkCls}
                  >
                    {o.name}
                  </FooterLink>
                </li>
              ))}
              {/* Collections — first 2 non-saree categories (Cotton,
                  Designer, Lehengas, etc). */}
              {shopExtraCollections.map((c) => (
                <li key={`sc-${c._id}`}>
                  <FooterLink href={`/shop?cat=${encodeURIComponent(c._id)}`} className={linkCls}>
                    {c.name}
                  </FooterLink>
                </li>
              ))}
              <li><FooterLink href="/shop?sale=1" className={linkCls}>Sale</FooterLink></li>
            </ul>
          </div>

          <div>
            <ColumnTitle>Weaves</ColumnTitle>
            <ul className="space-y-2.5">
              {/* First WEAVES_INITIAL (5) saree categories are always
                  visible; anything beyond sits behind a "More" toggle so
                  the column doesn't grow unbounded as the admin adds
                  weaves. Admin's category order drives which 5 surface
                  by default. */}
              {visibleWeaves.map((c) => (
                <li key={c._id}>
                  <FooterLink href={`/shop?cat=${encodeURIComponent(c._id)}`} className={linkCls}>
                    {c.name}
                  </FooterLink>
                </li>
              ))}
              {hasHiddenWeaves && (
                <li>
                  <button
                    type="button"
                    onClick={() => setWeavesExpanded((v) => !v)}
                    className={`${linkCls} cursor-pointer text-left`}
                    aria-expanded={weavesExpanded}
                  >
                    {weavesExpanded
                      ? 'Less'
                      : `More (${sareeCategories.length - WEAVES_INITIAL})`}
                  </button>
                </li>
              )}
            </ul>
          </div>

          <div>
            <ColumnTitle>Company</ColumnTitle>
            <ul className="space-y-2.5">
              <li><FooterLink href="/about" className={linkCls}>About Us</FooterLink></li>
              <li><FooterLink href="/blog" className={linkCls}>Blog</FooterLink></li>
              <li><FooterLink href="/account" className={linkCls}>My Account</FooterLink></li>
              <li><FooterLink href="/account/orders" className={linkCls}>My Orders</FooterLink></li>
            </ul>
          </div>

          <div>
            <ColumnTitle>Help &amp; Policies</ColumnTitle>
            <ul className="space-y-2.5">
              <li><FooterLink href="/shipping" className={linkCls}>Shipping Policy</FooterLink></li>
              <li><FooterLink href="/returns" className={linkCls}>Return &amp; Refund Policy</FooterLink></li>
              <li><FooterLink href="/care" className={linkCls}>Care Guide</FooterLink></li>
              <li><FooterLink href="/privacy" className={linkCls}>Privacy Policy</FooterLink></li>
              <li><FooterLink href="/terms" className={linkCls}>Terms &amp; Conditions</FooterLink></li>
              <li><FooterLink href="/contact" className={linkCls}>Contact Us</FooterLink></li>
            </ul>
          </div>

          {/* Visit the Boutique — real address, phone, email and hours,
              Nalli-style icon-led rows stacked vertically. */}
          <div className="col-span-2 md:col-span-2 lg:col-span-2">
            <ColumnTitle>Visit the Saree Store</ColumnTitle>
            <ul className="space-y-4">
              <li className="flex items-start gap-3 text-ivory/80">
                <LuMapPin size={18} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden />
                <span className="text-sm leading-snug">
                  {addressLine1}
                  {addressLine2 ? (<><br />{addressLine2}</>) : null}
                  <br />
                  <a
                    href={mapsHref(addressBlock)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block mt-1 text-xs text-ivory/70 hover:text-ivory underline underline-offset-4 transition-colors"
                  >
                    Get directions
                  </a>
                </span>
              </li>
              <li>
                <a
                  href={telHref(phoneLabel)}
                  className="flex items-center gap-3 text-ivory/80 hover:text-ivory transition-colors"
                >
                  <LuPhone size={18} strokeWidth={1.75} className="shrink-0" aria-hidden />
                  <span className="text-sm">{phoneLabel}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${email}`}
                  className="flex items-center gap-3 text-ivory/80 hover:text-ivory transition-colors"
                >
                  <LuMail size={18} strokeWidth={1.75} className="shrink-0" aria-hidden />
                  <span className="text-sm break-all">{email}</span>
                </a>
              </li>
              <li className="pt-1 space-y-1.5">
                {HOURS.map((h) => (
                  <div
                    key={h.days}
                    className="flex items-baseline justify-between gap-4 text-xs text-ivory/65"
                  >
                    <span>{h.days}</span>
                    <span className="tabular-nums">{h.time}</span>
                  </div>
                ))}
              </li>
            </ul>
          </div>

          {/* Socials column — each entry in `socials` with an href
              renders as an external anchor (opens in a new tab); those
              without an href stay decorative. Wraps to a 4x2 grid at
              the narrower footer width so six brands stay in their
              column instead of stretching across. */}
          <div className="col-span-2 md:col-span-2 lg:col-span-1">
            <ColumnTitle>Follow Us</ColumnTitle>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-4 max-w-[10rem] text-[1.35rem] text-ivory/80">
              {resolvedSocials.map((s) =>
                s.href ? (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    title={s.label}
                    className="inline-flex items-center justify-center hover:text-ivory transition-colors"
                  >
                    {s.icon}
                  </a>
                ) : (
                  <span
                    key={s.label}
                    aria-label={s.label}
                    className="inline-flex items-center justify-center cursor-default"
                  >
                    {s.icon}
                  </span>
                ),
              )}
            </div>
          </div>
        </div>

        {/* Bottom row — thin hairline, address left, copyright right.
            Minimal; no gold accents, no decorative flourishes. */}
        <div className="border-t border-ivory/15 pt-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-2 text-[0.72rem] text-ivory/55">
          <div>
            House Of GnanRudh Private Limited · Hand-woven in India · Shipping worldwide
          </div>
          <div>
            © {new Date().getFullYear()} House Of GnanRudh. All Rights Reserved. ·
            Developed by{' '}
            <a
              href="https://www.nakshatranamahacreations.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-ivory/70 hover:text-ivory transition-colors underline underline-offset-2"
            >
              Nakshatra Namaha Creations
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
