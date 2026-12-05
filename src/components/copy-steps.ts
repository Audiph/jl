export enum CopyStatus {
  None = 'none',
  Copied = 'copied',
  Refused = 'refused',
}

export interface CopyView {
  readonly attempt: number;
  readonly copied: boolean;
  readonly status: CopyStatus;
}

export const FIRST_VIEW: CopyView = {
  attempt: 0,
  copied: false,
  status: CopyStatus.None,
};

export const copyText = (
  clipboard: Clipboard | undefined,
  text: string,
): Promise<CopyStatus> =>
  clipboard === undefined
    ? Promise.resolve(CopyStatus.Refused)
    : clipboard.writeText(text).then(
        () => CopyStatus.Copied,
        () => CopyStatus.Refused,
      );

export const started =
  (attempt: number) =>
  (view: CopyView): CopyView => ({
    ...view,
    attempt,
    status: CopyStatus.None,
  });

export const settled =
  (attempt: number, status: CopyStatus) =>
  (view: CopyView): CopyView =>
    view.attempt === attempt
      ? { attempt, copied: status === CopyStatus.Copied, status }
      : view;

export const expired = (view: CopyView): CopyView => ({
  ...view,
  copied: false,
  status: CopyStatus.None,
});
