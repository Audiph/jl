import type { Metadata } from 'next';
import type { ReactNode } from 'react';

interface RootLayoutProps {
  readonly children: ReactNode;
}

export const metadata: Metadata = {
  title: 'Jeff Lagarde',
};

const RootLayout = ({ children }: RootLayoutProps) => (
  <html lang="en">
    <body>{children}</body>
  </html>
);

export default RootLayout;
