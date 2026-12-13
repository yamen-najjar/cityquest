import { adventures } from '@/content/adventures';
import { bell } from '@/content/marktbel';
import type { Adventure } from '@/content/types';
import type { Listing } from './catalog';

// Editorial order: the short, free introduction first, then the existing cases within each city.
export const mini = {
  slug: 'marktbel', city: 'arnhem', title: bell.title, tagline: bell.invitation,
  theme: 'detective', difficulty: 'easy', groupTypes: ['friends', 'family', 'couples'],
  durationMinutes: { min: 15, max: 20 }, teamSize: { min: 1, max: 2 }, onlineDuo: true,
} satisfies Listing & { onlineDuo: boolean };

export const listings: (Adventure | typeof mini)[] = [mini, ...adventures];
export const listingsIn = (city: string) => listings.filter((a) => a.city === city);
