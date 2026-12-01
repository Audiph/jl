export interface CoverageExemption {
  readonly file: string;
  readonly reason: string;
}

export const COVERAGE_EXEMPTIONS: ReadonlyArray<CoverageExemption> = [];
