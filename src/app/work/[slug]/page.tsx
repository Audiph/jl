import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { CAPTURE_FRAME } from '../../../components/capture-frame';
import { ContactBlock } from '../../../components/contact-block';
import { Container } from '../../../components/container';
import { DimensionLine } from '../../../components/dimension-line';
import {
  HeadingLevel,
  SectionHeading,
} from '../../../components/section-heading';
import { StudyIntro } from '../../../components/study-intro';
import { TextLink } from '../../../components/text-link';
import { CAPTURES } from '../../../content/captures';
import { nextStudy, type Study, STUDIES } from '../../../content/studies';
import { STUDY_BODIES } from '../../../content/study-bodies';
import {
  CAPTURE_ALT,
  ContactText,
  countWords,
  StudyText,
  studyFacts,
  STUDY_DESCRIPTIONS,
  studyParts,
  valueText,
  WORK_ENTRY_VALUES,
} from '../../../copy';
import { IntroClass } from '../../../motion/settings';
import { studyRoute } from '../../../routes';

export const dynamicParams = false;

interface StudyParams {
  readonly slug: string;
}

interface StudyPageProps {
  readonly params: Promise<StudyParams>;
}

const NEXT_STUDY_LABEL_ID = 'next-study';

export const generateStaticParams = (): StudyParams[] =>
  STUDIES.map((study) => ({ slug: study.slug }));

const studyOf = async (params: Promise<StudyParams>): Promise<Study> => {
  const { slug } = await params;
  return STUDIES.find((candidate) => candidate.slug === slug) ?? notFound();
};

export const generateMetadata = async ({
  params,
}: StudyPageProps): Promise<Metadata> => {
  const study = await studyOf(params);
  return {
    title: study.title,
    description: STUDY_DESCRIPTIONS[study.slug],
    alternates: { canonical: studyRoute(study.slug) },
  };
};

const StudyPage = async ({ params }: StudyPageProps) => {
  const study = await studyOf(params);
  const { src, width, height } = CAPTURES[study.slug];
  const next = nextStudy(STUDIES, study);
  return (
    <>
      <StudyIntro
        key={study.slug}
        route={studyRoute(study.slug)}
        wordCount={countWords(study.title)}
      >
        <Container>
          <div className="grid gap-12 md:grid-cols-2 md:items-start">
            <div>
              <SectionHeading level={HeadingLevel.Page}>
                {study.title}
              </SectionHeading>
              <dl className={`mt-8 flex flex-col gap-4 ${IntroClass.Actions}`}>
                {studyFacts(study).map((fact) => (
                  <div key={fact.label}>
                    <dt className="font-mono text-label text-muted-foreground uppercase">
                      {fact.label}
                    </dt>
                    <dd className="mt-1 text-body">
                      {fact.href === undefined ? (
                        fact.value
                      ) : (
                        <TextLink href={fact.href}>{fact.value}</TextLink>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className={`mt-8 ${IntroClass.Line}`}>
                <DimensionLine
                  value={valueText(WORK_ENTRY_VALUES[study.slug])}
                />
              </div>
            </div>
            <div className={`${CAPTURE_FRAME} ${IntroClass.Capture}`}>
              <Image
                src={src}
                width={width}
                height={height}
                alt={CAPTURE_ALT[study.slug]}
                loading="eager"
                fetchPriority="high"
                className="size-full"
              />
            </div>
          </div>
        </Container>
      </StudyIntro>
      <section className="border-t border-border py-8 md:py-12">
        <Container>
          <div className="flex flex-col gap-12">
            {studyParts(STUDY_BODIES[study.slug]).map((part, partIndex) => (
              <div key={part.heading}>
                <h2 className="text-heading text-balance">{part.heading}</h2>
                {part.paragraphs.map((paragraph, paragraphIndex) => (
                  <p
                    key={paragraph}
                    className={`mt-4 max-w-prose text-pretty ${partIndex === 0 && paragraphIndex === 0 ? 'text-body-lg' : 'text-body'}`}
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </Container>
      </section>
      <section className="border-t border-border py-8 md:py-12">
        <Container>
          <nav aria-labelledby={NEXT_STUDY_LABEL_ID}>
            <p
              id={NEXT_STUDY_LABEL_ID}
              className="font-mono text-label text-muted-foreground uppercase"
            >
              {StudyText.NextStudy}
            </p>
            <p className="mt-2 text-heading text-balance">
              <TextLink href={studyRoute(next.slug)}>{next.title}</TextLink>
            </p>
          </nav>
        </Container>
      </section>
      <section className="border-t border-border py-8 md:py-12">
        <Container>
          <h2 className="text-heading text-balance">{ContactText.Heading}</h2>
          <div className="mt-6">
            <ContactBlock />
          </div>
        </Container>
      </section>
    </>
  );
};

export default StudyPage;
