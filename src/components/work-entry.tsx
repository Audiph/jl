import Link from 'next/link';
import { SMALL_CAPTURES } from '../content/captures';
import type { Study } from '../content/studies';
import { Glyph, valueText, WORK_ENTRY_VALUES, workMetaLine } from '../copy';
import { studyRoute } from '../routes';
import { Picture } from './picture';

interface WorkEntryProps {
  readonly study: Study;
}

const WORD_SPACE = ' ';

export const WorkEntry = ({ study }: WorkEntryProps) => {
  const lastWordStart = study.title.lastIndexOf(WORD_SPACE) + 1;
  return (
    <li>
      <Link
        href={studyRoute(study.slug)}
        className="group relative flex items-start gap-4 rounded-row py-2.5 before:absolute before:-inset-x-3 before:inset-y-0 before:-z-1 before:rounded-row active:before:bg-muted sm:items-center"
      >
        <Picture
          image={SMALL_CAPTURES[study.slug]}
          alt=""
          className="mt-1 size-14 shrink-0 rounded-row outline-1 -outline-offset-1 outline-border sm:mt-0 sm:size-18"
        />
        <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div>
            <h3 className="font-medium whitespace-pre-wrap text-foreground">
              {study.title.slice(0, lastWordStart)}
              <span className="whitespace-nowrap">
                {study.title.slice(lastWordStart)}
                <span
                  aria-hidden="true"
                  className="ml-1.5 inline-block font-mono font-normal text-muted-foreground duration-200 ease-out motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
                >
                  {Glyph.ExternalLink}
                </span>
              </span>
            </h3>
            <p className="text-pretty">{workMetaLine(study)}</p>
          </div>
          <p className="type-value">
            {valueText(WORK_ENTRY_VALUES[study.slug])}
          </p>
        </div>
      </Link>
    </li>
  );
};
