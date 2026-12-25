'use client';

import type {CSSProperties, ReactNode} from 'react';
import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import OreSpecimen, {ORES} from '@/components/minerals/OreSpecimen';
import type {HubLevel} from '@/lib/welcome-data';
import {sfx} from '@/lib/sfx';

export type OreState = 'done' | 'now' | 'todo';
type Href = Parameters<typeof Link>[0]['href'];

const vars = (style: Record<string, string>) => style as CSSProperties;

/**
 * The Ore Vault: one specimen for each level of the curriculum, rarer the
 * deeper it lies. A specimen is cut (the level is passed), being cut (it is
 * the current level) or still buried. Opening the map lists every unit of
 * every level as it stands in the curriculum.
 */
export default function OreVault({
  levels,
  member,
  states,
  focusIdx,
  unitsDone,
  unitsTotal,
  mapOpen,
  vaultSel,
  onToggleMap,
  onSelect,
  renderSecret
}: {
  levels: HubLevel[];
  member: boolean;
  states: OreState[];
  focusIdx: number;
  unitsDone: number;
  unitsTotal: number;
  mapOpen: boolean;
  vaultSel: number | null;
  onToggleMap: () => void;
  onSelect: (i: number | null) => void;
  renderSecret: (k: number, slotClass: string) => ReactNode;
}) {
  const t = useTranslations('hub');
  const oreNames = t.raw('ores') as {n: string; m: string}[];
  const rarities = t.raw('rarity') as string[];
  const mined = states.filter((s) => s === 'done').length;
  const depthIdx = states.lastIndexOf('now');
  const focus = focusIdx >= 0 ? levels[focusIdx] : null;
  const depth = (i: number) => t('vaultDepth', {i, depth: ORES[i]?.depth ?? 0});
  const picked = vaultSel !== null ? vaultSel : -1;

  return (
    <div className="paper-card mapcard">
      <i className="gold-rim" aria-hidden="true" />
      <div className="cardhead vault-head">
        <h2>
          <span className="vico" aria-hidden="true">
            <svg viewBox="0 0 18 18">
              <path d="M4 6.5 9 2l5 4.5L9 16Z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
              <path d="M4 6.5h10M9 2v14M6.5 6.5 9 16l2.5-9.5" fill="none" stroke="currentColor" strokeWidth="0.8" strokeLinejoin="round" opacity="0.7" />
            </svg>
          </span>
          <span>{t('miniTitle')}</span>
        </h2>
        <span className="goal mono" id="miniGoal">
          {member ? (mined === ORES.length ? t('goalAllDone') : t('goalMember', {gate: focus?.gate ?? ''})) : t('goalGuest')}
        </span>
      </div>

      <div className="vault-grid" id="vault">
        {ORES.map((ore, i) => {
          const st = states[i] ?? 'todo';
          const label = depth(i);
          const stateLabel = st === 'done' ? t('vaultStateDone') : st === 'now' ? t('vaultStateNow') : t('vaultStateTodo');
          return (
            <button
              type="button"
              key={ore.id}
              className={`vault-cell ${st}`}
              data-ore={i}
              style={vars({'--c': ore.g})}
              aria-pressed={vaultSel === i}
              aria-label={`${label} · ${oreNames[i]?.n ?? ''} · ${rarities[ore.rarity - 1] ?? ''} · ${stateLabel}`}
              onMouseEnter={() => sfx().on && sfx().pluck(i)}
              onClick={() => onSelect(vaultSel === i ? null : i)}
            >
              {st === 'done' && (
                <span className="vcheck" aria-hidden="true">
                  ✓
                </span>
              )}
              {st === 'now' && i === focusIdx && unitsTotal > 0 && (
                <span className="vprog" aria-hidden="true">
                  {unitsDone}/{unitsTotal}
                </span>
              )}
              <span className="vgem" aria-hidden="true">
                <OreSpecimen kind={ore.id} />
              </span>
              <span className="vdepth mono">{label}</span>
              <span className="vname">{oreNames[i]?.n}</span>
              <span className="vr" aria-hidden="true">
                {'★'.repeat(ore.rarity)}
                {Array.from({length: 5 - ore.rarity}, (_, k) => (
                  <i key={k}>★</i>
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <p className="vault-sum" id="vaultSum" aria-live="polite">
        {picked >= 0 ? (
          <>
            <b className="mono">{depth(picked)}</b> · {oreNames[picked]?.n} ·{' '}
            <span className="vstars" style={vars({'--c': ORES[picked]?.g})}>
              {'★'.repeat(ORES[picked]?.rarity ?? 1)}
            </span>{' '}
            {rarities[(ORES[picked]?.rarity ?? 1) - 1]} · {t('vaultFor', {t: levels[picked]?.topic ?? ''})} — {oreNames[picked]?.m}
          </>
        ) : member ? (
          mined === ORES.length || depthIdx < 0 ? (
            t('goalAllDone')
          ) : (
            t('vaultStatMember', {done: mined, depth: ORES[depthIdx]?.depth ?? 0, ore: oreNames[depthIdx]?.n ?? ''})
          )
        ) : (
          t('vaultStatGuest')
        )}
      </p>

      <button type="button" className="linkbtn" id="expandMap" aria-expanded={mapOpen} onClick={onToggleMap}>
        {mapOpen ? t('collapse') : t('expand')}
      </button>

      <div className="maprows" id="mapRows" hidden={!mapOpen}>
        {levels.map((level, i) => {
          const units = level.units.filter((u) => u.live || u.extension);
          return (
            <div className="lrow" key={level.id}>
              <b className="id">L{i}</b>
              <div>
                <h3>
                  {level.topic}
                  <span className="tags">
                    <span className="tag ore" style={vars({'--c': ORES[i]?.g})}>
                      {oreNames[i]?.n}
                    </span>
                    {level.parallel && <span className="tag par">{t('tagParallel')}</span>}
                  </span>
                </h3>
                <p>{t('gate', {gate: level.gate})}</p>
                <p>
                  <b>{t('units', {n: units.length})}</b>
                </p>
                <p className="ulinks">
                  {units.map((u) => (
                    <Link key={u.key} href={u.href as Href}>
                      {u.title}
                    </Link>
                  ))}
                </p>
              </div>
            </div>
          );
        })}
        <p className="tiny">{t('mapNote1')}</p>
      </div>
      {renderSecret(2, 'map')}
    </div>
  );
}
