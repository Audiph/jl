import type { MetadataRoute } from 'next';
import { Route } from '../routes';
import { siteAddress } from '../site';

export const dynamic = 'force-static';

const robots = (): MetadataRoute.Robots => ({
  rules: { userAgent: '*', allow: Route.Home },
  sitemap: siteAddress(Route.Sitemap),
});

export default robots;
