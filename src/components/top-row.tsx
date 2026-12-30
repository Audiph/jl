import Image from 'next/image';
import portrait from '../content/portrait-small.webp';
import { PROFILE } from '../content/profile';
import { LandmarkLabel, LinkLabel, ResumeText } from '../copy';
import { Route } from '../routes';
import { NavLink } from './nav-link';
import { SiteIdentity } from './site-identity';

interface NavItem {
  readonly href: Route;
  readonly label: LinkLabel;
}

const NAV_ITEMS: ReadonlyArray<NavItem> = [
  { href: Route.Work, label: LinkLabel.Work },
  { href: Route.Resume, label: LinkLabel.Resume },
];

export const TopRow = () => (
  <div className="flex flex-col items-start gap-x-3 gap-y-4 pt-12 xs:flex-row xs:flex-wrap xs:items-center xs:justify-between sm:pt-24 print:pt-0">
    <SiteIdentity
      name={PROFILE.name}
      role={ResumeText.Role}
      photograph={
        <Image
          src={portrait.src}
          width={portrait.width}
          height={portrait.height}
          alt=""
          loading="eager"
          className="size-10 rounded-full outline-1 -outline-offset-1 outline-border"
        />
      }
    />
    <nav aria-label={LandmarkLabel.Main} className="print:hidden">
      <ul role="list" className="flex gap-5">
        {NAV_ITEMS.map((item) => (
          <li key={item.href}>
            <NavLink href={item.href}>{item.label}</NavLink>
          </li>
        ))}
      </ul>
    </nav>
  </div>
);
