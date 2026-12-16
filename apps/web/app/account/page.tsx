import type { Metadata } from 'next';
import { Account } from '@/components/account/Account';
import '@/styles/account.css';

export const metadata: Metadata = { title: 'Your account - Reflex', robots: { index: false } };

export default function AccountPage() {
  return <Account />;
}
