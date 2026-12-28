import { type Country, type Role, ROLES } from '../../content/roles';

export const rolesAllIn = (country: Country): ReadonlyArray<Role> =>
  ROLES.map((role) => ({ ...role, country }));
