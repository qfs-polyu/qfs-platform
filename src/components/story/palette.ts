/**
 * The colours of the intro and the hub. Each of the seven scenes has its own
 * archive pigment; the hub has the obsidian-and-champagne tokens and one
 * ground colour per section. Colours only — nothing here touches the DOM.
 */
export type Palette = {
  bg: string;
  accent: string;
  wash: string;
  /** the accent as `r, g, b` for shadows */
  shade: string;
  /** a dark scene: the ink tokens are swapped for ivory */
  dark?: boolean;
  hub?: boolean;
};

/** The seven scenes (0–6), plus the palettes a scene takes on while it is being played. */
export const PAL: Record<'0' | '1' | '2' | '3' | '4' | '5' | '6' | 'reveal' | 'caveLit' | 'hub' | 'dark', Palette> = {
  '0': {bg: '#F8EADB', accent: '#A9622B', wash: '#EBCBA8', shade: '138, 82, 38'},
  reveal: {bg: '#F5E5DF', accent: '#B53E28', wash: '#ECC0B4', shade: '181, 62, 40'},
  '1': {bg: '#131110', accent: '#E08A52', wash: '#3A2319', shade: '0, 0, 0', dark: true},
  caveLit: {bg: '#FBF0EB', accent: '#C04A2B', wash: '#F2C5B0', shade: '168, 66, 38'},
  '2': {bg: '#EDF3F9', accent: '#1E5C8E', wash: '#BFD9F2', shade: '30, 92, 142'},
  '3': {bg: '#ECF5F1', accent: '#1F6E5A', wash: '#BBE0D2', shade: '31, 110, 90'},
  '4': {bg: '#F3EFF8', accent: '#62468F', wash: '#D9CCE9', shade: '98, 70, 143'},
  '5': {bg: '#FCF6E8', accent: '#9C6D14', wash: '#F2DFB0', shade: '156, 109, 20'},
  '6': {bg: '#181615', accent: '#E2B36B', wash: '#4A3321', shade: '0, 0, 0', dark: true},
  hub: {bg: '#121110', accent: '#CFA65B', wash: '#2C2318', shade: '0, 0, 0', dark: true, hub: true},
  dark: {bg: '#181615', accent: '#E2B36B', wash: '#4A3321', shade: '0, 0, 0', dark: true}
};

type Track = 'trading' | 'coding' | 'research';

/** Each track's pigment: its accent and its watercolour wash. */
export const TRACK_COLOR: Record<Track, {a: string; w: string}> = {
  trading: {a: '#C04A2B', w: '#F2C5B0'},
  coding: {a: '#1E5C8E', w: '#BFD9F2'},
  research: {a: '#1F6E5A', w: '#BBE0D2'}
};

/** The six steps of scene 04 and the three tracks, in the order they are drawn. */
export const STEP_COLORS = ['#9C6D14', '#1F6E5A', '#C04A2B', '#A9622B', '#62468F', '#9C6D14'];
export const TRACK_COLORS: string[] = [TRACK_COLOR.trading.a, TRACK_COLOR.coding.a, TRACK_COLOR.research.a];

/** The metro map: x, y, the track's colour, and the level, for each of the six stations. */
export const STATIONS: [number, number, Track, number][] = [
  [260, 84, 'trading', 0], [450, 166, 'coding', 1], [560, 84, 'trading', 2],
  [690, 166, 'coding', 3], [790, 248, 'research', 4], [890, 248, 'research', 5]
];
export const TRACK_OF: Track[] = ['trading', 'coding', 'trading', 'coding', 'research', 'research'];
export const PATH_KEYS: ('trading' | 'coding' | 'research' | 'undecided')[] = ['trading', 'coding', 'research', 'undecided'];

/** Where the four question ores sit in the cave: x and y in percent, which side the card opens on, and whether it sits above or below. */
export const CAVE_POS: [number, number, 'l' | 'r', 'up' | 'down'][] = [
  [34.7, 9.7, 'r', 'down'], [87.6, 28.1, 'l', 'down'], [38.3, 86.8, 'r', 'up'], [96.1, 90.3, 'l', 'up']
];

/** The outlines of rock in the walls of the cave and of the hub, in a 1000 × 500 box. */
export const STRATA = [
  'M0 0 H1000 V34 C912 58 850 26 776 40 C704 54 640 18 566 30 C492 42 430 66 352 44 C274 22 214 14 150 36 C96 54 46 46 0 20 Z',
  'M0 0 H1000 V22 C930 44 860 36 790 26 C720 16 668 50 590 44 C512 38 470 12 392 22 C314 32 262 56 190 48 C118 40 60 30 0 44 Z',
  'M0 500 V470 C70 452 140 478 220 468 C300 458 352 434 436 444 C520 454 588 482 672 472 C756 462 820 436 900 448 C940 454 972 462 1000 456 V500 Z',
  'M0 500 V482 C90 468 160 488 250 484 C340 480 410 458 500 466 C590 474 650 494 740 486 C830 478 900 462 1000 476 V500 Z'
];

/** The marks of the depth ruler beside the cave: how far down the ruler, and the depth in metres. */
export const DEPTH_MARKS: [number, number][] = [[4, 20], [20, 100], [52, 260], [100, 500]];

/** The sections of the hub's shelf, in order; each has a colour of its own. */
export const SHELF_KEYS: ('trading' | 'coding' | 'research' | 'labs' | 'assign' | 'assess')[] = ['trading', 'coding', 'research', 'labs', 'assign', 'assess'];

/** For each section of the hub: the ground, the distant wash and the colour of the price vein in the wall. Strong enough to tell one section from another. */
export const HUB_AMBIENT: Record<string, {bg: string; wash: string; vein: string}> = {
  default: {bg: '#121110', wash: 'rgba(207, 166, 91, 0.24)', vein: '#D8B874'},
  trading: {bg: '#221211', wash: 'rgba(210, 92, 66, 0.44)', vein: '#E07D62'},
  coding: {bg: '#0E1824', wash: 'rgba(74, 148, 214, 0.44)', vein: '#6BAEE6'},
  research: {bg: '#0D1E19', wash: 'rgba(58, 172, 138, 0.44)', vein: '#58C2A2'},
  labs: {bg: '#22170D', wash: 'rgba(218, 146, 62, 0.46)', vein: '#E5A960'},
  assign: {bg: '#1A1326', wash: 'rgba(154, 118, 218, 0.44)', vein: '#AE8EE6'},
  assess: {bg: '#1F1A0E', wash: 'rgba(226, 182, 92, 0.44)', vein: '#ECC97A'}
};

/** The seven ores set into the walls of the hub: which ore, where (percent of the viewport), its size, tilt and breathing period. */
export const HUB_ORES: {ore: number; x: number; y: number; s: number; rot: number; dur: number; mini?: boolean}[] = [
  {ore: 0, x: 2.5, y: 22, s: 34, rot: -12, dur: 5.2}, {ore: 1, x: 96.4, y: 18, s: 30, rot: 18, dur: 6.1}, {ore: 4, x: 3.2, y: 54, s: 32, rot: -18, dur: 4.6},
  {ore: 3, x: 96.4, y: 48, s: 34, rot: 8, dur: 6.8}, {ore: 5, x: 2.8, y: 82, s: 32, rot: 22, dur: 5.6}, {ore: 2, x: 96.3, y: 78, s: 30, rot: -9, dur: 6.4},
  {ore: 1, x: 3.4, y: 93, s: 24, rot: 14, dur: 4.5, mini: true}
];

/** The box the hook curve is drawn in: the SVG is 800 wide, and as tall as its card. */
export const HOOK_BOX = {x0: 36, x1: 764, y0: 34, y1: 250};
