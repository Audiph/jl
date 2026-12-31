import type { ReactNode } from 'react';
import { PROFILE } from '../content/profile';
import type { Role } from '../content/roles';
import { roleMonths, roleWhere } from '../copy';

interface RoleEntryProps {
  readonly role: Role;
  readonly children?: ReactNode;
}

export const RoleEntry = ({ role, children }: RoleEntryProps) => (
  <li className="py-2.5 print:break-inside-avoid">
    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <div>
        <h3 className="font-medium text-foreground">{role.title}</h3>
        <p className="text-pretty">{roleWhere(role, PROFILE.country)}</p>
      </div>
      <p className="type-value">{roleMonths(role)}</p>
    </div>
    {children}
  </li>
);
