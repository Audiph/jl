import type { Metadata } from 'next';
import { ProtoLoader } from './loader';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

const HeroProtoPage = () => <ProtoLoader />;

export default HeroProtoPage;
