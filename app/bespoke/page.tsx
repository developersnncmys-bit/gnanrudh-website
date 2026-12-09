import type { Metadata } from 'next';
import BespokeView from '@/components/bespoke/BespokeView';

export const metadata: Metadata = {
  title: 'Custom Hand-Woven Sarees, Bespoke',
  description:
    'Commission a saree woven only for you. Choose weave, colours, motifs and zari. 12 to 16 week lead time, insured delivery.',
  alternates: { canonical: '/bespoke' },
};

export default function BespokePage() {
  return <BespokeView />;
}
