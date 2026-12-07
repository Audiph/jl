import type { MetadataRoute } from 'next';
import { STUDIES } from '../content/studies';
import { Route, studyRoute } from '../routes';
import { siteAddress } from '../site';

export const dynamic = 'force-static';

const sitemap = (): MetadataRoute.Sitemap =>
  [
    Route.Home,
    ...STUDIES.map((study) => studyRoute(study.slug)),
    Route.Resume,
  ].map((route) => ({ url: siteAddress(route) }));

export default sitemap;
