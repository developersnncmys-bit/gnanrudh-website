// F02 (NNC/DEV/HGR/081226): the storefront had no sitemap, so Googlebot
// could only find products it managed to crawl off the homepage HTML —
// which is empty until client-side React fetches the catalogue. Build
// a real sitemap by pulling the same `/api/public/*` endpoints the
// store uses, revalidated hourly so new publishes land within the next
// Google re-fetch cycle.
import type { MetadataRoute } from 'next';
import { productsApi, categoriesApi } from '@/lib/api';
import { BLOG_POSTS } from '@/lib/blog';

const SITE = 'https://houseofgnanrudh.com';

// F05 safety net: anything priced under this is a test product that
// slipped through the admin's hiding step. Keeps obvious ₹1 / ₹2 rows
// out of Google Shopping until the server-side price guard lands.
const MIN_PUBLIC_PRICE = 500;

export const revalidate = 3600;

type SitemapEntry = MetadataRoute.Sitemap[number];

const staticPages: SitemapEntry[] = [
  { url: `${SITE}/`,            changeFrequency: 'weekly', priority: 1.0 },
  { url: `${SITE}/shop`,        changeFrequency: 'daily',  priority: 0.9 },
  { url: `${SITE}/stores`,      changeFrequency: 'monthly', priority: 0.8 },
  { url: `${SITE}/about`,       changeFrequency: 'monthly', priority: 0.6 },
  { url: `${SITE}/bespoke`,     changeFrequency: 'monthly', priority: 0.7 },
  { url: `${SITE}/care`,        changeFrequency: 'monthly', priority: 0.5 },
  { url: `${SITE}/blog`,        changeFrequency: 'weekly',  priority: 0.6 },
  { url: `${SITE}/contact`,     changeFrequency: 'monthly', priority: 0.6 },
  { url: `${SITE}/shipping`,    changeFrequency: 'monthly', priority: 0.4 },
  { url: `${SITE}/returns`,     changeFrequency: 'monthly', priority: 0.4 },
  { url: `${SITE}/gst-policy`,  changeFrequency: 'monthly', priority: 0.3 },
  { url: `${SITE}/privacy`,     changeFrequency: 'monthly', priority: 0.3 },
  { url: `${SITE}/terms`,       changeFrequency: 'monthly', priority: 0.3 },
];

async function fetchAllProducts() {
  // Backend caps public lists at parsePublicPaging's limit. Walk pages
  // until we see a short response rather than trusting `total` — the
  // doc flagged "some endpoints lie about total" and the sitemap must
  // not silently drop live products.
  const out: Awaited<ReturnType<typeof productsApi.list>>['items'] = [];
  const page = 200;
  for (let skip = 0; skip < 5000; skip += page) {
    const batch = await productsApi.list({ limit: page, skip });
    out.push(...batch.items);
    if (batch.items.length < page) break;
  }
  return out;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let products: Awaited<ReturnType<typeof fetchAllProducts>> = [];
  let categories: Awaited<ReturnType<typeof categoriesApi.list>>['items'] = [];

  // Soft-fail each API call independently. If the backend is down
  // during a build, we still ship the static portion rather than
  // dropping the whole sitemap.
  try { products = await fetchAllProducts(); } catch { /* keep going */ }
  try { categories = (await categoriesApi.list()).items; } catch { /* keep going */ }

  const productEntries: SitemapEntry[] = products
    .filter((p) => p.status === 'Active' && (p.price ?? 0) >= MIN_PUBLIC_PRICE)
    .map((p) => ({
      url: `${SITE}/shop/${p._id}`,
      lastModified: p.created,
      changeFrequency: 'weekly',
      priority: 0.7,
    }));

  // `/shop?cat=<id>` is the current category URL pattern until F08
  // lands dedicated /sarees/[category] routes. Including the current
  // pattern here lets Google discover category landings today without
  // committing to a URL scheme that still needs SEO sign-off.
  const categoryEntries: SitemapEntry[] = categories
    .filter((c) => c.visible)
    .map((c) => ({
      url: `${SITE}/shop?cat=${c._id}`,
      changeFrequency: 'weekly',
      priority: 0.6,
    }));

  const blogEntries: SitemapEntry[] = BLOG_POSTS.map((post) => ({
    url: `${SITE}/blog/${post.slug}`,
    lastModified: post.publishedAt,
    changeFrequency: 'monthly',
    priority: 0.5,
  }));

  return [...staticPages, ...categoryEntries, ...productEntries, ...blogEntries];
}
