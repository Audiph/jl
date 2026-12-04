import type { StaticImageData } from 'next/image';
import continueCapture from './captures/continue.webp';
import marysLandFarmCapture from './captures/marys-land-farm.webp';
import ravelCapture from './captures/ravel.webp';
import { StudySlug } from './studies';

export const CAPTURES: Readonly<Record<StudySlug, StaticImageData>> = {
  [StudySlug.Continue]: continueCapture,
  [StudySlug.MarysLandFarm]: marysLandFarmCapture,
  [StudySlug.Ravel]: ravelCapture,
};
