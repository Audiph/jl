import Image from 'next/image';
import Link from 'next/link';
import { CAPTURES } from '../content/captures';
import type { Study, StudySlug } from '../content/studies';
import { Glyph, WORK_ENTRY_VALUES, workMetaLine } from '../copy';
import { EntranceForm, MotionClass } from '../motion/settings';
import { studyRoute } from '../routes';
import { DimensionLine } from './dimension-line';
import { Entrance, EntranceElement } from './entrance';
import { HeadingLevel, SectionHeading } from './section-heading';

export enum EntryPart {
  Title = 'title',
  Meta = 'meta',
  Value = 'value',
}

const ID_PREFIX = 'work';

export const entryId = (slug: StudySlug, part: EntryPart): string =>
  `${ID_PREFIX}-${slug}-${part}`;

interface WorkEntryProps {
  readonly study: Study;
}

export const WorkEntry = ({ study }: WorkEntryProps) => (
  <Entrance form={EntranceForm.WorkEntry} element={EntranceElement.ListItem}>
    <Link
      href={studyRoute(study.slug)}
      aria-labelledby={entryId(study.slug, EntryPart.Title)}
      aria-describedby={`${entryId(study.slug, EntryPart.Meta)} ${entryId(study.slug, EntryPart.Value)}`}
      className="group grid gap-6 md:grid-cols-2 md:items-center md:gap-12"
    >
      <div
        className={`aspect-square w-full max-w-120 overflow-hidden outline-1 -outline-offset-1 outline-image-edge ${MotionClass.Frame}`}
      >
        <Image
          src={CAPTURES[study.slug]}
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
