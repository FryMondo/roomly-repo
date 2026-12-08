export type UserRole = 'CLIENT' | 'HOTEL_STAFF' | 'ADMIN';

export type DemoActorRole = 'GUEST' | UserRole;

/**
 * Agreed role hierarchy: ADMIN ⊃ HOTEL_STAFF ⊃ CLIENT.
 * A higher rank satisfies checks for all lower roles.
 */
export const ROLE_RANK: Record<UserRole, number> = {
  CLIENT: 1,
  HOTEL_STAFF: 2,
  ADMIN: 3,
};

export function hasRequiredRole(
  userRole: UserRole | null | undefined,
  requiredRole: UserRole,
): boolean {
  if (!userRole) return false;
  return ROLE_RANK[userRole] >= ROLE_RANK[requiredRole];
}
