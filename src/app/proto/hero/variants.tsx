import { Button } from '../../../components/button';
import { Container } from '../../../components/container';
import { DimensionLine } from '../../../components/dimension-line';
import { HeroHeadline } from '../../../components/hero-headline';
import { SectionHeading } from '../../../components/section-heading';
import { TextLink } from '../../../components/text-link';
import {
  countWords,
  HeroText,
  LinkLabel,
  WorkText,
  wordCountLabel,
} from '../../../copy';
import { IntroClass } from '../../../motion/settings';
import { Route } from '../../../routes';
import { CONTACT_MAILTO } from '../../../site';
import { Treatment } from './controls';

enum EntryName {
  Continue = 'Continue',
  MarysLandFarm = 'Mary’s Land Farm',
  Ravel = 'ravel',
}

const WORD_COUNT = wordCountLabel(countWords(HeroText.Headline));

const Headline = () => <HeroHeadline>{HeroText.Headline}</HeroHeadline>;

const HorizontalLine = () => (
  <div className={`mt-6 ${IntroClass.Line}`}>
    <DimensionLine value={WORD_COUNT} />
  </div>
);

const ContainerTreatment = () => (
  <>
    <Headline />
    <HorizontalLine />
  </>
);

const MeasureTreatment = () => (
  <div className="proto-measure">
    <Headline />
    <HorizontalLine />
  </div>
);

const MarginTreatment = () => (
  <div className="proto-margin">
    <Headline />
    <p className="proto-margin-line proto-line-down text-primary">
      <span aria-hidden="true" className="proto-rule-group">
        <span className="proto-tick" />
        <span className="proto-rule" />
      </span>
      <span className="proto-margin-value font-mono text-label uppercase tabular-nums">
        {WORD_COUNT}
      </span>
      <span aria-hidden="true" className="proto-rule-group">
        <span className="proto-rule" />
        <span className="proto-tick" />
      </span>
    </p>
  </div>
);

const TREATMENT_VIEWS: Readonly<Record<Treatment, () => React.JSX.Element>> = {
  [Treatment.Container]: ContainerTreatment,
  [Treatment.Measure]: MeasureTreatment,
  [Treatment.Margin]: MarginTreatment,
};

interface HeroProps {
  readonly treatment: Treatment;
}

export const Hero = ({ treatment }: HeroProps) => {
  const View = TREATMENT_VIEWS[treatment];
  return (
    <section
      className={`-mt-header flex min-h-svh flex-col justify-center pt-header ${IntroClass.Play}`}
    >
      <Container>
        <div className="py-16">
          <View />
          <p className="mt-8 max-w-prose text-body-lg text-pretty">
            {HeroText.Body}
          </p>
          <div
            className={`mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 ${IntroClass.Actions}`}
          >
            <Button href={CONTACT_MAILTO}>{LinkLabel.WriteToMe}</Button>
            <TextLink href={Route.Resume}>{LinkLabel.ReadResume}</TextLink>
          </div>
        </div>
      </Container>
    </section>
  );
};

export const WorkContext = () => (
  <div className="py-16 md:py-24">
    <Container>
      <SectionHeading>{WorkText.Heading}</SectionHeading>
      <p className="mt-6 max-w-prose text-body text-pretty">{WorkText.Body}</p>
      <ul className="mt-12 grid gap-10">
        {Object.values(EntryName).map((name) => (
          <li key={name} className="border-t border-border pt-6">
            <h3 className="text-heading">{name}</h3>
          </li>
        ))}
      </ul>
    </Container>
  </div>
);
