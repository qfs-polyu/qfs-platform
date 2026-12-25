/**
 * The six ores of the Ore Vault: one for each level of the curriculum, rarer
 * as the level goes deeper. Every ore is a faceted crystal drawn as SVG —
 * three or four faces shaded from dark to light, a lit core face and a hairline
 * along each edge — so the stone keeps its mineral colour inside the black-gold
 * display case. The same crystals light the cave of the intro and the walls of
 * the hub.
 */
import type {CSSProperties} from 'react';

export type OreKind = 'hex' | 'cluster' | 'cube' | 'prism' | 'geode' | 'star';

export type Ore = {
  id: OreKind;
  /** how deep in the mine it lies, in metres */
  depth: number;
  /** rarity, from 1 (common) to 5 (legendary) */
  rarity: number;
  /** the colour of the archive palette (the intro and the cave) */
  c: string;
  /** the brightened gem colour used on the hub's dark ground */
  g: string;
};

/** Level L0 → L5, in the order of the curriculum. */
export const ORES: Ore[] = [
  {id: 'hex', depth: 20, rarity: 1, c: '#C04A2B', g: '#E66E4C'},
  {id: 'cluster', depth: 80, rarity: 2, c: '#1E5C8E', g: '#5CA4DF'},
  {id: 'cube', depth: 160, rarity: 2, c: '#A9622B', g: '#E5B85C'},
  {id: 'prism', depth: 260, rarity: 3, c: '#C4782A', g: '#E2984D'},
  {id: 'geode', depth: 380, rarity: 4, c: '#1F6E5A', g: '#47B899'},
  {id: 'star', depth: 500, rarity: 5, c: '#62468F', g: '#A484DE'}
];

/** The ore that stands for each section of the platform. */
export const ORE_KIND: Record<string, OreKind> = {labs: 'prism', coding: 'cluster', research: 'geode', trading: 'hex'};

type Face =
  | {shape: 'poly'; points: string; fm: number; mx: string; core?: boolean}
  | {shape: 'ellipse'; rx: number; ry: number; fm: number; mx: string; core?: boolean}
  | {shape: 'line'; d: string};

const poly = (points: string, fm: number, mx = '#fff', core = false): Face => ({shape: 'poly', points, fm, mx, core});
const ellipse = (rx: number, ry: number, fm: number, mx = '#fff', core = false): Face => ({shape: 'ellipse', rx, ry, fm, mx, core});
const line = (d: string): Face => ({shape: 'line', d});
const DARK = '#0F0C0A';
const LIGHT = '#FFF6E2';

const SHAPES: Record<OreKind, Face[]> = {
  hex: [
    poly('16,2 6,11 6,23 16,31 12,17', 50, DARK),
    poly('16,2 26,11 26,23 16,31 20,17', 100),
    poly('16,2 20,17 16,31 12,17', 58, LIGHT, true),
    line('M16 2 L12 17 L16 31 M16 2 L20 17 L16 31')
  ],
  cluster: [
    poly('18,18 27,18 27,28 18,28', 50, DARK),
    poly('18,18 21,15 30,15 27,18', 96),
    poly('3,16 11,16 11,28 3,28', 82),
    poly('3,16 6,13 14,13 11,16', 96),
    poly('20,9 24,5 24,24 20,28', 50, DARK),
    poly('10,9 20,9 20,28 10,28', 100, '#fff', true),
    poly('10,9 14,5 24,5 20,9', 58, LIGHT),
    line('M10 9 L20 9 M10 9 V28 M20 9 V28')
  ],
  cube: [
    poly('4,10 16,16 16,30 4,24', 50, DARK),
    poly('16,16 28,10 28,24 16,30', 100),
    poly('16,4 28,10 16,16 4,10', 58, LIGHT, true),
    line('M4 10 L16 16 L28 10 M16 16 V30')
  ],
  prism: [
    poly('7,6 12,13 14,29 8,26', 50, DARK),
    poly('12,13 27,9 24,25 14,29', 100),
    poly('7,6 22,3 27,9 12,13', 58, LIGHT, true),
    line('M7 6 L12 13 L14 29 M12 13 L27 9')
  ],
  geode: [
    ellipse(13, 12, 44, DARK),
    ellipse(10, 9.2, 100),
    ellipse(7, 6.4, 58, LIGHT, true),
    ellipse(3.4, 3, 32, DARK),
    line('M4.6 13.5 C8 6.5 24 5.5 27.4 13.5 M6.5 21 C10 26.5 22 27 25.5 21')
  ],
  star: [
    poly('16,2 12,9 12,23 16,30 14.5,16', 50, DARK),
    poly('16,2 20,9 20,23 16,30 17.5,16', 100),
    poly('16,2 17.5,16 16,30 14.5,16', 58, LIGHT, true),
    line('M16 2 L14.5 16 L16 30 M16 2 L17.5 16 L16 30 M16 0 V3 M14.5 1.5 H17.5')
  ]
};

/** The faces of a polygon whose centre lies above the middle of the stone: the upper half, outlined while mining. */
const upperHalf = (points: string): boolean => {
  const list = points.split(' ').map((point) => point.split(',').map(Number));
  const meanY = list.reduce((sum, [, y]) => sum + y, 0) / list.length;
  return meanY / list.length < 15;
};

const faceStyle = (face: {fm: number; mx: string}) => ({'--fm': `${face.fm}%`, '--mx': face.mx}) as CSSProperties;

/** One ore specimen, 32 × 32 units, sized by its container. */
export default function OreSpecimen({kind}: {kind: OreKind}) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      {SHAPES[kind].map((face, index) => {
        if (face.shape === 'line') return <path key={index} className="hl" d={face.d} />;
        const cls = `f${face.core ? ' f-core' : ''}`;
        const hi = face.shape === 'poly' && upperHalf(face.points);
        return face.shape === 'poly' ? (
          <polygon key={index} className={cls} points={face.points} style={faceStyle(face)} data-hi={hi ? '1' : undefined} />
        ) : (
          <ellipse key={index} className={cls} cx="16" cy="16" rx={face.rx} ry={face.ry} style={faceStyle(face)} />
        );
      })}
    </svg>
  );
}
