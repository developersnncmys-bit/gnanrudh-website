import type { Metadata, Viewport } from 'next';
import { Italiana, Raleway } from 'next/font/google';
import SmoothScroll from '@/components/SmoothScroll';
import AudioProvider from '@/components/AudioProvider';
import SiteShell from '@/components/SiteShell';
import PromoSplash from '@/components/promo/PromoSplash';
import { ShopProvider } from '@/lib/shop-store';
import { AuthProvider } from '@/lib/auth';
import './globals.css';

// ── Brand typography ─────────────────────────────────────────────────────
//
// Italiana — primary display / headline face. Tall, thin editorial
// serif with couture-poster proportions; used for every section
// heading and hero title across the site. Single-weight (400) — any
// font-semibold / font-bold applied to headings falls back to the
// browser's synthesised weight, which still reads cleanly on Italiana.
// `adjustFontFallback: false` turns off Next's build-time fetch of
// Google-Fonts CSS metadata used to synthesize an exact-metric fallback
// font. That extra fetch intermittently returns null on Vercel's build
// sandbox and crashes the build with `Cannot read properties of null
// (reading '1')` inside nextFontGoogleFontLoader / Promise.all. Disabling
// it keeps the real Italiana/Raleway webfonts loading unchanged — only
// the synthesized fallback (which most visitors never see once the
// woff2 lands) is skipped.
const display = Italiana({
  weight: ['400'],
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
  adjustFontFallback: false,
});

// Raleway — secondary body / UI face. Elegant geometric sans with tall
// x-height and refined thin-to-bold range; pairs cleanly with Black
// Mango's display serif. Ships every weight, so the full 300–700 ramp
// is loaded to honour existing font-medium / font-semibold utilities.
const sans = Raleway({
  weight: ['300', '400', '500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
  adjustFontFallback: false,
});

// `--font-hero` used to be a second Italiana instance. Calling `Italiana(...)`
// twice in the same module silently caused Next's font loader to drop one
// of the three `.variable` classes from the <html> tag, which in turn made
// `var(--font-sans)` resolve to nothing and the whole site fall back to
// the browser default (Times New Roman on Windows Chrome). Aliased in CSS
// to `var(--font-display)` instead — see globals.css `:root { --font-hero }`.

export const metadata: Metadata = {
  // F07 (NNC/DEV/HGR/081226): metadataBase makes every relative
  // alternates.canonical / openGraph URL in per-page metadata resolve
  // against the production host. Without it, Next falls back to
  // localhost on preview builds and emits garbage canonicals.
  metadataBase: new URL('https://houseofgnanrudh.com'),
  // F22: standardised "{Page topic} | House of GnanRudh" pattern.
  // Pages set the topic half via `title: 'Topic'`; the template
  // supplies the brand. Homepage uses the full default below.
  title: {
    default: 'Handloom Silk Sarees Online | House of GnanRudh',
    template: '%s | House of GnanRudh',
  },
  description:
    'Shop hand-woven Banarasi, Jamdani, Kota and handloom cotton sarees from House of GnanRudh, Nellore. Free shipping across India, worldwide delivery.',
  // Homepage canonical. Every other route overrides this via its own
  // `alternates.canonical: '/<path>'` — F07 one-canonical-per-page rule.
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: 'House of GnanRudh',
    locale: 'en_IN',
  },
  twitter: { card: 'summary_large_image' },
  icons: {
    // Favicon on a baked-in brand-green tile (#012d20, 512×512, 8% padding).
    // Flat brand surface keeps the crest on-brand and readable against both
    // light and dark browser-tab chrome where a transparent PNG would
    // otherwise collide with the user's theme.
    icon: [{ url: '/fav-icon-green.png', type: 'image/png' }],
    shortcut: [{ url: '/fav-icon-green.png' }],
    apple: [{ url: '/fav-icon-green.png' }],
  },
};

export const viewport: Viewport = {
  // `width` and `initialScale` are required for mobile responsiveness.
  // When `viewport` is exported, Next.js generates the <meta name="viewport">
  // tag from ONLY the properties listed here — omitting these falls back to
  // the browser's default 980px layout viewport, which renders the desktop
  // layout on phones and breaks every breakpoint.
  width: 'device-width',
  initialScale: 1,
  themeColor: '#FDF6EC',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${sans.variable}`}
    >
      <body className="bg-ivory text-ink">
        <AuthProvider>
          <ShopProvider>
            <AudioProvider>
              <SmoothScroll>
                <SiteShell>{children}</SiteShell>
              </SmoothScroll>
              <PromoSplash />
            </AudioProvider>
          </ShopProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
