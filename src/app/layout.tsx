import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Container } from '../components/container';
import { NavLink } from '../components/nav-link';
import { RouteFocus } from '../components/route-focus';
import { PROFILE } from '../content/profile';
import { buildMonth } from '../content/build-month';
import { footerLine, LinkLabel, titleTemplate } from '../copy';
import { FOCUS_TARGET_CLASS, FOCUS_TARGET_TAB_INDEX } from '../focus';
import { MotionProvider } from '../motion/motion-provider';
import { MAIN_ID, Route } from '../routes';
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
    <body className="flex min-h-svh flex-col type-body">
      <header className="fixed inset-x-0 top-0 z-header flex h-header items-center bg-background/80 backdrop-blur-header print:hidden solid-header:border-b solid-header:border-border solid-header:bg-background solid-header:backdrop-blur-none">
        <a
          href={`#${MAIN_ID}`}
          className="absolute top-1.5 left-6 inline-flex min-h-11 -translate-y-20 items-center bg-background px-3 type-body focus:translate-y-0 md:left-12 print:hidden"
        >
          {LinkLabel.SkipToContent}
        </a>
        <Container>
          <nav>
            <ul className="-mx-3 flex items-center">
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
        <main
          id={MAIN_ID}
          tabIndex={FOCUS_TARGET_TAB_INDEX}
          className={`flex-1 pt-header print:pt-0 ${FOCUS_TARGET_CLASS}`}
        >
          {children}
        </main>
        <footer className="print:hidden">
          <Container>
            <p className="py-8 type-small text-muted-foreground">
              {footerLine(PROFILE.name, buildMonth().year)}
            </p>
          </Container>
        </footer>
        <RouteFocus />
      </MotionProvider>
    </body>
  </html>
);

export default RootLayout;
