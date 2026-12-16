import type { Metadata } from 'next';
import { SignIn } from '@/components/account/SignIn';
import '@/styles/account.css';

export const metadata: Metadata = { title: 'Sign in - Reflex', robots: { index: false } };

export default function SignInPage() {
  return <SignIn />;
}
