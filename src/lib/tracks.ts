import type {UnitRef} from '@/content/curriculum';

/**
 * Track lookup tables. They live outside any component file on purpose: a
 * page rendered on the server cannot read plain constants exported from a
 * "use client" module, so both kinds of page import them from here.
 */

export type Track = UnitRef['track'];

/** Message key (namespace `tracks`) explaining what counts as one unit in each track. */
export const TRACK_HINT_KEY: Record<Track, string> = {
  trading: 'hintTrading',
  research: 'hintResearch',
  coding: 'hintCoding',
};

/** Message key (namespace `tracks`) with the display name of each track. */
export const TRACK_NAME_KEY: Record<Track, string> = {
  trading: 'nameTrading',
  research: 'nameResearch',
  coding: 'nameCoding',
};
