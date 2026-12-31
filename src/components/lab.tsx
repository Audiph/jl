import {
  BrandThemeText,
  CheckInText,
  LabText,
  QUEUE_TRACKS,
  QueueText,
} from '../copy';
import { BrandTheme } from './brand-theme';
import { CheckIn } from './check-in';
import { LabBox } from './lab-box';
import { QueuePlayer } from './queue-player';
import { BotPhase } from './queue-steps';
import { TicketCode } from './ticket-code';

const RESTART_LABELS: Readonly<Record<BotPhase, QueueText>> = {
  [BotPhase.Live]: QueueText.Restart,
  [BotPhase.Restarting]: QueueText.Restarting,
  [BotPhase.Restored]: QueueText.Restored,
};

export const Lab = () => (
  <>
    <p className="mb-4 max-w-measure text-pretty">{LabText.Body}</p>
    <div className="flex flex-col gap-4">
      <LabBox
        title={BrandThemeText.Title}
        line={BrandThemeText.Line}
        method={BrandThemeText.Method}
      >
        <BrandTheme />
      </LabBox>
      <LabBox
        title={CheckInText.Title}
        line={CheckInText.Line}
        method={CheckInText.Method}
      >
        <CheckIn
          visit={CheckInText.Visit}
          details={CheckInText.Details}
          openLine={CheckInText.NotCheckedIn}
          doneLine={CheckInText.CheckedIn}
          holdLabel={CheckInText.Hold}
          undoLabel={CheckInText.Undo}
          description={CheckInText.OnePress}
        >
          <TicketCode />
        </CheckIn>
      </LabBox>
      <LabBox
        title={QueueText.Title}
        line={QueueText.Line}
        method={QueueText.Method}
      >
        <QueuePlayer
          station={QueueText.Station}
          channel={QueueText.Channel}
          pauseName={QueueText.Pause}
          playName={QueueText.Play}
          liveWord={QueueText.Live}
          offlineWord={QueueText.Offline}
          tracks={QUEUE_TRACKS}
          labels={RESTART_LABELS}
        />
      </LabBox>
    </div>
  </>
);
