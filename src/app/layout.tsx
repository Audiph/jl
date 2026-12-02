import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SITE_URL } from '../site';
import { archivo, plexMono } from './fonts';
import './globals.css';

interface RootLayoutProps {
  readonly children: ReactNode;
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Jeff Lagarde',
};

const RootLayout = ({ children }: RootLayoutProps) => (
  <html lang="en" className={`${archivo.variable} ${plexMono.variable}`}>
    <body>{children}</body>
  </html>
);

export default RootLayout;
