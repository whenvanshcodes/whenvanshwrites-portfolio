import type { Metadata } from 'next';
import CanopyConcept from '../../components/canopy-concept';

export const metadata: Metadata = {
  title: 'Portfolio concept — Vansh Bhati',
  description: 'A visual direction for Vansh Bhati’s professional portfolio and interactive 3D world.',
  robots: { index: false, follow: false },
};

export default function ConceptPage() {
  return <CanopyConcept />;
}
