import type { Metadata } from 'next';
import { Gallery } from '@/components/system/Gallery';
import '@/styles/system.css';

export const metadata: Metadata = { title: 'Design system - Reflex', robots: { index: false } };

export default function SystemPage() {
  return <Gallery />;
}
