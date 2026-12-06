import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Account Access',
  description: 'Sign in or create an account to manage your CartNova orders.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}
