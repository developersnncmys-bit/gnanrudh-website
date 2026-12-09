import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { API_URL, type ServerProduct } from '@/lib/api';
import { mapProductToSaree } from '@/lib/transforms';
import ProductDetail from '@/components/shop/ProductDetail';

type Props = { params: Promise<{ id: string }> };

// Live catalogue only — no static fallback. Any failure (404, network, bad
// payload) returns null, which the page function below turns into a 404.
// NOTE on caching: the PDP intentionally bypasses Next's data cache. Stock
// is overlaid from live Piece counts on every /api/public/products/:id
// response, and the admin can flip a variant to zero with one scan at the
// packing bench. A 60-second revalidate window — the previous default —
// meant the storefront kept showing "Selling Fast · 3 left · Add to Cart"
// for a minute after the admin had already shipped the last piece. That's
// worse than a cache miss. `cache: 'no-store'` makes every PDP request hit
// the backend; the backend already serves it in a single lean find +
// aggregate, so the cost is a few ms per visit.
async function loadSaree(id: string) {
  try {
    const res = await fetch(`${API_URL}/api/public/products/${encodeURIComponent(id)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const p: ServerProduct = await res.json();
    return mapProductToSaree(p);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const saree = await loadSaree(id);
  // F24: a real 404 needs its own metadata so the root template doesn't
  // stamp "Not Found | House of GnanRudh" on top of Next's default
  // "404" title. The notFound() in the page function returns the right
  // HTTP status; this just gives the tab a clean label.
  if (!saree) return { title: 'Not Found', robots: { index: false, follow: false } };
  // F07 + F12 (NNC/DEV/HGR/081226): self-canonical + full social
  // preview on every PDP. Before this, product shares to WhatsApp /
  // Facebook / X showed only the title (no image, no price), and the
  // page carried no canonical so Google risked collapsing duplicates
  // reached via filter / tracking query strings into one random
  // variant.
  // Colour label: prefer the admin-authored `details.colourLabel` (e.g.
  // "Peacock blue with gold zari"), fall back to the first variant's
  // colour name ("Cream"), and finally to the product name so the title
  // still reads naturally when neither is set.
  const variantColour = saree.variants?.[0]?.colour || '';
  const colour = saree.details?.colourLabel || variantColour || saree.name;
  // Avoid repeating the colour in the title when the admin already baked
  // it into the product name (e.g. "Ivory Banarasi with gold pallu").
  const colourChunk = saree.name.toLowerCase().includes(colour.toLowerCase())
    ? ''
    : `, ${colour}`;
  const title = `${saree.name}${colourChunk} ${saree.weave || ''} Saree`.replace(/\s+/g, ' ').trim();
  const description = saree.story
    || `${saree.weave || 'Handloom'} saree in ${colour}. ₹${Number(saree.price).toLocaleString('en-IN')}. Free shipping across India from House of GnanRudh.`;
  const canonical = `/shop/${id}`;
  // `imageUrls` is the full gallery; `image` is the hero fallback for
  // the card grid. Either can be empty when the admin hasn't uploaded
  // photos yet — the Open Graph card simply omits the preview image
  // in that case rather than shipping a placeholder.
  const firstImage = saree.imageUrls?.[0] || saree.image || undefined;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      url: canonical,
      title,
      description,
      images: firstImage ? [{ url: firstImage, width: 1200, height: 1200, alt: title }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: firstImage ? [firstImage] : undefined,
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const saree = await loadSaree(id);
  if (!saree) notFound();
  return <ProductDetail saree={saree} />;
}
