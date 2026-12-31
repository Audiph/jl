import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Column } from '../../../components/column';
import { ContactBlock } from '../../../components/contact-block';
import { PageSection, SectionGap } from '../../../components/page-section';
import { Picture } from '../../../components/picture';
import { RowList } from '../../../components/row-list';
import { StudyFacts } from '../../../components/study-facts';
import { WorkEntry } from '../../../components/work-entry';
import { CAPTURES } from '../../../content/captures';
import { nextStudy, type Study, STUDIES } from '../../../content/studies';
import { STUDY_BODIES } from '../../../content/study-bodies';
import {
  CAPTURE_ALT,
  ContactText,
  StudyText,
  studyFacts,
  STUDY_DESCRIPTIONS,
  studyParts,
} from '../../../copy';
import { studyRoute } from '../../../routes';

export const dynamicParams = false;

interface StudyParams {
  readonly slug: string;
}

interface StudyPageProps {
  readonly params: Promise<StudyParams>;
}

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
  return (
    <>
      <section className="pt-10">
        <Column>
          <h1 className="font-medium text-pretty">{study.title}</h1>
          <StudyFacts facts={studyFacts(study)} />
          <Picture
            image={CAPTURES[study.slug]}
            alt={CAPTURE_ALT[study.slug]}
            isMain
            className="mt-6 aspect-square w-full rounded-box outline-1 -outline-offset-1 outline-border"
          />
        </Column>
      </section>
      {studyParts(STUDY_BODIES[study.slug]).map((part, index) => (
        <PageSection
          key={part.heading}
          heading={part.heading}
          gap={index === 0 ? SectionGap.Section : SectionGap.Part}
        >
          {part.paragraphs.map((paragraph) => (
            <p key={paragraph} className="max-w-measure text-pretty">
              {paragraph}
            </p>
          ))}
        </PageSection>
      ))}
      <PageSection heading={StudyText.NextStudy}>
        <RowList>
          <WorkEntry study={nextStudy(STUDIES, study)} />
        </RowList>
      </PageSection>
      <PageSection heading={ContactText.Heading}>
        <ContactBlock />
      </PageSection>
    </>
  );
};

export default StudyPage;
