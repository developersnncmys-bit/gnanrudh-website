import type { Metadata } from 'next';

// F17 (NNC/DEV/HGR/081226): /account, /account/orders and /account/addresses
// are per-visitor pages that were reusing the homepage title + description
// and were indexable. Adding metadata here at the segment layout level
// applies the `noindex, follow` rule to every child route without needing
// to convert each client-component page.tsx into a server component.
export const metadata: Metadata = {
  title: 'Your Account',
  robots: { index: false, follow: true },
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return children;
}
