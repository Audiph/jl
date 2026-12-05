import Image from 'next/image';
import Link from 'next/link';
import { CAPTURES } from '../content/captures';
import type { Study, StudySlug } from '../content/studies';
import { Glyph, WORK_ENTRY_VALUES, workMetaLine } from '../copy';
import { EntranceElement, EntranceForm, MotionClass } from '../motion/settings';
import { SectionId, studyRoute } from '../routes';
import { DimensionLine } from './dimension-line';
import { Entrance } from './entrance';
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
    <Entrance form={EntranceForm.WorkEntry} element={EntranceElement.ListItem}>
      <Link
        href={studyRoute(study.slug)}
        aria-labelledby={entryId(study.slug, EntryPart.Title)}
        aria-describedby={`${entryId(study.slug, EntryPart.Meta)} ${entryId(study.slug, EntryPart.Value)}`}
        className="group grid gap-6 md:grid-cols-2 md:items-center md:gap-12"
      >
        <div
          className={`relative aspect-square w-full max-w-120 overflow-hidden after:pointer-events-none after:absolute after:inset-0 after:outline-1 after:-outline-offset-1 after:outline-image-edge ${MotionClass.Frame}`}
        >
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
            className={`mt-2 text-body text-muted-foreground ${MotionClass.Meta}`}
          >
            {workMetaLine(study)}
          </p>
          <div className="mt-6 flex items-center gap-4">
            <div className={`flex-1 ${MotionClass.Line}`}>
              <DimensionLine
                value={WORK_ENTRY_VALUES[study.slug]}
                id={entryId(study.slug, EntryPart.Value)}
              />
            </div>
            <span
              aria-hidden="true"
              className="inline-block font-mono text-body duration-200 ease-out motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
            >
              {Glyph.Arrow}
            </span>
          </div>
        </div>
      </Link>
    </Entrance>
  );
};
