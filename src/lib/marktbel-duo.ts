export type Role = 'map' | 'evidence';
export const turn = (step: number): Role => step === 1 ? 'evidence' : 'map';
export type View = { role: Role; expires: number; step: number; paired: boolean; invite?: string; token?: string; wrong?: boolean };

// A public selector, not a credential. Only the server sees the corresponding cookie.
export type Membership = { handle: string; expires: number };
export const validHandle = (id: unknown): id is string => typeof id === 'string' && /^[a-f0-9]{24}$/.test(id);
