export type Role = 'map' | 'evidence';
export const turn = (step: number): Role => step === 1 ? 'evidence' : 'map';
export type View = { role: Role; step: number; paired: boolean; invite?: string; token?: string; wrong?: boolean };
