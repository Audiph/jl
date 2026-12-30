import type { StaticImageData } from 'next/image';
import continueCapture from './captures/continue.webp';
import continueSmall from './captures/continue-small.webp';
import marysLandFarmCapture from './captures/marys-land-farm.webp';
import marysLandFarmSmall from './captures/marys-land-farm-small.webp';
import ravelCapture from './captures/ravel.webp';
import ravelSmall from './captures/ravel-small.webp';
import { StudySlug } from './studies';

export const CAPTURES: Readonly<Record<StudySlug, StaticImageData>> = {
  [StudySlug.Continue]: continueCapture,
  [StudySlug.MarysLandFarm]: marysLandFarmCapture,
  [StudySlug.Ravel]: ravelCapture,
};

export const SMALL_CAPTURES: Readonly<Record<StudySlug, StaticImageData>> = {
  [StudySlug.Continue]: continueSmall,
  [StudySlug.MarysLandFarm]: marysLandFarmSmall,
  [StudySlug.Ravel]: ravelSmall,
};
