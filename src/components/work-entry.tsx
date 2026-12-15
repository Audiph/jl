import Image from 'next/image';
import Link from 'next/link';
import { CAPTURES } from '../content/captures';
import { CAPTURE_FRAME } from './capture-frame';
import type { Study, StudySlug } from '../content/studies';
import { Glyph, WORK_ENTRY_VALUES, workMetaLine } from '../copy';
import { InViewLine } from '../motion/in-view-line';
import { Route, SectionId, studyRoute } from '../routes';
import { DimensionLine } from './dimension-line';
import { HeadingLevel, SectionHeading } from './section-heading';

export enum EntryPart {
  Title = 'title',
  Meta = 'meta',
  Value = 'value',
}

export const entryId = (slug: StudySlug, part: EntryPart): string =>
  `${SectionId.Work}-${slug}-${part}`;

interface WorkEntryProps {
  readonly study: Study;
}

export const WorkEntry = ({ study }: WorkEntryProps) => {
  const { src, width, height } = CAPTURES[study.slug];
  return (
    <li>
      <Link
        href={studyRoute(study.slug)}
        aria-labelledby={entryId(study.slug, EntryPart.Title)}
        aria-describedby={`${entryId(study.slug, EntryPart.Meta)} ${entryId(study.slug, EntryPart.Value)}`}
        className="group grid gap-6 md:grid-cols-2 md:items-center md:gap-12"
      >
        <div className={CAPTURE_FRAME}>
          <Image
            src={src}
            width={width}
            height={height}
            alt=""
            className="size-full duration-200 ease-out motion-safe:transition-transform motion-safe:group-hover:scale-102"
          />
        </div>
        <div>
          <SectionHeading
            level={HeadingLevel.Entry}
            id={entryId(study.slug, EntryPart.Title)}
          >
            {study.title}
          </SectionHeading>
          <p
            id={entryId(study.slug, EntryPart.Meta)}
            className="mt-2 type-body text-muted-foreground"
          >
            {workMetaLine(study)}
          </p>
          <div className="mt-6 flex items-center gap-4">
            <div className="flex-1">
              <InViewLine route={Route.Home}>
                <DimensionLine
                  value={WORK_ENTRY_VALUES[study.slug]}
                  id={entryId(study.slug, EntryPart.Value)}
                />
              </InViewLine>
            </div>
            <span
              aria-hidden="true"
              className="inline-block font-mono type-body duration-200 ease-out motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
            >
              {Glyph.Arrow}
            </span>
          </div>
        </div>
      </Link>
    </li>
  );
};
