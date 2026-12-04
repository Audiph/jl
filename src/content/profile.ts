import { Country } from './roles';

export enum ProfileText {
  Name = 'Jeff Lagarde',
}

export enum TimeZone {
  Philippines = 'UTC+8',
}

export enum ProfileUrl {
  GitHub = 'https://github.com/Audiph',
  LinkedIn = 'https://www.linkedin.com/in/marc-joseph-lagarde-198652172/',
}

export interface Profile {
  readonly name: ProfileText;
  readonly country: Country;
  readonly timeZone: TimeZone;
}

export const PROFILE: Profile = {
  name: ProfileText.Name,
  country: Country.Philippines,
  timeZone: TimeZone.Philippines,
};
