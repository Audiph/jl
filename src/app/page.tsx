import type { Metadata } from 'next';
import { Button } from '../components/button';
import { Container } from '../components/container';
import { DimensionLine } from '../components/dimension-line';
import { TextLink } from '../components/text-link';
import { countWords, HeroText, LinkLabel, wordCountLabel } from '../copy';
import { Route } from '../routes';
import { CONTACT_MAILTO } from '../site';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

const HomePage = () => (
  <section className="-mt-header flex min-h-svh flex-col justify-center pt-header">
    <Container>
      <div className="py-16">
        <h1 className="text-display font-stretch-condensed text-balance">
          {HeroText.Headline}
        </h1>
        <div className="mt-6">
          <DimensionLine
            value={wordCountLabel(countWords(HeroText.Headline))}
          />
        </div>
        <p className="mt-8 max-w-prose text-body-lg text-pretty">
          {HeroText.Body}
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Button href={CONTACT_MAILTO}>{LinkLabel.WriteToMe}</Button>
          <TextLink href={Route.Resume}>{LinkLabel.ReadResume}</TextLink>
        </div>
      </div>
    </Container>
  </section>
);

export default HomePage;
