import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Container } from '../components/container';
import { NavLink } from '../components/nav-link';
import { PROFILE } from '../content/profile';
import { buildMonth } from '../content/build-month';
import { footerLine, LinkLabel, titleTemplate } from '../copy';
import { MotionProvider } from '../motion/motion-provider';
import { SmootherElementId } from '../motion/settings';
import { Route } from '../routes';
import { SITE_URL } from '../site';
import { THEME_COLOR } from '../theme';
import { archivo, plexMono } from './fonts';
import './globals.css';

interface RootLayoutProps {
  readonly children: ReactNode;
}

interface NavItem {
  readonly href: Route;
  readonly label: LinkLabel;
  readonly shortLabel?: LinkLabel;
}

const MAIN_ID = 'content';

const NAV_ITEMS: ReadonlyArray<NavItem> = [
  { href: Route.Home, label: LinkLabel.Home, shortLabel: LinkLabel.HomeShort },
  { href: Route.Work, label: LinkLabel.Work },
  { href: Route.Resume, label: LinkLabel.Resume },
  { href: Route.Contact, label: LinkLabel.WriteToMe },
];

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { template: titleTemplate(PROFILE.name), default: PROFILE.name },
  openGraph: { siteName: PROFILE.name, type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: THEME_COLOR,
  colorScheme: 'light',
};

const RootLayout = ({ children }: RootLayoutProps) => (
  <html lang="en" className={`${archivo.variable} ${plexMono.variable}`}>
    <body className="text-body">
      <header className="fixed inset-x-0 top-0 z-header flex h-header items-center border-b border-border bg-background print:hidden">
        <a
          href={`#${MAIN_ID}`}
          className="absolute top-1.5 left-6 inline-flex min-h-11 -translate-y-20 items-center bg-background px-3 text-body focus:translate-y-0 md:left-12 print:hidden"
        >
          {LinkLabel.SkipToContent}
        </a>
        <Container>
          <nav>
            <ul className="-mx-2 flex items-center">
              {NAV_ITEMS.map((item) => (
                <li key={item.href} className="first:mr-auto">
                  <NavLink href={item.href} shortLabel={item.shortLabel}>
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </Container>
      </header>
      <MotionProvider>
        <div id={SmootherElementId.Wrapper}>
          <div id={SmootherElementId.Content}>
            <main
              id={MAIN_ID}
              tabIndex={-1}
              className="pt-header focus:outline-none print:pt-0"
            >
              {children}
            </main>
            <footer className="border-t border-border print:hidden">
              <Container>
                <p className="py-8 text-body text-muted-foreground">
                  {footerLine(PROFILE.name, buildMonth().year)}
                </p>
              </Container>
            </footer>
          </div>
        </div>
      </MotionProvider>
    </body>
  </html>
);

export default RootLayout;
