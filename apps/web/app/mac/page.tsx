import type { Metadata } from 'next';
import { MacPrototype } from '@/components/mac/MacPrototype';
import '@/styles/mac.css';

export const metadata: Metadata = { title: 'Mac app screens - Reflex', robots: { index: false } };

export default function MacPage() {
  return <MacPrototype />;
}
