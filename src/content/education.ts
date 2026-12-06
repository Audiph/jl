export enum Degree {
  ComputerEngineering = 'BS Computer Engineering',
}

export enum School {
  AmaComputerCollege = 'AMA Computer College',
}

export interface Education {
  readonly degree: Degree;
  readonly school: School;
  readonly year: number;
}

export const EDUCATION: Education = {
  degree: Degree.ComputerEngineering,
  school: School.AmaComputerCollege,
  year: 2019,
};
