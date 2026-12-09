import type { Metadata } from 'next';
import ContactView from '@/components/contact/ContactView';
import LegalShell from '@/components/legal/LegalShell';
import { fetchCmsPage } from '@/lib/cms';
import { parseCmsBody, isStubBody } from '@/lib/cms-markdown';

export const metadata: Metadata = {
  title: 'Contact Us',
  description:
    'Call +91 81063 91919, email care@houseofgnanrudh.com or visit our Nellore store. Our care team replies within one working day.',
  alternates: { canonical: '/contact' },
};

// Admin CMS page name — must match the label used in the admin seed /
// Storefront pages table. When the admin writes a non-stub body we render
// it via LegalShell; otherwise the bespoke ContactView takes over.
const CMS_NAME = 'Contact';

export default async function ContactPage() {
  const page = await fetchCmsPage(CMS_NAME);
  const useCms = page && !isStubBody(page.body);
  if (useCms) {
    const parsed = parseCmsBody(page.body || '');
    return (
      <LegalShell
        title={page.name || 'Contact Us'}
        lastUpdated={page.updated || ''}
        intro={parsed.intro}
        sections={parsed.sections}
      />
    );
  }
  return <ContactView />;
}
