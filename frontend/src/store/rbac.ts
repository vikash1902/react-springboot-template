import { create } from 'zustand';
import type { RoleName } from '@/types';

// ─── Permission definitions ───────────────────────────────────────────────────

export type Permission =
  // User management
  | 'users:read'
  | 'users:create'
  | 'users:update'
  | 'users:delete'
  | 'users:deactivate'
  | 'users:assign_roles'
  | 'users:manage_ips'
  // Session management
  | 'sessions:read'
  | 'sessions:revoke'
  | 'sessions:revoke_all'
  // Audit
  | 'audit:read'
  | 'audit:export'
  // System
  | 'settings:read'
  | 'settings:update'
  | 'system:admin'
  // Profile (own)
  | 'profile:update'
  | 'profile:mfa'
  | 'profile:password';

// Map roles → permissions
const ROLE_PERMISSIONS: Record<RoleName, Permission[]> = {
  admin: [
    'users:read', 'users:create', 'users:update', 'users:delete',
    'users:deactivate', 'users:assign_roles', 'users:manage_ips',
    'sessions:read', 'sessions:revoke', 'sessions:revoke_all',
    'audit:read', 'audit:export',
    'settings:read', 'settings:update',
    'system:admin',
    'profile:update', 'profile:mfa', 'profile:password',
  ],
  manager: [
    'users:read', 'users:update', 'users:deactivate',
    'sessions:read', 'sessions:revoke',
    'audit:read',
    'settings:read',
    'profile:update', 'profile:mfa', 'profile:password',
  ],
  user: [
    'users:read',
    'sessions:read',
    'settings:read',
    'profile:update', 'profile:mfa', 'profile:password',
  ],
};

// ─── Store ────────────────────────────────────────────────────────────────────

interface RbacState {
  roles:      RoleName[];
  permissions: Set<Permission>;

  setRoles:   (roles: RoleName[]) => void;
  can:        (p: Permission)     => boolean;
  canAny:     (ps: Permission[])  => boolean;
  canAll:     (ps: Permission[])  => boolean;
  hasRole:    (r: RoleName)       => boolean;
  isAdmin:    () => boolean;
  isManager:  () => boolean;
}

function buildPermissions(roles: RoleName[]): Set<Permission> {
  const perms = new Set<Permission>();
  for (const role of roles) {
    for (const p of ROLE_PERMISSIONS[role] ?? []) perms.add(p);
  }
  return perms;
}

export const useRbac = create<RbacState>()((set, get) => ({
  roles:       [],
  permissions: new Set(),

  setRoles: (roles) => set({ roles, permissions: buildPermissions(roles) }),

  can:     (p)  => get().permissions.has(p),
  canAny:  (ps) => ps.some(p => get().permissions.has(p)),
  canAll:  (ps) => ps.every(p => get().permissions.has(p)),
  hasRole: (r)  => get().roles.includes(r),
  isAdmin:   () => get().roles.includes('admin'),
  isManager: () => get().roles.includes('manager') || get().roles.includes('admin'),
}));

// ─── React helpers ────────────────────────────────────────────────────────────

import { type ReactNode } from 'react';

interface CanProps {
  permission:  Permission;
  fallback?:   ReactNode;
  children:    ReactNode;
}

/** Conditionally renders children based on permission */
export function Can({ permission, fallback = null, children }: CanProps): ReactNode {
  const { can } = useRbac();
  return can(permission) ? children : fallback;
}

interface HasRoleProps {
  role:       RoleName | RoleName[];
  fallback?:  ReactNode;
  children:   ReactNode;
}

export function HasRole({ role, fallback = null, children }: HasRoleProps): ReactNode {
  const { hasRole } = useRbac();
  const roles = Array.isArray(role) ? role : [role];
  return roles.some(r => hasRole(r)) ? children : fallback;
}
