'use client';

import dynamic from 'next/dynamic';

const Harness = dynamic(
  () => import('./harness').then((module) => module.Harness),
  { ssr: false },
);

export const ProtoLoader = () => <Harness />;
