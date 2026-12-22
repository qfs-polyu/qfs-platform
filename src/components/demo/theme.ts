/**
 * The look of the demo. Every colour comes from one palette, so the whole
 * chapter can be dressed differently by changing a single object.
 */
export type Chapter = {id: string; bg: string; accent: string; dark?: boolean};

/** A colour for shapes, a darker one that reads as text, and the text that goes on top of it. */
export type Tone = {line: string; text: string; on: string};

export type Palette = {
  /** all text, axes and outlines */
  ink: string;
  /** the same on a dark closing scene: cream text and lines */
  onDark: {ink: string; muted: string; line: string};
  /** text of second importance, transparency included */
  muted: string;
  /** outlines and slider tracks, transparency included */
  line: string;
  /** white, with the warmth of the palette: cards, buttons, tooltips */
  paper: string;
  /** the colour inside shadows and faint fills, as the three numbers of rgba() */
  shade: string;
  number: {positive: string; negative: string};
  chapters: Chapter[];
  candle: {rising: string; falling: string; fast: string; slow: string; golden: string; death: string};
  timing: {honest: Tone; simplified: Tone; peek: Tone};
  gap: {crossing: Tone; after: Tone};
  cost: {gross: Tone; fees: Tone; net: Tone};
  pick: {first: Tone; second: Tone; gain: string; loss: string};
};

/** The Maillard colours: cream, apricot, caramel, coffee and chestnut. */
export const MAILLARD: Palette = {
  ink: '#2E2018',
  onDark: {ink: '#FFFAF2', muted: 'rgba(255, 250, 242, 0.68)', line: 'rgba(255, 250, 242, 0.24)'},
  muted: 'rgba(46, 32, 24, 0.64)',
  line: 'rgba(46, 32, 24, 0.2)',
  paper: '#FFFDF9',
  shade: '96, 66, 40',
  number: {positive: '#7A4416', negative: '#8E3320'},
  chapters: [
    {id: 'intro', bg: '#F8EADB', accent: '#A9622B'},
    {id: 'strategy', bg: '#F9E7CB', accent: '#9E5B22'},
    {id: 'timing', bg: '#F3D6B8', accent: '#B0552F'},
    {id: 'gap', bg: '#EFE2CE', accent: '#7A4A26'},
    {id: 'cost', bg: '#EED5C4', accent: '#98402A'},
    {id: 'pick', bg: '#E8DAC6', accent: '#6F4A2F'},
    {id: 'outro', bg: '#2E2018', accent: '#D9A05B', dark: true}
  ],
  candle: {rising: '#D6903A', falling: '#3B2619', fast: '#B4432A', slow: '#6B4226', golden: '#E0A83F', death: '#3B2619'},
  timing: {
    honest: {line: '#9E5B22', text: '#7A4416', on: '#fff'},
    simplified: {line: '#8A7563', text: '#6B584A', on: '#fff'},
    peek: {line: '#B0432A', text: '#8E3320', on: '#fff'}
  },
  gap: {
    crossing: {line: '#A53E27', text: '#8E3320', on: '#fff'},
    after: {line: '#A86C1C', text: '#7A4E14', on: '#fff'}
  },
  cost: {
    gross: {line: '#DDA75E', text: '#8A5F1F', on: '#fff'},
    fees: {line: '#C2552F', text: '#8E3320', on: '#fff'},
    net: {line: '#7A4A26', text: '#5C3416', on: '#fff'}
  },
  pick: {first: {line: '#DDA75E', text: '#8A5F1F', on: '#fff'}, second: {line: '#A8442A', text: '#8E3320', on: '#fff'}, gain: '#E2A246', loss: '#3C2619'}
};

/** The colours of Seeing Theory: navy ink, pale tints, teal, blue, orange and magenta. */
export const SEEING_THEORY: Palette = {
  ink: '#2A2738',
  onDark: {ink: '#FFFFFF', muted: 'rgba(255, 255, 255, 0.66)', line: 'rgba(255, 255, 255, 0.22)'},
  muted: 'rgba(42, 39, 56, 0.62)',
  line: 'rgba(42, 39, 56, 0.2)',
  paper: '#FFFFFF',
  shade: '135, 152, 160',
  number: {positive: '#0E9C82', negative: '#D90677'},
  chapters: [
    {id: 'intro', bg: '#D6EFFA', accent: '#1B92C4'},
    {id: 'strategy', bg: '#FFF1BE', accent: '#E5A400'},
    {id: 'timing', bg: '#FFE3D0', accent: '#F27A0F'},
    {id: 'gap', bg: '#D6F4EC', accent: '#0FA98A'},
    {id: 'cost', bg: '#FADCEE', accent: '#D5127A'},
    {id: 'pick', bg: '#E0ECFA', accent: '#2A93D6'},
    {id: 'outro', bg: '#2A2738', accent: '#46C8B2', dark: true}
  ],
  candle: {rising: '#46C8B2', falling: '#D90677', fast: '#F27A0F', slow: '#2A7FD6', golden: '#46C8B2', death: '#D90677'},
  timing: {
    honest: {line: '#46C8B2', text: '#0E9C82', on: '#fff'},
    simplified: {line: '#64BDFF', text: '#1F7BD1', on: '#2A2738'},
    peek: {line: '#FF8B22', text: '#D9640A', on: '#fff'}
  },
  gap: {
    crossing: {line: '#FF8B22', text: '#D9640A', on: '#fff'},
    after: {line: '#64BDFF', text: '#1F7BD1', on: '#fff'}
  },
  cost: {
    gross: {line: '#64BDFF', text: '#1F7BD1', on: '#fff'},
    fees: {line: '#FF8B22', text: '#D9640A', on: '#fff'},
    net: {line: '#46C8B2', text: '#0E9C82', on: '#fff'}
  },
  pick: {first: {line: '#3FA4EA', text: '#1F7BD1', on: '#fff'}, second: {line: '#FF8B22', text: '#D9640A', on: '#fff'}, gain: '#E88A1A', loss: '#2654A8'}
};

/** The palette in use. */
export const palette = MAILLARD;

/** The custom properties a scene is painted with: its accent, and cream text when the scene is dark. */
export const sceneColours = (chapter: Chapter): Record<string, string> => {
  const text = chapter.dark ? palette.onDark : palette;
  return {
    '--st-accent': chapter.accent,
    '--st-ink': text.ink,
    '--st-muted': text.muted,
    '--st-line': text.line,
    '--st-shade': palette.shade,
    '--st-print': palette.ink,
    '--st-paper': palette.paper
  };
};

/** A colour with another transparency: "1F2E3C" and 0.2 give "rgba(31, 46, 60, 0.2)". */
export const withAlpha = (hex: string, alpha: number): string => {
  const value = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
};
