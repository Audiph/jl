import { formatCount, formatPercentRoundedDown } from '../format';
import {
  CONTINUE_BRAND_LABEL,
  RAVEL_MEASURES,
  type RavelMeasures,
} from './measures';
import { StudySlug, StudyUrl, studyHost } from './studies';

export type Paragraphs = readonly [string, ...ReadonlyArray<string>];

export interface StudyBody {
  readonly problem: Paragraphs;
  readonly built: Paragraphs;
  readonly decision?: Paragraphs;
  readonly result: Paragraphs;
}

export enum StudyParagraph {
  ContinueBuilt = 'I’m a senior engineer at Continue, and I own the white-label storefront from end to end. That is the Next.js front end with a theme for each brand, and the Express and GraphQL back end behind it. I also helped build a newer product of the company, and I maintain it.',
  ContinueDecision = 'Each order ships through one third-party shipping service. When that service is down, orders stop. I added a second shipping service to the back end as a fallback. Now an order still ships when the first service fails, and the fallback adds no running cost.',
  MarysLandFarmProblem = 'The farm wanted visitors to book a visit online, and the staff to check each visitor in on arrival.',
  MarysLandFarmBuilt = 'I built the whole app at Tempo, from the database to the screens: the booking of a visit, and a QR ticket that the staff scan at check-in.',
  RavelProblem = 'A music bot restarts with every deploy and every crash. If its queue lives only in memory, each restart stops the music in every server, and the members start again from nothing.',
  RavelBuilt = 'One player message with buttons, which ravel edits in place, so the controls stay in one spot in the channel. The queue, the position in the track and the state of each player are saved in SQLite. When ravel starts, it joins each voice channel again and plays from the saved position.',
  RavelDecision = 'One server, with SQLite and no standby. The data is a few megabytes, and the load is under one request a second. A standby would double the cost and add failover code for a rare event, so ravel comes back by itself after a restart instead.',
}

export const continueProblem = (brandLabel: string): string =>
  `${brandLabel} fashion brands sell from one white-label storefront. Each brand has its own look, and a change made for one brand must not break the others.`;

export const continueResult = (brandLabel: string): string =>
  `A failure of the shipping service no longer stops the orders of ${brandLabel} brands, and the platform pays nothing more for the fallback.`;

export const marysLandFarmResult = (host: string): string =>
  `The farm takes its bookings at ${host}.`;

export const ravelResult = (measures: RavelMeasures): string =>
  `${formatCount(measures.implementedSpecs)} specs implemented, each with the checks that say it’s done, and ${formatCount(measures.tests)} tests at ${formatPercentRoundedDown(measures.lineCoveragePercent)} line coverage.`;

export const STUDY_BODIES: Readonly<Record<StudySlug, StudyBody>> = {
  [StudySlug.Continue]: {
    problem: [continueProblem(CONTINUE_BRAND_LABEL)],
    built: [StudyParagraph.ContinueBuilt],
    decision: [StudyParagraph.ContinueDecision],
    result: [continueResult(CONTINUE_BRAND_LABEL)],
  },
  [StudySlug.MarysLandFarm]: {
    problem: [StudyParagraph.MarysLandFarmProblem],
    built: [StudyParagraph.MarysLandFarmBuilt],
    result: [marysLandFarmResult(studyHost(StudyUrl.MarysLandFarm))],
  },
  [StudySlug.Ravel]: {
    problem: [StudyParagraph.RavelProblem],
    built: [StudyParagraph.RavelBuilt],
    decision: [StudyParagraph.RavelDecision],
    result: [ravelResult(RAVEL_MEASURES)],
  },
};
