import { type Month, stopBuild } from './content/build-month';
import {
  CONTINUE_BRAND_COUNT,
  CONTINUE_BRAND_LABEL,
  CONTINUE_BRAND_SUFFIX,
  RAVEL_MEASURES,
  type RavelMeasures,
} from './content/measures';
import type { Profile } from './content/profile';
import {
  BRITISH_ENGLISH,
  formatCount,
  formatPercentRoundedDown,
  formatPounds,
} from './format';
import type { Education } from './content/education';
import {
  type Country,
  firstSoftwareYear,
  firstSoftwareYearAbroad,
  type Region,
  regionsAbroad,
  type Role,
  SHORT_NAME_OF_COUNTRY,
  TEMPO_ROLE,
} from './content/roles';
import {
  Client,
  type Study,
  StudyKind,
  StudySlug,
  studyHost,
  type StudyUrl,
} from './content/studies';
import type { Paragraphs, StudyBody } from './content/study-bodies';
import type { Technology } from './content/technologies';

export enum LinkLabel {
  Work = 'Work',
  Lab = 'Lab',
  Resume = 'Résumé',
  WriteToMe = 'Write to me',
  ReadResume = 'Read the résumé',
  GoHome = 'Go to the home page',
  SkipToContent = 'Skip to content',
  GitHub = 'GitHub',
  LinkedIn = 'LinkedIn',
}

export enum LandmarkLabel {
  Main = 'Main',
}

export enum HeroText {
  Headline = 'I build web products from the database schema to the last hover state.',
}

export enum NumberWord {
  One = 'One',
  Two = 'Two',
  Three = 'Three',
  Four = 'Four',
  Five = 'Five',
  Six = 'Six',
  Seven = 'Seven',
  Eight = 'Eight',
  Nine = 'Nine',
  Ten = 'Ten',
}

const NUMBER_WORDS: ReadonlyArray<NumberWord> = Object.values(NumberWord);

const LIST_WITH_AND = new Intl.ListFormat(BRITISH_ENGLISH, {
  type: 'conjunction',
});

export const yearsLabel = (years: number): string =>
  NUMBER_WORDS[years - 1] ?? String(years);

export const listWithAnd = (items: ReadonlyArray<string>): string =>
  LIST_WITH_AND.format(items);

const productionYears = (years: number, yearsAbroad: number): string =>
  `${yearsLabel(years)} years of production TypeScript, ${yearsLabel(yearsAbroad).toLowerCase()} of them for remote teams`;

export const heroBody = (
  profile: Profile,
  years: number,
  yearsAbroad: number,
  regions: ReadonlyArray<Region>,
): string =>
  `${productionYears(years, yearsAbroad)} in ${listWithAnd(regions)}. I work from ${profile.country}, ${profile.timeZone}.`;

export enum WorkText {
  Heading = 'Work',
  Body = 'Three projects I can talk about in public. Most client work stays under contract, and the rest is in the résumé.',
}

export enum LabText {
  Heading = LinkLabel.Lab,
  Body = 'Three small pieces, one for each project above. I made them for this page, and they all work.',
}

export enum BrandThemeText {
  Title = 'One storefront, a theme for each brand',
  Line = 'The highlight of the control is one clip-path that moves.',
  Method = 'clip-path · 250ms',
  Group = 'Brand theme',
  Mono = 'Mono',
  Warm = 'Warm',
  Bold = 'Bold',
  Product = 'Wool coat',
  AddToBag = 'Add to bag',
}

const COAT_PRICE_POUNDS = 120;

export const COAT_PRICE = formatPounds(COAT_PRICE_POUNDS);

export enum CheckInText {
  Title = 'A check-in made as a hold',
  Line = 'Hold the button. Release it early and it returns.',
  Method = 'hold · 1.2s linear',
  Visit = 'Farm visit',
  Details = '2 adults · Sat 10:00',
  NotCheckedIn = 'Not checked in',
  CheckedIn = 'Checked in at 10:02',
  Hold = 'Hold to check in',
  Undo = 'Undo',
  OnePress = 'One press starts the check-in. A second press stops it.',
}

export enum QueueText {
  Title = 'A queue that is still there after a restart',
  Line = 'The label changes in place, and the queue returns in sequence.',
  Method = '200ms · ease-out',
  Station = 'Night bus',
  Channel = 'Radio · General',
  Pause = 'Pause',
  Play = 'Play',
  Live = 'live',
  Offline = 'offline',
  Restart = 'Restart the bot',
  Restarting = 'Restarting…',
  Restored = 'Queue restored',
}

export interface QueueTrack {
  readonly title: string;
  readonly time: string;
}

export const QUEUE_TRACKS: ReadonlyArray<QueueTrack> = [
  { title: 'Paper lanterns', time: '3:02' },
  { title: 'Low tide', time: '4:10' },
  { title: 'Second floor', time: '2:48' },
];

export enum HowIWorkText {
  Heading = 'How I work',
  Spec = 'I write the spec before the code. Every feature of ravel has one, with the checks that say it’s done.',
  Hours = 'My hours are flexible. I set them to overlap with your team’s day.',
  ClaudeCode = 'I use Claude Code every day, under written conventions and a review step it can’t skip.',
}

export const testingLine = (measures: RavelMeasures): string =>
  `I test what I ship. ravel has ${formatCount(measures.tests)} tests and ${formatPercentRoundedDown(measures.lineCoveragePercent)} line coverage.`;

export enum ExperienceText {
  Heading = 'Experience',
  Note = 'Some of these were part-time contracts that ran in parallel.',
  Remote = 'remote',
  FullResume = 'Full résumé',
}

export enum ContactText {
  Heading = LinkLabel.WriteToMe,
  Body = 'I’m open to contracts and full-time remote roles. Tell me what you’re building and where it hurts.',
  CopyAddress = 'Copy address',
  Copied = 'Copied',
  CopyRefused = 'Select the address to copy it.',
}

export enum StudyText {
  Problem = 'The problem',
  Built = 'What I built',
  Decision = 'The decision',
  Result = 'The result',
  Role = 'Role',
  Client = 'Client',
  Dates = 'Dates',
  Stack = 'Stack',
  Site = 'Site',
  OwnProduct = 'My own product',
  LiveStore = 'A live store',
  NextStudy = 'Next study',
}

export interface StudyPart {
  readonly heading: StudyText;
  readonly paragraphs: Paragraphs;
}

export const studyParts = (body: StudyBody): ReadonlyArray<StudyPart> => [
  { heading: StudyText.Problem, paragraphs: body.problem },
  { heading: StudyText.Built, paragraphs: body.built },
  ...(body.decision === undefined
    ? []
    : [{ heading: StudyText.Decision, paragraphs: body.decision }]),
  { heading: StudyText.Result, paragraphs: body.result },
];

export enum CaptureAlt {
  Continue = 'The home page of one Continue store',
  MarysLandFarm = 'The home page of the Mary’s Land Farm booking site',
  Ravel = 'ravel’s player message in a Discord channel, with its buttons',
}

export const CAPTURE_ALT: Readonly<Record<StudySlug, CaptureAlt>> = {
  [StudySlug.Continue]: CaptureAlt.Continue,
  [StudySlug.MarysLandFarm]: CaptureAlt.MarysLandFarm,
  [StudySlug.Ravel]: CaptureAlt.Ravel,
};

export enum NotFoundText {
  Title = 'Page not found',
  Body = 'This address has no page.',
}

export const footerLine = (name: string, year: number): string =>
  `${Glyph.Copyright} ${year} ${name}`;

const WORD_BREAK = /\s+/;

export const splitWords = (text: string): ReadonlyArray<string> =>
  text
    .trim()
    .split(WORD_BREAK)
    .filter((word) => word !== '');

export const countWords = (text: string): number => splitWords(text).length;

export const wordCountLabel = (count: number): string => `${count} words`;

export enum Glyph {
  ExternalLink = '↗',
  Copyright = '©',
}

export enum MonthName {
  January = 'Jan',
  February = 'Feb',
  March = 'Mar',
  April = 'Apr',
  May = 'May',
  June = 'Jun',
  July = 'Jul',
  August = 'Aug',
  September = 'Sep',
  October = 'Oct',
  November = 'Nov',
  December = 'Dec',
}

const MONTH_NAMES: ReadonlyArray<MonthName> = Object.values(MonthName);

export enum WorkEntryText {
  BuiltAt = 'built at',
  OwnProduct = 'my own product',
  To = 'to',
  Now = 'now',
  Brands = 'brands',
  Tests = 'tests',
}

const LIST_SEPARATOR = ', ';

const FIRST_MONTH = 1;

export const noMonthName = (month: number): string =>
  `A role has the month ${month}, and a month is ${FIRST_MONTH} to ${MONTH_NAMES.length}: check src/content/roles.ts.`;

export const monthName = (month: Month): MonthName =>
  MONTH_NAMES[month.month - FIRST_MONTH] ?? stopBuild(noMonthName(month.month));

const range = (start: string, end: string): string =>
  `${start} ${WorkEntryText.To} ${end}`;

const monthAndYear = (month: Month): string =>
  `${monthName(month)} ${month.year}`;

const sinceMonth = (start: Month): string =>
  range(monthAndYear(start), WorkEntryText.Now);

export const roleYears = (role: Role): string => {
  if (role.end === undefined)
    return range(String(role.start.year), WorkEntryText.Now);
  return role.start.year === role.end.year
    ? String(role.start.year)
    : range(String(role.start.year), String(role.end.year));
};

export const roleMonths = (role: Role): string => {
  if (role.end === undefined) return sinceMonth(role.start);
  return role.start.year === role.end.year
    ? `${range(monthName(role.start), monthName(role.end))} ${role.end.year}`
    : range(monthAndYear(role.start), monthAndYear(role.end));
};

export const roleLocation = (role: Role, home: Country): string => {
  const place = role.city ?? SHORT_NAME_OF_COUNTRY[role.country];
  return role.country === home
    ? place
    : [place, ExperienceText.Remote].join(LIST_SEPARATOR);
};

export const stackText = (stack: ReadonlyArray<Technology>): string =>
  stack.join(LIST_SEPARATOR);

export const roleWhere = (role: Role, home: Country): string =>
  [role.company, roleLocation(role, home)].join(LIST_SEPARATOR);

const metaParts = (study: Study): ReadonlyArray<string> => {
  if (study.kind === StudyKind.OwnProduct)
    return [WorkEntryText.OwnProduct, String(study.start.year)];
  if (study.kind === StudyKind.EmployerClient)
    return [
      `${WorkEntryText.BuiltAt} ${study.role.company}`,
      roleYears(study.role),
    ];
  return [roleYears(study.role)];
};

export const workMetaLine = (study: Study): string =>
  [study.client, ...metaParts(study)].join(LIST_SEPARATOR);

export interface LineCount {
  readonly count: number;
  readonly after: string;
}

export type EntryValue = LineCount | string;

export const countText = ({ count, after }: LineCount): string =>
  `${formatCount(count)}${after}`;

export const valueText = (value: EntryValue): string =>
  typeof value === 'string' ? value : countText(value);

export const WORK_ENTRY_VALUES: Readonly<Record<StudySlug, EntryValue>> = {
  [StudySlug.Continue]: {
    count: CONTINUE_BRAND_COUNT,
    after: `${CONTINUE_BRAND_SUFFIX} ${WorkEntryText.Brands}`,
  },
  [StudySlug.MarysLandFarm]: roleMonths(TEMPO_ROLE),
  [StudySlug.Ravel]: {
    count: RAVEL_MEASURES.tests,
    after: ` ${WorkEntryText.Tests}`,
  },
};

export const studyDates = (study: Study): string =>
  study.kind === StudyKind.OwnProduct
    ? sinceMonth(study.start)
    : roleMonths(study.role);

const studyRole = (study: Study): string =>
  study.kind === StudyKind.OwnProduct
    ? StudyText.OwnProduct
    : [study.role.title, study.role.company].join(LIST_SEPARATOR);

const siteText = (study: Study, url: StudyUrl): string =>
  study.kind === StudyKind.EmployerProduct
    ? StudyText.LiveStore
    : studyHost(url);

export interface StudyFact {
  readonly label: StudyText;
  readonly value: string;
  readonly href?: StudyUrl;
}

export const studyFacts = (study: Study): ReadonlyArray<StudyFact> => [
  { label: StudyText.Role, value: studyRole(study) },
  { label: StudyText.Client, value: study.client },
  { label: StudyText.Dates, value: studyDates(study) },
  { label: StudyText.Stack, value: stackText(study.stack) },
  ...(study.url === undefined
    ? []
    : [
        {
          label: StudyText.Site,
          value: siteText(study, study.url),
          href: study.url,
        },
      ]),
];

export enum ResumeText {
  Role = 'Full stack engineer',
  DownloadPdf = 'Download the PDF',
  Experience = ExperienceText.Heading,
  SelectedWork = 'Selected work',
  Education = 'Education',
}

export const resumeSummary = (
  roles: ReadonlyArray<Role>,
  home: Country,
): string =>
  `I have written production TypeScript since ${firstSoftwareYear(roles)}, and since ${firstSoftwareYearAbroad(roles, home)} for remote teams in ${listWithAnd(regionsAbroad(roles, home))}.`;

export const resumeLocation = (profile: Profile): string =>
  [SHORT_NAME_OF_COUNTRY[profile.country], profile.timeZone].join(
    LIST_SEPARATOR,
  );

export const educationLine = (education: Education): string =>
  [education.degree, education.school, String(education.year)].join(
    LIST_SEPARATOR,
  );

const URL_SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i;
const FIRST_WWW = /^www\./;
const LAST_SLASH = /\/$/;

export const urlText = (url: string): string =>
  url.replace(URL_SCHEME, '').replace(FIRST_WWW, '').replace(LAST_SLASH, '');

const TITLE_PLACEHOLDER = '%s';

const TITLE_SEPARATOR = ' · ';

export const titleTemplate = (name: string): string =>
  `${TITLE_PLACEHOLDER}${TITLE_SEPARATOR}${name}`;

export const nameAndRole = (name: string): string =>
  `${name}, ${ResumeText.Role.toLowerCase()}`;

export enum PageTitle {
  Resume = LinkLabel.Resume,
}

export enum IconText {
  Letters = 'jl',
}

export enum StudyDescription {
  Ravel = 'ravel is my own Discord music bot: one player message, and a queue that is still there after a deploy.',
}

export const homeDescription = (years: number, yearsAbroad: number): string =>
  `${HeroText.Headline} ${productionYears(years, yearsAbroad)}.`;

export const resumeDescription = (name: string): string =>
  `The roles, dates and stack of ${nameAndRole(name)}. Print it or download the PDF.`;

export const continueDescription = (brandLabel: string): string =>
  `How one e-commerce platform serves ${brandLabel} brands, each with its own look.`;

export const marysLandFarmDescription = (role: Role): string =>
  `A booking and QR ticket app for ${Client.MarysLandFarm}, ${WorkEntryText.BuiltAt} ${role.company} in ${role.start.year}.`;

export const STUDY_DESCRIPTIONS: Readonly<Record<StudySlug, string>> = {
  [StudySlug.Continue]: continueDescription(CONTINUE_BRAND_LABEL),
  [StudySlug.MarysLandFarm]: marysLandFarmDescription(TEMPO_ROLE),
  [StudySlug.Ravel]: StudyDescription.Ravel,
};
