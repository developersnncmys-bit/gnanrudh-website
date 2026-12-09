'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import {
  LuSearch,
  LuHeart,
  LuShoppingBag,
  LuMenu,
  LuX,
  LuChevronDown,
} from 'react-icons/lu';
import { PiStorefront } from 'react-icons/pi';
import AnimatedSearchBar from '@/components/AnimatedSearchBar';
import PromoStrip from '@/components/PromoStrip';
import ShopAllMegaMenu, { buildShopAllGroups } from '@/components/ShopAllMegaMenu';
import OccasionsMegaMenu, { buildOccasionsGroups } from '@/components/OccasionsMegaMenu';
import { useShop } from '@/lib/shop-store';
import { useCartDrawer } from '@/lib/cart-drawer';
import { useScrollLock } from '@/lib/scroll-lock';
import AccountMenu from '@/components/auth/AccountMenu';
import { SAREES, formatINR } from '@/lib/sarees';
import { useLiveCategories, useLivePriceRanges, useLiveOccasions, useLiveSarees } from '@/lib/catalog';
import { CART_DISABLED, WISHLIST_DISABLED } from '@/lib/soft-launch';

// F09 (NNC/DEV/HGR/081226): used to list Kanjivaram, Mysore Silk and
// Patola — three weaves the SEO crawl flagged as having zero live
// products. Trimmed to channel-agnostic entries that always resolve
// (All sarees + the Bridal tier). Live categories overwrite this when
// the API resolves; this fallback only shows during the pre-hydration
// moment on a cold connection.
const POPULAR_CHOICES = [
  { label: 'Silk Sarees', href: '/shop' },
  { label: 'Wedding Sarees', href: '/shop?tier=bridal' },
];

// Tier categories — kept as a separate array so they can carry a subtle
// weight distinction from the weaves in the centred sub-row. Occasion
// links sit first (what shoppers decide before fabric), weaves next.
// Currently empty — Occasions lives in the weaveLinks row as a single
// entry pointing at the tier landing.
const sectionLinks: { href: string; label: string }[] = [];

// Soft-launch gate — items stay in the UI (labels, icons, styling all
// preserved) but their navigation is stripped. Links to pages other
// than `/home` become inert `<span>` wrappers, so clicks do nothing.
// Pair with `middleware.ts` which also blocks direct URL access.
// Flip to `false` to restore navigation. The `/home` link stays live
// regardless so the logo always works.
// See memory: project_pages_unlinked_soft_launch.
const SOFT_LAUNCH = true;

// Sub-row shape. Entries between "New Arrivals" and "Shop All" are the
// weave/category links. By default we ship a static fallback (used on
// first paint and when the backend has no visible categories); the live
// nav fetches `/api/public/categories` and swaps the middle section in
// once the response lands.
type WeaveLink = { href: string; label: string; accent?: 'maroon' | 'box'; live?: boolean };

// F09: fallback dropped to just the shell (Home / New Arrivals / Shop
// All / Occasions / Sale). The middle category links are populated at
// runtime from /api/public/categories, filtered to visible rows that
// actually hold at least one product. If the live fetch is still in
// flight on a cold navigation, the menu briefly renders without the
// weave links rather than showing eight dead weaves the SEO crawl
// flagged (Kanjivaram, Mysore Silk, Mangalagiri, Pochampally, Gadwal,
// Patola, Fancy Sarees, Mixed Pattu — none of which currently ship
// products). The live list fills in as soon as the response resolves.
const WEAVE_LINKS_FALLBACK: WeaveLink[] = [
  { href: '/', label: 'Home' },
  { href: '/shop?sort=new', label: 'New Arrivals' },
  { href: '/shop', label: 'Shop All' },
  { href: '/shop?view=occasions', label: 'Occasions' },
  { href: '/shop?sale=1', label: 'Sale', accent: 'box' },
];

// Shell entries that always appear — the live categories slot into the
// gap between them. Keeping the shell constant keeps "Home / Shop All /
// Occasions / Sale" from flickering while the categories fetch resolves.
const WEAVE_LINKS_SHELL_HEAD: WeaveLink[] = [
  { href: '/', label: 'Home' },
  { href: '/shop?sort=new', label: 'New Arrivals' },
];
const WEAVE_LINKS_SHELL_TAIL: WeaveLink[] = [
  { href: '/shop', label: 'Shop All' },
  { href: '/shop?view=occasions', label: 'Occasions' },
  { href: '/shop?sale=1', label: 'Sale', accent: 'box' },
];

// Helper: during SOFT_LAUNCH, strip navigation on any href that isn't
// in the local allow-list so the link renders as a styled-but-inert
// span. Kept narrow on purpose — only `/` and the New Arrivals shop
// view (/shop?sort=new) stay live during the soft-launch window.
// Mirror additions in lib/soft-launch.ts and middleware.ts.
const SOFT_LAUNCH_LIVE = new Set<string>([
  '/',
  '/shop',
  '/about',
  '/stores',
  '/contact',
  '/shop?sort=new',
  '/shop?sort=bestseller',
  '/shop?wishlist=1',
  '/shop?sale=1',
  '/shop?weave=Kanjivaram',
  '/shop?weave=Banarasi',
  '/shop?weave=Mysore+Silk',
  '/shop?weave=Mangalagiri',
  '/shop?weave=Pochampally',
  '/shop?weave=Gadwal',
  '/shop?weave=Patola',
  '/shop?weave=Fancy+Sarees',
  '/shop?weave=Mixed+Pattu+Sarees',
  '/shop?tier=bridal',
  '/shop?tier=festive',
  '/shop?tier=everyday',
  '/shop?tier=bridal&occasion=reception',
  '/shop?tier=bridal&occasion=engagement',
  '/shop?tier=bridal&occasion=haldi',
  '/shop?tier=bridal&occasion=mehendi',
  '/shop?tier=bridal&occasion=sangeet',
  '/shop?tier=festive&occasion=diwali',
  '/shop?tier=festive&occasion=pongal',
  '/shop?tier=festive&occasion=navratri',
  '/shop?tier=festive&occasion=pooja',
  '/shop?tier=everyday&occasion=office',
  '/shop?tier=everyday&occasion=casual',
  '/shop?tier=everyday&occasion=home',
  '/shop?tier=everyday&occasion=travel',
  '/shop?maxPrice=10000',
  '/shop?minPrice=10000&maxPrice=25000',
  '/shop?minPrice=25000&maxPrice=50000',
  '/shop?minPrice=50000&maxPrice=100000',
  '/shop?minPrice=100000',
]);
function navHref(href: string): string | undefined {
  if (!SOFT_LAUNCH) return href;
  if (SOFT_LAUNCH_LIVE.has(href)) return href;
  // Product detail routes — any /shop/<id> path is live.
  const [path, query = ''] = href.split('?');
  if (path.startsWith('/shop/') && path.length > '/shop/'.length) {
    return href;
  }
  // Admin-managed categories come in as /shop?cat=<id>. Allow them through
  // the soft-launch gate — their contents are the admin's decision, not the
  // hard-coded allow list.
  if (path === '/shop' && new URLSearchParams(query).get('cat')) return href;
  return undefined;
}

// Active-link detection. A link is active when the current path matches
// its base path AND every query param the link declares is present (with
// the same value) in the current URL. For "New In" (/shop with no params)
// we additionally require that no weave/sale/tier param is set —
// otherwise it would light up on every shop view alongside the actual
// category.
//
// `params` is nullable: during static prerender we render the navbar
// shell without resolved search params, so no link is "active" in the
// HTML. After hydration the real params arrive and the active highlight
// applies — same DOM, just re-rendered.
function isLinkActive(
  href: string,
  pathname: string,
  params: URLSearchParams | null,
): boolean {
  if (!params) return false;
  const [path, query] = href.split('?');
  if (pathname !== path) return false;
  const linkParams = new URLSearchParams(query ?? '');
  for (const [k, v] of linkParams) {
    if (params.get(k) !== v) return false;
  }
  if (linkParams.toString() === '' && path === '/shop') {
    if (params.get('weave') || params.get('sale') || params.get('tier')) {
      return false;
    }
  }
  return true;
}

// Static prerender (`next build` with output:'export') requires every
// component that calls useSearchParams() to sit inside a <Suspense>
// boundary. Previously the fallback was `null` — which meant the navbar
// was completely missing from the prerendered HTML and only appeared
// once the client JS hydrated. On a slow first paint that read as
// "navbar loading 40s late".
//
// Now the fallback renders the navbar *shell* (no active link
// highlights) so the bar is present in the static HTML and visible
// instantly. After hydration the searchParams resolve and NavInner
// re-renders with active state.
export default function Nav() {
  return (
    <Suspense fallback={<NavInner searchParams={null} />}>
      <NavWithSearchParams />
    </Suspense>
  );
}

function NavWithSearchParams() {
  const searchParams = useSearchParams();
  return <NavInner searchParams={searchParams} />;
}

function NavInner({ searchParams }: { searchParams: URLSearchParams | null }) {
  const pathname = usePathname();
  // Self-contained cinematic pages have no nav — they own the whole viewport
  // and supply their own exit CTAs in the closing panel.
  const isImmersive = pathname === '/journey';
  const { cartCount, wishlistCount, hydrated } = useShop();
  const { openCart } = useCartDrawer();

  // Live categories from the admin panel. First paint uses the static
  // fallback so the nav never flashes empty; when the fetch lands we
  // replace the middle slot with the admin's categories (saree-flagged
  // only). The shell entries (Home / New Arrivals / Shop All / Occasions
  // / Sale) stay fixed regardless so brand navigation never disappears.
  const { categories: liveCategories } = useLiveCategories();
  const { priceRanges: livePriceRanges } = useLivePriceRanges();
  const { occasions: liveOccasions, loading: occasionsLoading } = useLiveOccasions();
  // Search panel's "Recommended For You" rail is now the admin-tagged
  // bestsellers (Product.badges includes 'bestseller'). Falls back to the
  // first few static sarees so the grid is never blank on a fresh DB or
  // while the fetch is in flight.
  const { sarees: liveSarees } = useLiveSarees();
  const bestSellers = liveSarees.filter((s) => s.badges.includes('bestseller')).slice(0, 4);
  // `searchQuery` mirrors what the shopper has typed in the search bar.
  // Lifted out of AnimatedSearchBar via its onValueChange prop so we can
  // live-filter the "Recommended For You" grid as they type. Empty string
  // falls back to the bestseller list — the default landing view.
  const [searchQuery, setSearchQuery] = useState('');
  const trimmedQuery = searchQuery.trim().toLowerCase();
  const recommended = useMemo(() => {
    if (!trimmedQuery) {
      return bestSellers.length ? bestSellers : SAREES.slice(0, 4);
    }
    // Match across name, weave, region (category id) and badges. The pool
    // is liveSarees when the backend has them; otherwise fall back to the
    // shipped SAREES seed so results still appear in a fresh DB. Cast to
    // the live type so the filter callback gets a known Saree param — the
    // two arrays are structurally identical for the fields we read here.
    const pool: typeof liveSarees = liveSarees.length ? liveSarees : (SAREES as typeof liveSarees);
    return pool
      .filter((s) => {
        const hay = `${s.name} ${s.weave} ${s.region || ''}`.toLowerCase();
        return hay.includes(trimmedQuery);
      })
      .slice(0, 8);
  }, [trimmedQuery, bestSellers, liveSarees]);
  // Search panel "Popular Choices" — wired to the admin's saree-flagged
  // categories (same list that drives the mega-menu). Falls back to the
  // shipped static picks so the rail is never blank on a fresh DB or
  // while the categories fetch is in flight.
  const popularChoices = liveCategories.length
    ? liveCategories.slice(0, 6).map((c) => ({
        label: c.name,
        href: `/shop?cat=${encodeURIComponent(c._id)}`,
      }))
    : POPULAR_CHOICES;
  // F09 (NNC/DEV/HGR/081226): set of category ids that actually hold at
  // least one live product. Derived from the live sarees stream so we
  // never surface a category tile / menu link that opens an empty grid
  // — the SEO crawl flagged eight such dead weaves (Kanjivaram, Mysore
  // Silk, Mangalagiri, Pochampally, Gadwal, Patola, Fancy Sarees, Mixed
  // Pattu) in the mega-menu even though those categories had no stock.
  // `region` is what mapProductToSaree writes into the saree from the
  // product's `cat` field, so this matches the category _id the menu
  // keys by.
  const activeCategoryIds = new Set(
    liveSarees.map((s) => String(s.region || '')).filter(Boolean),
  );
  // Mega-menu + mobile drawer "Shop by Weave" tiles. Swaps the static
  // tile list for the admin categories when available, falls back to
  // the ShopAllMegaMenu's shipped defaults otherwise. Same treatment
  // for the "Shop by Price" group from the PriceRanges collection.
  const shopAllGroups = buildShopAllGroups(
    liveCategories,
    livePriceRanges,
    liveOccasions,
    activeCategoryIds,
  );
  // Occasions mega-menu + drawer — sidebar parents come from the admin's
  // top-level occasions; sub-occasion tiles stay from the shipped GROUPS
  // (matched case-insensitively by id/label) until sub-occasions are wired.
  const occasionsGroups = buildOccasionsGroups(liveOccasions);
  // Middle category strip — live admin categories when present, otherwise
  // the static fallback's middle slice (everything between the HEAD shell
  // and the TAIL shell). Capped at 5 visible links; the rest fold into a
  // "More" dropdown so the row stops wrapping once the catalogue grows.
  const CATEGORY_CAP = 5;
  const middleCategories: WeaveLink[] = liveCategories.length
    ? liveCategories
        // F09: only surface categories the admin has marked visible AND
        // that currently hold at least one live product. While live sarees
        // are still loading (activeCategoryIds empty), skip the product-
        // count filter so the menu doesn't flicker empty between the
        // categories response and the sarees response.
        .filter((c) => c.visible !== false)
        .filter((c) => !activeCategoryIds.size || activeCategoryIds.has(c._id))
        .map((c) => ({
          href: `/shop?cat=${encodeURIComponent(c._id)}`,
          label: c.name,
          live: true,
        }))
    : WEAVE_LINKS_FALLBACK.slice(
        WEAVE_LINKS_SHELL_HEAD.length,
        WEAVE_LINKS_FALLBACK.length - WEAVE_LINKS_SHELL_TAIL.length,
      );
  const visibleCategories = middleCategories.slice(0, CATEGORY_CAP);
  const overflowCategories = middleCategories.slice(CATEGORY_CAP);
  // Drop the "Occasions" entry from the tail when the admin hasn't added
  // any top-level occasions — the mega-menu would open with only the
  // shipped static fallback (which the admin can't control) and the
  // tail link would feel disconnected. Checks `parent`-less rows only,
  // matching buildOccasionsGroups which keys the mega-menu off parents.
  // Waits for the fetch to resolve so the link doesn't flash in and then
  // disappear on a slow connection.
  const liveOccasionParents = liveOccasions.filter((o) => !o.parent);
  const hideOccasions = !occasionsLoading && liveOccasionParents.length === 0;
  const tailLinks: WeaveLink[] = hideOccasions
    ? WEAVE_LINKS_SHELL_TAIL.filter((l) => l.label !== 'Occasions')
    : WEAVE_LINKS_SHELL_TAIL;
  const weaveLinks: WeaveLink[] = [
    ...WEAVE_LINKS_SHELL_HEAD,
    ...visibleCategories,
    ...(overflowCategories.length ? [{ href: '#more', label: 'More' }] : []),
    ...tailLinks,
  ];
  // Mobile drawer uses the uncapped list — vertical space is cheap there
  // and a "More" dropdown inside a slide-in drawer would be awkward.
  const drawerWeaveLinks: WeaveLink[] = [
    ...WEAVE_LINKS_SHELL_HEAD,
    ...middleCategories,
    ...tailLinks,
  ];

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // Mobile drawer accordion state. Tracks which top-level ('shop-all' /
  // 'occasions') and nested section keys are currently expanded. Keyed
  // by freeform strings so nested groups can share the same set.
  const [drawerExpanded, setDrawerExpanded] = useState<Set<string>>(new Set());
  const toggleDrawerExpand = (key: string) =>
    setDrawerExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  // Search icon in the centre cluster toggles this. When true, a thin
  // overlay row slides down below the top bar carrying AnimatedSearchBar.
  // Keeps the main row visually quiet (Pothys pattern) while giving
  // search a full-width field once summoned.
  const [searchOpen, setSearchOpen] = useState(false);
  // Mega menus (Shop All, Occasions). Only one is open at a time —
  // hovering a second trigger swaps the panel instantly. Close is
  // delayed by 180ms so the cursor has time to travel from trigger to
  // panel without the menu collapsing in between.
  type MegaId = 'shop' | 'occasions' | 'more';
  const [openMenuId, setOpenMenuId] = useState<MegaId | null>(null);
  const megaCloseTimer = useRef<number | null>(null);
  // "More" dropdown lives outside the nav row's overflow-x-auto wrapper so
  // the panel doesn't get vertically clipped. Positioned with fixed coords
  // taken from the trigger's bounding rect on open.
  const moreTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [moreMenuPos, setMoreMenuPos] = useState<{ left: number; top: number } | null>(null);
  useEffect(() => {
    if (openMenuId !== 'more' || !moreTriggerRef.current) return;
    const place = () => {
      const r = moreTriggerRef.current?.getBoundingClientRect();
      if (!r) return;
      setMoreMenuPos({ left: r.left + r.width / 2, top: r.bottom });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [openMenuId]);
  const openMega = (id: MegaId) => {
    if (megaCloseTimer.current) {
      window.clearTimeout(megaCloseTimer.current);
      megaCloseTimer.current = null;
    }
    setOpenMenuId(id);
  };
  const closeMega = () => {
    if (megaCloseTimer.current) window.clearTimeout(megaCloseTimer.current);
    megaCloseTimer.current = window.setTimeout(() => {
      setOpenMenuId(null);
      megaCloseTimer.current = null;
    }, 180);
  };

  // Close menu on route change so a tap-through link doesn't leave it open.
  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
    setOpenMenuId(null);
  }, [pathname]);

  // Lock body scroll (Lenis-aware — see lib/scroll-lock.ts) and listen for
  // Escape while the mobile drawer is open. The overlay carries
  // `data-lenis-prevent` so Lenis releases wheel/touch events to the
  // drawer's own scrollable container.
  useScrollLock(menuOpen || searchOpen || openMenuId !== null);
  useEffect(() => {
    if (!menuOpen && !searchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (menuOpen) setMenuOpen(false);
      if (searchOpen) setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen, searchOpen]);

  // One-shot animation triggers for the bag + heart icons whenever their
  // count increases. We snapshot the previous count in a ref, compare on
  // every render, and flip a short-lived flag that drives a CSS keyframe.
  const prevCart = useRef(0);
  const prevWishlist = useRef(0);
  const [bagPulse, setBagPulse] = useState(false);
  const [heartPulse, setHeartPulse] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!hydrated) {
      prevCart.current = cartCount;
      prevWishlist.current = wishlistCount;
      return;
    }
    if (cartCount > prevCart.current) {
      setBagPulse(true);
      const t = window.setTimeout(() => setBagPulse(false), 600);
      prevCart.current = cartCount;
      return () => window.clearTimeout(t);
    }
    prevCart.current = cartCount;
  }, [cartCount, hydrated]);

  useEffect(() => {
    if (!hydrated) {
      prevWishlist.current = wishlistCount;
      return;
    }
    if (wishlistCount > prevWishlist.current) {
      setHeartPulse(true);
      const t = window.setTimeout(() => setHeartPulse(false), 750);
      prevWishlist.current = wishlistCount;
      return () => window.clearTimeout(t);
    }
    prevWishlist.current = wishlistCount;
  }, [wishlistCount, hydrated]);

  if (isImmersive) return null;

  // (touched to force Next dev-server HMR re-parse — no behavior change)
  return (
    <header
      className={clsx(
        'fixed top-0 inset-x-0 z-40 transition-shadow duration-300 bg-ivory',
        scrolled && 'shadow-[0_1px_0_rgba(77,0,21,0.08)]',
      )}
    >
      {/* Top promo strip — rotating Kalki-style announcement */}
      <PromoStrip />

      {/* Row 2 — logo flush-left (brand anchor), utilities right-aligned.
          Find Store lives in the right cluster directly adjacent to the
          search teaser so the eye reads: brand → actions → account. The
          mobile hamburger (gated on !SOFT_LAUNCH) still sits at the very
          left, before the logo. */}
      <div>
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-10 py-[6px] flex items-center gap-3 sm:gap-5">
          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className="group lg:hidden text-ink p-1 -ml-1"
          >
            <span className="inline-flex transition-transform duration-300 ease-out group-hover:scale-110">
              {menuOpen ? <IconClose /> : <IconMenu />}
            </span>
          </button>

          {/* Left: logo crest, nudged 10px inward from the container's
              left edge for breathing room against the padding. */}
          <Link
            href="/"
            aria-label="House Of GnanRudh — home"
            className="flex items-center shrink-0 group ml-[10px]"
          >
            <Image
              src="/G-R-logo.png"
              alt="House Of GnanRudh"
              width={240}
              height={240}
              priority
              className="h-11 sm:h-[64px] md:h-[72px] lg:h-[76px] w-auto select-none transition-opacity group-hover:opacity-85"
              draggable={false}
            />
          </Link>

          {/* Right: Find Store + search + account/wishlist/bag. `flex-1
              justify-end` fills the remaining width and anchors the
              cluster to the right edge; `pr-[30px]` nudges inward.
              Desktop gap steps up (lg:gap-6 → xl:gap-8) so Find Store,
              the search bar and the icon cluster each read as a
              distinct zone instead of a cramped row. */}
          <div className="flex-1 flex items-center justify-end gap-2 sm:gap-3 lg:gap-6 xl:gap-8 pr-0 sm:pr-[30px]">
            {(() => {
              const findStoreHref = navHref('/stores');
              const findStoreCls =
                'group hidden lg:flex items-center gap-2 py-2 text-ink hover:text-scarlet transition-colors whitespace-nowrap leading-none';
              const findStoreContent = (
                <>
                  <span className="inline-flex transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:scale-110">
                    <IconStore />
                  </span>
                  <span className="tracking-[0.08em] uppercase text-[0.8rem] font-bold">
                    Find Store
                  </span>
                </>
              );
              return findStoreHref ? (
                <Link href={findStoreHref} className={findStoreCls}>
                  {findStoreContent}
                </Link>
              ) : (
                <span className={clsx(findStoreCls, 'cursor-default')}>
                  {findStoreContent}
                </span>
              );
            })()}
            {/* Desktop inline search — Kalki-style: real input embedded
                in the nav with a typewriter placeholder cycling through
                categories/trending phrases. Focusing it ALSO opens the
                full search drawer (Popular Choices + Recommended For
                You) — React's onFocus bubbles up from the inner input,
                so clicking anywhere in the bar triggers it. The drawer's
                own autoFocused input takes over typing from there, so
                the user's keystrokes land naturally in the drawer. */}
            <div
              className="hidden lg:block w-[240px] xl:w-[300px]"
              onFocus={() => setSearchOpen(true)}
            >
              <AnimatedSearchBar variant="inline" />
            </div>
            <button
              type="button"
              aria-label={searchOpen ? 'Close search' : 'Open search'}
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((v) => !v)}
              className="group lg:hidden p-2 text-ink hover:text-scarlet transition-colors"
            >
              <span className="inline-flex transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:scale-110">
                <IconSearch />
              </span>
            </button>
            {/* Icon cluster — account / wishlist / bag sit tight against
                each other (the outer row's lg:gap-6 xl:gap-8 would spread
                them apart and lose the "utility cluster" read). The
                p-2 on each button already gives enough visual breathing
                room, so this inner gap stays small. */}
            <div className="flex items-center gap-0.5 sm:gap-1">
            <AccountMenu />
            {(() => {
              const wishlistHref = navHref('/shop?wishlist=1');
              const wishlistCls =
                'group relative p-2 text-ink hover:text-scarlet transition-colors';
              const wishlistAria = `Wishlist (${hydrated ? wishlistCount : 0} items)`;
              const wishlistContent = (
                <>
                  <span
                    className={clsx(
                      'inline-flex transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:scale-110 origin-center',
                      heartPulse && 'animate-icon-heartbeat',
                    )}
                  >
                    <IconHeart
                      className={clsx(
                        'transition-[fill,stroke] duration-300',
                        !WISHLIST_DISABLED && hydrated && wishlistCount > 0
                          ? 'fill-maroon stroke-maroon'
                          : 'fill-transparent group-hover:fill-maroon/15',
                      )}
                    />
                  </span>
                  {!WISHLIST_DISABLED && hydrated && wishlistCount > 0 && (
                    <span
                      key={`wishlist-${wishlistCount}`}
                      className="absolute top-0.5 right-0.5 bg-maroon text-ivory text-[0.55rem] leading-none rounded-full min-w-4 h-4 px-1 flex items-center justify-center font-bold animate-badge-pop"
                    >
                      {wishlistCount > 99 ? '99+' : wishlistCount}
                    </span>
                  )}
                </>
              );
              return wishlistHref ? (
                <Link
                  href={wishlistHref}
                  aria-label={wishlistAria}
                  className={wishlistCls}
                >
                  {wishlistContent}
                </Link>
              ) : (
                <span
                  aria-label={wishlistAria}
                  className={clsx(wishlistCls, 'cursor-default')}
                >
                  {wishlistContent}
                </span>
              );
            })()}
            <button
              type="button"
              onClick={CART_DISABLED ? undefined : openCart}
              aria-label={`Bag (${hydrated ? cartCount : 0} items)`}
              className={clsx(
                'group relative p-2 text-ink hover:text-scarlet transition-colors',
                CART_DISABLED && 'cursor-default',
              )}
            >
              <span
                className={clsx(
                  'inline-flex transition-transform duration-300 ease-out origin-bottom group-hover:-translate-y-0.5 group-hover:scale-110',
                  bagPulse && !CART_DISABLED && 'animate-icon-bounce',
                )}
              >
                <IconBag />
              </span>
              {!CART_DISABLED && (
                <span
                  key={`cart-${hydrated ? cartCount : 0}`}
                  className="absolute top-0.5 right-0.5 bg-maroon text-ivory text-[0.55rem] leading-none rounded-full min-w-4 h-4 px-1 flex items-center justify-center font-bold animate-badge-pop"
                >
                  {hydrated ? (cartCount > 99 ? '99+' : cartCount) : 0}
                </span>
              )}
            </button>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3 — centered nav links. Dedicated bar, Pothys/Nalli pattern,
          so the catalog surfaces (Kanjeevaram, Banarasi, Shop All, …)
          get their own horizontal lane under the logo/icons. Hidden on
          mobile — the hamburger drawer carries these at small widths. */}
      <nav className="hidden lg:block border-b border-ink/10">
        {/* Tablet/iPad range (1024–1279px) uses the tighter gap/padding/
            font values so all 13 weave links fit without clipping — the
            `xl:` overrides restore the roomier laptop treatment from
            1280px on, so desktop views are unchanged. */}
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-4 xl:px-10 py-2.5 xl:py-3 flex items-center justify-center gap-2 xl:gap-7 overflow-x-auto no-scrollbar">
          {weaveLinks.map((w) => {
            const isMore = w.label === 'More' && w.href === '#more';
            const active = !isMore && isLinkActive(w.href, pathname, searchParams);
            const isShopAll = w.label === 'Shop All';
            const isOccasions = w.label === 'Occasions';
            const triggered =
              (isShopAll && openMenuId === 'shop') ||
              (isOccasions && openMenuId === 'occasions') ||
              (isMore && openMenuId === 'more');
            const cls =
              w.accent === 'box'
                ? clsx(
                    'px-2.5 py-0.5 text-ivory font-bold',
                    active ? 'bg-maroon' : 'bg-maroon-deep hover:bg-maroon',
                  )
                : active || triggered
                ? 'text-gold-deep font-bold'
                : w.accent === 'maroon'
                ? 'text-gold-deep font-bold hover:text-scarlet'
                : 'text-ink hover:text-scarlet font-bold';
            const resolvedHref = navHref(w.href);
            const linkCls = clsx(
              // text/tracking are tighter at lg (iPad Pro range) and
              // relax at xl (desktop) — matches the gap/padding step-up
              // applied on the row container above.
              'relative text-[0.7rem] xl:text-[0.76rem] tracking-[0.08em] xl:tracking-[0.1em] uppercase transition-colors whitespace-nowrap',
              cls,
            );
            const labelContent =
              isShopAll || isOccasions || isMore ? (
                <span className="inline-flex items-center gap-1">
                  {w.label}
                  <LuChevronDown
                    size={12}
                    strokeWidth={2.5}
                    aria-hidden
                    className={clsx(
                      'transition-transform duration-200',
                      triggered && 'rotate-180',
                    )}
                  />
                </span>
              ) : (
                w.label
              );
            const link = isMore ? (
              <button
                ref={moreTriggerRef}
                type="button"
                onClick={() =>
                  openMenuId === 'more' ? setOpenMenuId(null) : openMega('more')
                }
                aria-haspopup="menu"
                aria-expanded={openMenuId === 'more'}
                className={linkCls}
              >
                {labelContent}
              </button>
            ) : resolvedHref ? (
              <Link
                href={resolvedHref}
                aria-current={active ? 'page' : undefined}
                className={linkCls}
              >
                {labelContent}
              </Link>
            ) : (
              <span className={clsx(linkCls, 'cursor-default')}>
                {labelContent}
              </span>
            );
            // "Home" is redundant with the logo above, which also
            // links to `/`. At the lg → xl range (iPad / small laptop)
            // the full 12-link row overflows past the viewport, so we
            // drop Home there and bring it back at xl+ where there's
            // enough horizontal space for everything.
            const isHome = w.label === 'Home';
            if (isShopAll || isOccasions) {
              const id: MegaId = isShopAll ? 'shop' : 'occasions';
              return (
                <div
                  key={w.href + w.label}
                  onMouseEnter={() => openMega(id)}
                  onMouseLeave={closeMega}
                  className="flex items-center"
                >
                  {link}
                </div>
              );
            }
            if (isMore) {
              return (
                <div
                  key={w.href + w.label}
                  onMouseEnter={() => openMega('more')}
                  onMouseLeave={closeMega}
                  className="flex items-center"
                >
                  {link}
                </div>
              );
            }
            return (
              <span
                key={w.href + w.label}
                className={isHome ? 'hidden xl:inline' : undefined}
              >
                {link}
              </span>
            );
          })}
        </div>
      </nav>

      {/* Mega menus — Shop All + Occasions. Rendered inside the fixed
          header so they position relative to it; the shared hover
          handlers (openMega for the matching id, closeMega with delay)
          keep each open while the cursor is over either the trigger or
          the panel. Both wrappers are desktop-only — mobile uses the
          hamburger drawer. */}
      <div
        onMouseEnter={() => openMega('shop')}
        onMouseLeave={closeMega}
        className="hidden lg:block"
      >
        <ShopAllMegaMenu
          open={openMenuId === 'shop'}
          onClose={() => setOpenMenuId(null)}
          groups={shopAllGroups}
        />
      </div>
      <div
        onMouseEnter={() => openMega('occasions')}
        onMouseLeave={closeMega}
        className="hidden lg:block"
      >
        <OccasionsMegaMenu
          open={openMenuId === 'occasions'}
          onClose={() => setOpenMenuId(null)}
          groups={occasionsGroups}
        />
      </div>

      {/* "More" dropdown — rendered outside the nav row's overflow-x-auto
          wrapper so the panel isn't clipped. Position is taken from the
          trigger's bounding rect and uses position: fixed, which escapes
          every ancestor's overflow. Shared hover handlers with the
          trigger via openMega('more') / closeMega. */}
      {overflowCategories.length > 0 && moreMenuPos && (
        <div
          role="menu"
          aria-label="More categories"
          onMouseEnter={() => openMega('more')}
          onMouseLeave={closeMega}
          className={clsx(
            'hidden lg:block fixed min-w-[200px] bg-ivory border border-ink/10 shadow-lg py-1 z-40 -translate-x-1/2 mt-2',
            'transition-opacity duration-150',
            openMenuId === 'more'
              ? 'opacity-100 pointer-events-auto'
              : 'opacity-0 pointer-events-none',
          )}
          style={{ left: moreMenuPos.left, top: moreMenuPos.top }}
        >
          {overflowCategories.map((item) => {
            const itemHref = navHref(item.href);
            const itemCls =
              'block px-4 py-2 text-[0.72rem] tracking-[0.08em] uppercase font-bold text-ink hover:bg-ink/5 hover:text-scarlet whitespace-nowrap';
            return itemHref ? (
              <Link
                key={item.href + item.label}
                href={itemHref}
                role="menuitem"
                onClick={() => setOpenMenuId(null)}
                className={itemCls}
              >
                {item.label}
              </Link>
            ) : (
              <span
                key={item.href + item.label}
                role="menuitem"
                className={clsx(itemCls, 'cursor-default')}
              >
                {item.label}
              </span>
            );
          })}
        </div>
      )}

      {/* Search panel — slides in from the right when the search icon is
          clicked. Mirrors the Nalli / Pothys pattern: a search bar at the
          top, "Popular Choices" quick-filter pills on the left, and a
          "Recommended for You" product rail on the right. Esc or
          backdrop click dismisses. */}
      <div
        className={clsx(
          // Starts BELOW the promo strip (36px) so the "Hand-woven
          // heirloom sarees" / "Free shipping" ribbon stays visible
          // when the search panel is open — matches the Kalki pattern
          // where the top brand ribbon never gets obscured by overlays.
          'fixed top-[36px] inset-x-0 bottom-0 z-50 transition-opacity duration-300',
          searchOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
        )}
        aria-hidden={!searchOpen}
        data-lenis-prevent
      >
        <div
          className="absolute inset-0 bg-black/40"
          onClick={() => setSearchOpen(false)}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Search"
          // Full-width overlay anchored under the promo strip. Switched
          // from `max-h` to a *definite* `h-[min(…)]` because flexbox
          // needs a definite parent height for `flex-1 min-h-0` on
          // descendants to actually constrain and scroll — max-h alone
          // only caps overflow visually, it doesn't give flex children a
          // height to divide. Added `overflow-hidden` so content that
          // exceeds the panel is clipped at the panel boundary (forcing
          // the inner product grid to scroll inside rather than spilling
          // past). Height ceiling: 85vh / 820px.
          className="absolute top-0 inset-x-0 h-[min(85vh,820px)] bg-ivory shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="flex items-center gap-4 px-5 sm:px-8 py-5 border-b border-ink/10">
            <div className="flex-1 min-w-0">
              <AnimatedSearchBar autoFocus={searchOpen} onValueChange={setSearchQuery} />
            </div>
            <button
              type="button"
              aria-label="Close search"
              onClick={() => setSearchOpen(false)}
              className="shrink-0 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.1em] text-ink hover:text-maroon transition-colors"
            >
              <span className="hidden sm:inline">Close</span>
              <LuX size={22} strokeWidth={1.8} aria-hidden />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain md:overflow-hidden px-5 sm:px-8 py-6">
            <div className="flex flex-col md:flex-row gap-8 md:gap-10 h-full min-h-0">
              {/* Popular Choices — pills, stacked vertically on desktop. */}
              <section className="md:w-64 shrink-0">
                <h3 className="text-xs font-bold tracking-[0.18em] uppercase text-ink mb-4">
                  Popular Choices
                </h3>
                <ul className="flex flex-wrap md:flex-col gap-2">
                  {popularChoices.map((c) => {
                    const chipCls =
                      'inline-block w-full border border-ink/20 px-4 py-2 text-sm text-ink hover:border-maroon hover:text-maroon transition-colors text-center md:text-left';
                    const resolved = navHref(c.href);
                    return (
                      <li key={c.label}>
                        {resolved ? (
                          <Link
                            href={resolved}
                            onClick={() => setSearchOpen(false)}
                            className={chipCls}
                          >
                            {c.label}
                          </Link>
                        ) : (
                          <span className={clsx(chipCls, 'cursor-default')}>
                            {c.label}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>

              {/* Recommended For You — multi-column grid scales to the
                  full-width dropdown panel. Previously fixed at 2 cols
                  (left over from when the drawer was a 55-70% side rail)
                  which left each tile ~half the viewport wide once the
                  drawer went full-width. Steps up through sm/lg/xl so
                  tiles stay in a browse-sized ~220-280px range. */}
              <section className="flex-1 min-w-0 flex flex-col min-h-0">
                <h3 className="text-xs font-bold tracking-[0.18em] uppercase text-ink mb-4">
                  {trimmedQuery ? `Results for “${searchQuery.trim()}”` : 'Recommended For You'}
                </h3>
                {trimmedQuery && recommended.length === 0 && (
                  <p className="text-sm text-ink/60 mb-4">
                    No matches — try a weave (Banarasi, Kanjeevaram) or press Enter to search the shop.
                  </p>
                )}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 overflow-y-auto overscroll-contain pr-2 search-rail-scroll flex-1 min-h-0">
                  {recommended.map((s) => {
                    const resolved = navHref(`/shop/${s.id}`);
                    const tile = (
                      <>
                        <div className="aspect-[3/4] overflow-hidden bg-ink/5">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={s.image}
                            alt={s.name}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            draggable={false}
                          />
                        </div>
                        <div className="pt-2">
                          <div className="text-xs font-semibold text-ink line-clamp-1">
                            {s.name}
                          </div>
                          <div className="text-xs text-ink/70 mt-0.5">
                            {formatINR(s.price)}
                          </div>
                        </div>
                      </>
                    );
                    return resolved ? (
                      <Link
                        key={s.id}
                        href={resolved}
                        onClick={() => setSearchOpen(false)}
                        className="group"
                      >
                        {tile}
                      </Link>
                    ) : (
                      <span key={s.id} className="group cursor-default">
                        {tile}
                      </span>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile drawer — slides in from the left. Holds the section
          tiers + every weave link + Find a Store + search, since all of
          those are hidden in the top bar at sub-md widths. Surface is
          brand maroon (deep variant) so the drawer reads as a brand
          chamber rather than a generic dark overlay. */}
      <div
        className={clsx(
          'fixed inset-0 z-50 lg:hidden transition-opacity duration-300',
          menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
        )}
        aria-hidden={!menuOpen}
        data-lenis-prevent
      >
        <div
          className="absolute inset-0 bg-black/55"
          onClick={() => setMenuOpen(false)}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          className={clsx(
            'absolute top-0 left-0 h-full w-[86%] max-w-[340px] bg-maroon-deep text-ivory shadow-2xl flex flex-col transition-transform duration-300 ease-out',
            menuOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-ivory/10 shrink-0">
            <span className="text-[0.75rem] tracking-[0.3em] uppercase text-gold-soft font-semibold">
              Menu
            </span>
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
              className="w-9 h-9 flex items-center justify-center text-ivory/85 hover:text-ivory transition-colors"
            >
              <IconClose />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-5">
            {sectionLinks.length > 0 && (
              <>
                <div className="text-[0.72rem] tracking-[0.3em] uppercase text-ivory/55 font-semibold mb-3">
                  Shop by occasion
                </div>
                <nav className="flex flex-col mb-7">
                  {sectionLinks.map((l) => {
                    const cls =
                      'text-base font-semibold tracking-wide uppercase text-ivory py-2.5 border-b border-ivory/10 hover:text-gold transition-colors';
                    const resolved = navHref(l.href);
                    return resolved ? (
                      <Link
                        key={l.href}
                        href={resolved}
                        onClick={() => setMenuOpen(false)}
                        className={cls}
                      >
                        {l.label}
                      </Link>
                    ) : (
                      <span
                        key={l.href}
                        className={clsx(cls, 'cursor-default')}
                      >
                        {l.label}
                      </span>
                    );
                  })}
                </nav>
              </>
            )}

            <div className="text-[0.72rem] tracking-[0.3em] uppercase text-ivory/55 font-semibold mb-3">
              Browse
            </div>
            <nav className="flex flex-col mb-7">
              {drawerWeaveLinks.map((w) => {
                // Shop All + Occasions open accordions instead of
                // navigating, so the desktop mega-menu's sub-tree is
                // reachable on mobile without an extra stop on /shop.
                if (w.label === 'Shop All') {
                  return (
                    <DrawerAccordion
                      key="drawer-shop-all"
                      id="shop-all"
                      label={w.label}
                      groups={shopAllGroups}
                      expanded={drawerExpanded}
                      onToggle={toggleDrawerExpand}
                      onNavigate={() => setMenuOpen(false)}
                    />
                  );
                }
                if (w.label === 'Occasions') {
                  return (
                    <DrawerAccordion
                      key="drawer-occasions"
                      id="occasions"
                      label={w.label}
                      groups={occasionsGroups}
                      expanded={drawerExpanded}
                      onToggle={toggleDrawerExpand}
                      onNavigate={() => setMenuOpen(false)}
                    />
                  );
                }

                const active = isLinkActive(w.href, pathname, searchParams);
                const drawerCls = clsx(
                  'text-sm tracking-[0.1em] uppercase py-2 border-b border-ivory/10 transition-colors',
                  active
                    ? 'text-gold font-bold bg-ivory/[0.06] -mx-5 px-5'
                    : w.accent === 'maroon'
                    ? 'text-gold font-semibold'
                    : 'text-ivory/90 hover:text-gold',
                );
                const resolved = navHref(w.href);
                return resolved ? (
                  <Link
                    key={w.href + w.label}
                    href={resolved}
                    onClick={() => setMenuOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={drawerCls}
                  >
                    {w.label}
                  </Link>
                ) : (
                  <span
                    key={w.href + w.label}
                    className={clsx(drawerCls, 'cursor-default')}
                  >
                    {w.label}
                  </span>
                );
              })}
            </nav>

            {(() => {
              const storeCls =
                'inline-flex items-center gap-2 text-sm text-ivory/85 hover:text-gold transition-colors';
              const resolved = navHref('/stores');
              return resolved ? (
                <Link
                  href={resolved}
                  onClick={() => setMenuOpen(false)}
                  className={storeCls}
                >
                  <IconStore />
                  Find Store
                </Link>
              ) : (
                <span className={clsx(storeCls, 'cursor-default')}>
                  <IconStore />
                  Find Store
                </span>
              );
            })()}
          </div>
        </aside>
      </div>

    </header>
  );
}

/* — Mobile drawer accordion — */

// Two-level accordion for Shop All and Occasions inside the mobile
// drawer. Top row toggles the whole section; each group toggles its
// own tile list. Tiles are rendered as inert spans when their href
// isn't in the soft-launch allow-list, matching the rest of the drawer.
function DrawerAccordion({
  id,
  label,
  groups,
  expanded,
  onToggle,
  onNavigate,
}: {
  id: string;
  label: string;
  groups: { id: string; label: string; tiles: { label: string; href: string }[] }[];
  expanded: Set<string>;
  onToggle: (key: string) => void;
  onNavigate: () => void;
}) {
  const topKey = id;
  const isOpen = expanded.has(topKey);
  return (
    <div className="border-b border-ivory/10">
      <button
        type="button"
        onClick={() => onToggle(topKey)}
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between py-2 text-sm tracking-[0.1em] uppercase text-ivory/90 hover:text-gold transition-colors"
      >
        <span>{label}</span>
        <LuChevronDown
          size={16}
          aria-hidden
          className={clsx(
            'transition-transform duration-200',
            isOpen ? 'rotate-180' : 'rotate-0',
          )}
        />
      </button>
      {isOpen && (
        <div className="pb-2">
          {groups.map((g) => {
            const groupKey = `${topKey}:${g.id}`;
            const groupOpen = expanded.has(groupKey);
            return (
              <div key={g.id} className="border-t border-ivory/[0.07]">
                <button
                  type="button"
                  onClick={() => onToggle(groupKey)}
                  aria-expanded={groupOpen}
                  className="w-full flex items-center justify-between py-2 pl-3 text-[0.78rem] tracking-[0.1em] uppercase text-ivory/80 hover:text-gold transition-colors"
                >
                  <span>{g.label}</span>
                  <LuChevronDown
                    size={14}
                    aria-hidden
                    className={clsx(
                      'transition-transform duration-200',
                      groupOpen ? 'rotate-180' : 'rotate-0',
                    )}
                  />
                </button>
                {groupOpen && (
                  <ul className="flex flex-col pb-2">
                    {g.tiles.map((t) => {
                      const resolved = navHref(t.href);
                      const linkCls =
                        'block py-1.5 pl-6 pr-3 text-[0.78rem] tracking-wide text-ivory/75 hover:text-gold transition-colors';
                      return (
                        <li key={t.href + t.label}>
                          {resolved ? (
                            <Link
                              href={resolved}
                              onClick={onNavigate}
                              className={linkCls}
                            >
                              {t.label}
                            </Link>
                          ) : (
                            <span className={clsx(linkCls, 'cursor-default')}>
                              {t.label}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* — Icons — */

// Nav icon set — Lucide via react-icons. Using a real library instead of
// hand-drawn SVGs keeps stroke weight, corner radius and proportions
// consistent across the whole bar.
//
// Heart note: react-icons Lucide SVGs bake in `fill="none"` on the
// <svg>. Tailwind `fill-*` utilities applied via className override that
// attribute (CSS beats presentation attributes on specificity), so the
// filled-when-wishlist-has-items state still works without any prop
// gymnastics at the call site.
function IconStore() {
  return <PiStorefront size={22} aria-hidden />;
}

function IconHeart({ className }: { className?: string }) {
  return <LuHeart size={20} strokeWidth={2} aria-hidden className={className} />;
}

function IconBag() {
  return <LuShoppingBag size={20} strokeWidth={2} aria-hidden />;
}

function IconSearch() {
  return <LuSearch size={20} strokeWidth={2} aria-hidden />;
}

function IconMenu() {
  return <LuMenu size={22} strokeWidth={1.8} aria-hidden />;
}

function IconClose() {
  return <LuX size={22} strokeWidth={1.8} aria-hidden />;
}

