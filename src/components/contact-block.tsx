import { ProfileUrl } from '../content/profile';
import { ContactText, LinkLabel } from '../copy';
import { Route } from '../routes';
import { CONTACT_ADDRESS, CONTACT_MAILTO } from '../site';
import { CopyAddress } from './copy-address';
import { TextLink } from './text-link';

export const ContactBlock = () => (
  <>
    <p className="max-w-lead type-lead text-pretty text-muted-foreground">
      {ContactText.Body}
    </p>
    <div className="mt-8 flex flex-wrap items-baseline gap-x-6 gap-y-3">
      <p className="type-heading wrap-anywhere">
        <TextLink href={CONTACT_MAILTO}>{CONTACT_ADDRESS}</TextLink>
      </p>
      <CopyAddress
        copyLabel={ContactText.CopyAddress}
        copiedLabel={ContactText.Copied}
        refusedLine={ContactText.CopyRefused}
      />
    </div>
    <ul role="list" className="mt-6 flex flex-wrap gap-6">
      <li>
        <TextLink href={ProfileUrl.GitHub}>{LinkLabel.GitHub}</TextLink>
      </li>
      <li>
        <TextLink href={ProfileUrl.LinkedIn}>{LinkLabel.LinkedIn}</TextLink>
      </li>
      <li>
        <TextLink href={Route.Resume}>{LinkLabel.Resume}</TextLink>
      </li>
    </ul>
  </>
);
