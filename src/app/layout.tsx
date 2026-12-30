import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Column } from '../components/column';
import { RouteFocus } from '../components/route-focus';
import { RouteTop } from '../components/route-top';
import { TopRow } from '../components/top-row';
import { PROFILE } from '../content/profile';
import { buildMonth } from '../content/build-month';
import { footerLine, LinkLabel, titleTemplate } from '../copy';
import { FOCUS_TARGET_CLASS, FOCUS_TARGET_TAB_INDEX } from '../focus';
import { MotionProvider } from '../motion/motion-provider';
import { MAIN_ID } from '../routes';
import { SITE_URL } from '../site';
import { ThemeColor } from '../theme';
import { inter, plexMono } from './fonts';
import './globals.css';

interface RootLayoutProps {
  readonly children: ReactNode;
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { template: titleTemplate(PROFILE.name), default: PROFILE.name },
  openGraph: { siteName: PROFILE.name, type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: ThemeColor.Light },
    { media: '(prefers-color-scheme: dark)', color: ThemeColor.Dark },
  ],
  colorScheme: 'light dark',
};

const RootLayout = ({ children }: RootLayoutProps) => (
  <html lang="en" className={`${inter.variable} ${plexMono.variable}`}>
    <body className="flex min-h-svh flex-col type-body antialiased">
      <header className="relative">
        <Column>
          <a
            href={`#${MAIN_ID}`}
            className="absolute top-1 inline-flex min-h-11 -translate-y-20 items-center rounded-link focus:translate-y-0 print:hidden"
          >
            {LinkLabel.SkipToContent}
          </a>
          <TopRow />
        </Column>
      </header>
      <MotionProvider>
        <main
          id={MAIN_ID}
          tabIndex={FOCUS_TARGET_TAB_INDEX}
          className={`flex-1 ${FOCUS_TARGET_CLASS}`}
        >
          {children}
        </main>
        <footer className="pt-24 print:hidden">
          <Column>
            <div className="flex justify-between gap-6 border-t border-border pt-5 pb-24 text-muted-foreground sm:pb-40">
              <p>{footerLine(PROFILE.name, buildMonth().year)}</p>
              <p className="type-value">{PROFILE.timeZone}</p>
            </div>
          </Column>
        </footer>
        <RouteTop />
        <RouteFocus />
      </MotionProvider>
    </body>
  </html>
);

export default RootLayout;
