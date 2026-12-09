// F01 (NNC/DEV/HGR/081226): /robots.txt was serving the HTML 404 page, so
// Google saw no sitemap pointer and no crawl rules. Next's MetadataRoute.Robots
// renders the right Content-Type (text/plain) and stays in sync with the
// sitemap route below.
import type { MetadataRoute } from 'next';

const SITE = 'https://houseofgnanrudh.com';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Private account pages, server API proxy, the wishlist query
        // string, cart, checkout and the search results page should
        // never enter the index — all return per-visitor state that
        // dilutes the real catalogue rankings if crawled.
        disallow: [
          '/account',
          '/api/',
          '/cart',
          '/checkout',
          '/*?wishlist=',
          '/search',
        ],
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
