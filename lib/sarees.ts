export type Tier = 'bridal' | 'festive' | 'everyday';

export type Weave =
  | 'Banarasi'
  | 'Kanjivaram'
  | 'Mysore Silk'
  | 'Mangalagiri'
  | 'Pochampally'
  | 'Gadwal'
  | 'Patola'
  | 'Fancy Sarees'
  | 'Mixed Pattu Sarees';

// Stock / availability ribbons rendered on the product card and the
// product detail page. Kept here so the catalog data, ProductCard,
// ProductDetail and the future admin API all share one vocabulary.
export type BadgeKind =
  | 'ready'
  | 'fast'
  | 'last'
  | 'bestseller'
  | 'onsale'
  | 'newin'
  | 'featured';

export const BADGE_LABEL: Record<BadgeKind, string> = {
  ready: 'Ready To Ship',
  fast: 'Selling Fast',
  last: 'Few Left',
  bestseller: 'Bestseller',
  onsale: 'On Sale',
  newin: 'New In',
  featured: 'Featured',
};

// Occasions keyed off the Occasions mega-menu (Nav.tsx → OccasionsMegaMenu).
// Each saree can suit multiple; mapping lives in SAREE_OCCASIONS at the
// end of this file so the primary catalogue entries stay readable.
export type Occasion =
  | 'reception' | 'engagement' | 'haldi' | 'mehendi' | 'sangeet'
  | 'diwali' | 'pongal' | 'navratri' | 'pooja'
  | 'office' | 'casual' | 'home' | 'travel';

export type Saree = {
  id: string;
  name: string;
  weave: Weave;
  region: string;
  tier: Tier;
  price: number; // INR
  mrp: number;   // INR — pre-discount, always present so every card can show a strike-through + % off
  badges: BadgeKind[]; // stock signals; can be empty
  story: string;
  image: string; // primary photograph (first imageUrl for admin products)
  // Every photograph the admin uploaded. First entry equals `image`. The PDP
  // gallery renders this verbatim — length is admin-controlled, 1..N. Empty
  // for legacy static sarees that only carry a single `image` string.
  imageUrls?: string[];
  // Colour the main image set belongs to. One variant id for the whole
  // gallery (every photo represents that colour), or '' for shared. Empty
  // on legacy static sarees that predate the colour-tag UI.
  imageVariant?: string;
  // Admin-tagged occasions — parent names like "Festive" and/or sub-occasion
  // names like "Diwali". Used by storefront tabs/filters that key off
  // occasion rather than price-derived tier. Empty for legacy sarees.
  occasions?: string[];
  palette: string[]; // hex tones drawn from the saree, used for accents
  // Admin-defined colour variants. Each one becomes a swatch in the PDP's
  // colour picker. Empty for static sarees — PDP falls back to palette +
  // STANDARD_COLORWAYS in that case. `imageUrls` is the per-variant photo
  // set; when empty the gallery falls back to the product-level imageUrls.
  variants?: { id: string; colour: string; hex: string; sku?: string; stock?: number; imageUrls?: string[] }[];
  details: {
    length: string;
    blouse: string;
    zari: string;
    weight?: string;
    // Admin-authored PDP fields. Empty strings mean "no admin override —
    // use the saree's own default rendering (id for designNo, nothing for
    // packContains/manufacturedBy)".
    designNo?: string;
    packContains?: string;
    manufacturedBy?: string;
    // PDP Identity card admin overrides. Empty = the PDP drops the row.
    styleNo?: string;
    colourLabel?: string;
  };
  // Admin-authored copy for the other PDP tabs. Empty = the storefront
  // shows an empty-state hint on that tab, not placeholder seed copy.
  speciality?: string;
  styleTip?: string;
  fitTip?: string;
  shippingNote?: string;
  // Admin-authored FAQ pairs for the PDP's FAQs tab. Empty = the tab
  // shows an empty-state hint (no shipped fallback).
  faqs?: { q: string; a: string }[];
  // Admin-uploaded drape video URL. Empty = no video thumbnail renders on
  // the PDP gallery; present = rendered as the last thumbnail.
  videoUrl?: string;
  // Admin-set per-product GST rate (% number — e.g. 5 for 5%). Comes from
  // the product drawer's GST panel and is driven by the HSN code mapping
  // with an optional manual override. Undefined when the admin has never
  // touched it — the cart falls back to the storefront default (5 %).
  gst?: number;
};

export const TIERS: Record<
  Tier,
  {
    id: Tier;
    title: string;
    sub: string;
    range: string;
    minPrice: number;
    maxPrice: number;
    blurb: string;
  }
> = {
  bridal: {
    id: 'bridal',
    title: 'Bridal',
    sub: 'Bridal',
    range: '₹25,000 and beyond',
    minPrice: 25000,
    maxPrice: Infinity,
    blurb:
      'Bridal-grade weaves, finished by master hands and meant to be folded into the next century.',
  },
  festive: {
    id: 'festive',
    title: 'Festive',
    sub: 'Festive',
    range: '₹8,000 — ₹25,000',
    minPrice: 8000,
    maxPrice: 25000,
    blurb:
      'Festive weaves built for the lit hour — temples, gatherings, the family portrait that hangs in the hall.',
  },
  everyday: {
    id: 'everyday',
    title: 'Everyday',
    sub: 'Everyday',
    range: 'From ₹2,500',
    minPrice: 2500,
    maxPrice: 8000,
    blurb:
      'Drapes that move with the morning — light on the shoulder, easy on the loom, faithful in the wash.',
  },
};

// F03 (NNC/DEV/HGR/081226): the 600+ line demo seed array that used to
// live here was shipping 12 fake product URLs — /shop/banarasi-raktarani,
// /shop/kanjivaram-mayura, /shop/patola-rasleela and friends — to the
// homepage "Recommended For You", the search overlay and blog cards.
// None of them resolved to a real product so Google crawled 12 soft
// 404s, and the demo imagery (/images/c2.jpg, Rs. 48,500 price points)
// bled out of the templates onto every page.
//
// Live catalogue is the single source of truth now: homepage rails pull
// from useLiveSarees() in lib/catalog.ts, which hits /api/public/products.
// SAREES stays exported as an empty array so the dozen components that
// still import it (CategoryBestsellerView, AllSareesView, WeaveRail,
// Nav search fallback, etc.) compile cleanly and fall through to their
// loading-state / empty-state branches — which already exist because
// the live fetch has always been async.
//
// `formatINR`, `TIERS`, `REGIONS`, `STANDARD_COLORWAYS`, `BADGE_LABEL`,
// `sareeMatchesColor`, the `Saree` / `BadgeKind` types etc. remain
// exported below — those are shape / utility exports, not catalogue data.
export const SAREES: Saree[] = [];

// Everything below this point was the removed seed array (lines 151-757
// in the pre-F03 file). Deleted intentionally; do not restore without
// getting the SEO team to re-run the broken-link crawl.

// Occasion tagging per saree. Kept out of the main SAREES entries so
// the catalogue itself stays readable. Each saree gets 1–3 occasions
// drawn from the Occasions mega-menu taxonomy. Sarees not listed here
// are treated as un-tagged — the occasion filter simply skips them.
export const SAREE_OCCASIONS: Record<string, Occasion[]> = {
  // Bridal — wedding-day drapes. All kept off `haldi` (that's yellow-
  // specific) and heavy on reception/engagement/sangeet.
  'banarasi-raktarani':     ['reception', 'engagement'],
  'kanjivaram-mayura':      ['reception', 'engagement', 'sangeet'],
  'patola-rasleela':        ['reception', 'sangeet', 'mehendi'],
  'mixedpattu-katha':       ['reception', 'engagement'],
  'kanjivaram-neelambari':  ['reception', 'engagement'],
  'mixedpattu-mor':         ['reception', 'mehendi', 'sangeet'],
  'patola-vrindavan':       ['reception', 'mehendi'],
  'mixedpattu-ramayana':    ['reception', 'engagement'],
  'mixedpattu-shubh':       ['reception', 'engagement', 'sangeet'],

  // Festive — tagged by palette + weave character.
  'fancy-haldi':            ['haldi', 'mehendi'],
  'mysore-chandrika':       ['pooja', 'pongal'],
  'banarasi-jamawar':       ['diwali', 'pooja'],
  'mangalagiri-megha':      ['navratri', 'pongal'],
  'banarasi-sindhoori':     ['diwali', 'pongal'],
  'kanjivaram-surya':       ['pongal', 'diwali'],
  'mysore-mallika':         ['pooja', 'pongal'],
  'gadwal-konark':          ['pooja', 'pongal'],
  'patola-rangraj':         ['diwali', 'navratri'],
  'gadwal-krishna':         ['navratri', 'pongal'],
  'mangalagiri-chandni':    ['pooja'],
  'gadwal-aishwarya':       ['diwali', 'navratri'],
  'fancy-cocktail':         ['sangeet', 'engagement'],

  // Everyday — tagged by drape weight + weave.
  'pochampally-aakash':     ['office', 'travel'],
  'mangalagiri-tulsi':      ['office', 'home'],
  'mysore-tara':            ['office', 'casual'],
  'banarasi-saanjh':        ['casual', 'home'],
  'kanjivaram-lavanya':     ['casual', 'office'],
  'pochampally-bandhakala': ['home', 'casual'],
  'pochampally-meghala':    ['travel', 'casual'],
  'fancy-mehndi':           ['casual', 'mehendi'],
};

// Convenience lookup used by the shop filter pipeline.
export function sareeMatchesOccasion(
  saree: Saree,
  occasion: string,
): boolean {
  const tags = SAREE_OCCASIONS[saree.id];
  if (!tags) return false;
  return (tags as string[]).includes(occasion);
}

export const REGIONS = [
  {
    id: 'banarasi',
    name: 'Banarasi',
    place: 'Varanasi · Uttar Pradesh',
    era: 'since the Mughal court · 14th century',
    palette: ['#082052', '#C9A961', '#1B0E0A'],
    fact:
      'A bridal Banarasi can use up to 5,600 thread wires set by hand on a pit loom. Akbar’s court is recorded as keeping more than a thousand weavers — the saree was, for a time, a kind of currency.',
    image: '/story/banarasi story.webp',
  },
  {
    id: 'kanjivaram',
    name: 'Kanjeevaram',
    place: 'Kanchipuram · Tamil Nadu',
    era: 'since the Chola dynasty · 9th century',
    palette: ['#0E4D5C', '#C9A961', '#082052'],
    fact:
      'The body, the border, and the pallu are woven separately and then interlocked by hand at a join called the petni — meaning a Kanjeevaram is, in truth, three sarees fused into one.',
    image: '/story/kanjeevaram story.webp',
  },
  {
    id: 'mysore',
    name: 'Mysore Silk',
    place: 'Mysuru · Karnataka',
    era: 'since Tipu Sultan · 1780',
    palette: ['#1E1B3A', '#E2C98A', '#8C6B2F'],
    fact:
      'Tipu Sultan imported the silkworms from China in the 1780s to begin Karnataka’s own line of silk. Every genuine Mysore Silk today carries a gold-foil hologram — a state-issued promise of purity.',
    image: '/story/Mysore silk story.webp',
  },
  {
    id: 'mangalagiri',
    name: 'Mangalagiri',
    place: 'Mangalagiri · Andhra Pradesh',
    era: 'since the 15th century',
    palette: ['#C9A961', '#3A2A22', '#EDE3D0'],
    fact:
      'Woven at the foothills of the Mangalagiri temple, the saree carries a GI tag and a Nizam-era border. The cotton-silk blend is crisp enough to hold a pleat through a long day without an iron.',
    image: '/story/banarasi story.webp',
  },
  {
    id: 'pochampally',
    name: 'Pochampally',
    place: 'Bhoodan Pochampally · Telangana',
    era: 'since the 1950s land-gift villages',
    palette: ['#1E1B3A', '#082052', '#EDE3D0'],
    fact:
      'The Silk City of India. Every Pochampally is resist-tied and dyed before the loom even moves — the geometry only reveals itself once warp meets weft. A UNESCO-listed tradition.',
    image: '/story/banarasi story.webp',
  },
  {
    id: 'gadwal',
    name: 'Gadwal',
    place: 'Jogulamba Gadwal · Telangana',
    era: 'since the Krishnadevaraya court · 16th century',
    palette: ['#C9A961', '#8C6B2F', '#1E1B3A'],
    fact:
      'A Gadwal is two weaves in one saree — a cotton body wedded to a silk pallu and silk border by the native interlock join. Folded famously small; tradition says one can pass through a matchbox.',
    image: '/story/banarasi story.webp',
  },
  {
    id: 'patola',
    name: 'Patola',
    place: 'Patan · Gujarat',
    era: 'since the 12th century',
    palette: ['#082052', '#0E4D5C', '#E2C98A'],
    fact:
      'In a Patola, both warp and weft are tie-dyed before weaving — a technique called double ikat. Only three families in the world still know it. Six months to four years per saree, and the colour does not fade in three hundred years.',
    image: '/story/patola.webp',
  },
];

export function formatINR(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

// Sum live stock across every colour variant of a saree.
//   - `null`  → the saree has no variants, or every variant has an unknown
//               stock (e.g. legacy seed products). Treat as "unknown, assume
//               saleable"; the piece-level reservation at order time is the
//               final guard.
//   - `0`     → the admin has explicitly said every variant is empty. The
//               storefront must gate the sale (card overlay, disabled CTAs,
//               shop-store add refusal).
//   - `> 0`   → at least one colour is in stock. Variant-level OOS still
//               fires on the picked colour in ProductInfo.
// Values on each variant are overlaid server-side by overlayLiveStock in
// backend/src/routes/public.js, so this helper reads the live Piece count
// per variant and never the stale `variant.stock` denormalisation.
export function totalStock(saree: Saree): number | null {
  if (!saree.variants || saree.variants.length === 0) return null;
  let sum = 0;
  let anyKnown = false;
  for (const v of saree.variants) {
    if (typeof v.stock === 'number') {
      sum += v.stock;
      anyKnown = true;
    }
  }
  return anyKnown ? sum : null;
}

// `true` iff totalStock() returned 0 — i.e. the admin has published this
// saree with zero pieces across every variant. Used by cards, PDP CTAs
// and the cart store so "sold out" is one check everywhere.
export function isSoldOut(saree: Saree): boolean {
  return totalStock(saree) === 0;
}

// ── Colorways ─────────────────────────────────────────────────────────────
//
// Each saree is shown on the PDP with a short list of available colorways
// the customer can switch between. Real product variants would live in the
// SAREES data with their own SKUs and images; until that's wired up, we
// derive a deterministic 4–5 colorway set from the saree's existing
// `palette` plus a curated bank of common saree colors. This guarantees
// the PDP always has a populated swatch row without having to hand-author
// variants per saree.

export type Colorway = {
  id: string;
  name: string;
  hex: string;
};

// Full catalog of common heirloom saree colors with friendly names.
// Exported so the shop's Color filter and the PDP swatch row share one
// source of truth. Ordered by hue family so the rail reads as a colour
// wheel from warm to cool, with neutrals at the seams.
//
// Hex values are saturated enough that each colour reads as itself at the
// 32px swatch size — when the rail was previously rendered with muted
// heirloom tones, every primary looked like a different pastel.
export const STANDARD_COLORWAYS: Colorway[] = [
  // Reds
  { id: 'red', name: 'Red', hex: '#DC2626' },
  { id: 'maroon', name: 'Maroon', hex: '#7E1D1D' },
  { id: 'wine', name: 'Wine', hex: '#4A0815' },
  // Pinks
  { id: 'pink', name: 'Pink', hex: '#DB2777' },
  { id: 'magenta', name: 'Magenta', hex: '#A21CAF' },
  // Oranges / rust
  { id: 'orange', name: 'Orange', hex: '#F97316' },
  { id: 'rust', name: 'Rust', hex: '#C2410C' },
  // Yellows / golds
  { id: 'yellow', name: 'Yellow', hex: '#EAB308' },
  { id: 'mustard', name: 'Mustard', hex: '#A16207' },
  { id: 'gold', name: 'Gold', hex: '#DAA520' },
  // Neutrals
  { id: 'cream', name: 'Cream', hex: '#FEF3C7' },
  { id: 'ivory', name: 'Ivory', hex: '#F2E9D8' },
  { id: 'beige', name: 'Beige', hex: '#D6BD8C' },
  { id: 'white', name: 'White', hex: '#FFFFFF' },
  // Greens
  { id: 'mint', name: 'Mint', hex: '#34D399' },
  { id: 'green', name: 'Green', hex: '#16A34A' },
  { id: 'olive', name: 'Olive', hex: '#65A30D' },
  { id: 'forest', name: 'Forest', hex: '#166534' },
  // Blue-greens
  { id: 'teal', name: 'Teal', hex: '#0D9488' },
  { id: 'peacock', name: 'Peacock', hex: '#0E7490' },
  // Blues
  { id: 'sky', name: 'Sky Blue', hex: '#0EA5E9' },
  { id: 'blue', name: 'Blue', hex: '#2563EB' },
  { id: 'navy', name: 'Navy', hex: '#1E40AF' },
  { id: 'midnight', name: 'Midnight', hex: '#1E1B4B' },
  // Purples
  { id: 'lavender', name: 'Lavender', hex: '#C4B5FD' },
  { id: 'purple', name: 'Purple', hex: '#9333EA' },
  // Browns / blacks / grays
  { id: 'brown', name: 'Brown', hex: '#92400E' },
  { id: 'grey', name: 'Grey', hex: '#6B7280' },
  { id: 'black', name: 'Black', hex: '#000000' },
];

// RGB-distance helpers — also used by the shop Color filter and by the
// product-images colorway gallery, so kept here next to the colorway data.
function hexToRgbTriplet(hex: string): [number, number, number] {
  const h = hex.replace('#', '').padEnd(6, '0');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function rgbDist(a: string, b: string): number {
  const [r1, g1, b1] = hexToRgbTriplet(a);
  const [r2, g2, b2] = hexToRgbTriplet(b);
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

// Each saree belongs to EXACTLY ONE color group — the standard colorway
// whose hex is nearest to the saree's primary palette tone. This keeps
// the counts clean (sum of counts = catalog size) and avoids the overlap
// problems a threshold-based match has when the standard palette grows
// large enough that neighbouring colours fall within range of each other.
export function getSareeColorGroup(saree: Saree): string {
  const primary = saree.palette[0];
  if (!primary) return STANDARD_COLORWAYS[0].id;
  let bestId = STANDARD_COLORWAYS[0].id;
  let bestDist = Infinity;
  for (const c of STANDARD_COLORWAYS) {
    const d = rgbDist(primary, c.hex);
    if (d < bestDist) {
      bestDist = d;
      bestId = c.id;
    }
  }
  return bestId;
}

// True when the saree's home colour group matches the given colorway id.
export function sareeMatchesColor(saree: Saree, colorId: string): boolean {
  return getSareeColorGroup(saree) === colorId;
}

// Match a hex string to a known colorway name when possible (so the
// saree's own palette swatches get sensible labels). Falls back to a
// generic "Heirloom" / "Atelier" suffix if we don't recognise the tone.
function nameForHex(hex: string, fallbackIndex: number): string {
  const lower = hex.toLowerCase();
  const matchKnown = STANDARD_COLORWAYS.find((c) => c.hex.toLowerCase() === lower);
  if (matchKnown) return matchKnown.name;
  const suffixes = ['Atelier', 'Heirloom', 'Original', 'Signature'];
  return suffixes[fallbackIndex % suffixes.length];
}

export function getColorways(saree: Saree): Colorway[] {
  const seen = new Set<string>();
  const out: Colorway[] = [];

  // Admin-defined variants win — each one becomes a swatch with the exact
  // name the admin typed. Only variants with a hex AND a non-empty colour
  // name are usable as colour chips. Empty-colour variants belong to the
  // "no colour variant" products created via the bulk-upload path when
  // qty > 0 but colour was None — the admin UI renders those as a plain
  // Stock row, and the storefront should mirror that by showing no
  // picker at all. When the admin has defined variants, we DON'T pad
  // with standards — the picker reflects exactly what's in stock, or
  // stays empty for variant-less products.
  if (saree.variants && saree.variants.length) {
    for (const v of saree.variants) {
      const key = (v.hex || '').toLowerCase();
      if (!key || !v.colour || seen.has(key)) continue;
      seen.add(key);
      out.push({ id: v.id || `variant-${out.length}`, name: v.colour, hex: key });
    }
    // Return whatever we gathered — including an empty array. Falling
    // through to the palette fallback below would surface the standard
    // heirloom swatches on a product the admin explicitly created with
    // no colour variants, which is the surprise we're avoiding.
    return out;
  }

  // Fallback (static sarees only): start with the saree's own palette…
  saree.palette.forEach((hex, i) => {
    const key = hex.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ id: `palette-${i}`, name: nameForHex(hex, i), hex: key });
  });

  // …then top up with curated standards so every PDP shows ~5 options.
  for (const c of STANDARD_COLORWAYS) {
    if (out.length >= 5) break;
    const key = c.hex.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(c);
  }
  return out;
}
