import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SITE_URL } from '../site';
import './globals.css';

interface RootLayoutProps {
  readonly children: ReactNode;
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Jeff Lagarde',
};

const RootLayout = ({ children }: RootLayoutProps) => (
  <html lang="en">
    <body>{children}</body>
  </html>
);

export default RootLayout;
