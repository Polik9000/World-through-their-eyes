export const ROLES = ['commoner', 'merchant', 'traveller', 'official', 'scholar'] as const
export type RoleId = (typeof ROLES)[number]
export const DEFAULT_ROLE: RoleId = 'commoner'
export const isRole = (v: unknown): v is RoleId => ROLES.includes(v as RoleId)
