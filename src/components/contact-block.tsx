import { cn } from 'cn';
import { ProfileUrl } from '../content/profile';
import { ContactText, LinkLabel } from '../copy';
import { Route } from '../routes';
import { CONTACT_ADDRESS, CONTACT_MAILTO } from '../site';
import { CopyAddress } from './copy-address';
import { TextLink } from './text-link';
import { buttonVariants } from './ui/button';

export const COPY_BUTTON = cn(
  buttonVariants({ variant: 'outline', size: 'sm' }),
  'gap-2 border-input bg-background pr-3 pl-2.5 text-foreground hover:bg-muted',
);

export const ContactBlock = () => (
  <div className="text-muted-foreground">
    <p className="max-w-measure text-pretty">{ContactText.Body}</p>
    <div className="mt-4 flex flex-wrap items-start gap-3">
      <p className="flex min-h-8 items-center font-medium wrap-anywhere text-foreground">
        <TextLink href={CONTACT_MAILTO}>{CONTACT_ADDRESS}</TextLink>
      </p>
      <CopyAddress
        copyLabel={ContactText.CopyAddress}
        copiedLabel={ContactText.Copied}
        refusedLine={ContactText.CopyRefused}
        buttonClass={COPY_BUTTON}
      />
    </div>
    <ul role="list" className="mt-5 flex flex-wrap gap-5">
      <li>
        <TextLink href={Route.Resume}>{LinkLabel.Resume}</TextLink>
      </li>
      <li>
        <TextLink href={ProfileUrl.GitHub}>{LinkLabel.GitHub}</TextLink>
      </li>
      <li>
        <TextLink href={ProfileUrl.LinkedIn}>{LinkLabel.LinkedIn}</TextLink>
      </li>
    </ul>
  </div>
);
