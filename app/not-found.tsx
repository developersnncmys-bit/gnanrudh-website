import Link from 'next/link';

// Marker class `is-404-page` is picked up by globals.css via `html:has(...)`
// to hide the global <header>/<footer>/BackToTop/promo splash and strip the
// top padding the SiteShell reserves for the fixed nav. Rendered in the SSR
// output so the chrome never flashes before hydration.

export default function NotFound() {
  return (
    <div className="is-404-page min-h-screen flex items-center justify-center bg-ivory text-ink px-6">
      <div className="text-center max-w-md">
        <div className="font-[family-name:var(--font-display)] text-[96px] leading-none text-ink/70">
          404
        </div>
        <h1 className="mt-4 text-xl font-medium">This page could not be found.</h1>
        <p className="mt-2 text-sm text-ink/60">
          The link may be broken or the item may no longer be available.
        </p>
        <Link
          href="/"
          className="inline-block mt-6 px-5 py-2.5 text-sm tracking-wide bg-ink text-ivory hover:bg-ink/90 transition-colors"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
