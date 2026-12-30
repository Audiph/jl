import { PROFILE } from '../content/profile';
import type { Role } from '../content/roles';
import { roleMonths, roleWhere } from '../copy';

interface RoleEntryProps {
  readonly role: Role;
}

export const RoleEntry = ({ role }: RoleEntryProps) => (
  <li className="flex flex-col py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
    <div>
      <h3 className="font-medium text-foreground">{role.title}</h3>
      <p className="text-pretty">{roleWhere(role, PROFILE.country)}</p>
    </div>
    <p className="type-value">{roleMonths(role)}</p>
  </li>
);
