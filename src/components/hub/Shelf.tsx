'use client';

import type {ReactNode} from 'react';
import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {SHELF_KEYS} from '../story/palette';

type Section = (typeof SHELF_KEYS)[number];
type Href = Parameters<typeof Link>[0]['href'];

/**
 * The six sections of the platform on one shelf. Each card leads straight
 * to its section with a single click; the small champagne diamond beside the
 * number locks that section's colour onto the page.
 */
export default function Shelf({
  hrefs,
  badges,
  assignmentCount,
  selected,
  onHover,
  onToggle,
  renderSecret
}: {
  hrefs: Record<Section, Href>;
  badges: Partial<Record<Section, string>>;
  assignmentCount: number;
  selected: Section | null;
  onHover: (key: Section | null) => void;
  onToggle: (key: Section) => void;
  renderSecret: (k: number, slotClass: string) => ReactNode;
}) {
  const t = useTranslations('hub');
  const shelf = t.raw('shelf') as {t: string; d: string}[];

  return (
    <div className="shelf" id="shelf">
      {SHELF_KEYS.map((key, i) => {
        const card = shelf[i];
        const isSelected = selected === key;
        return (
          <span className="shelf-slot" key={key}>
            <Link
              href={hrefs[key]}
              className={`paper-card lift shelf-card tilt${isSelected ? ' is-selected' : ''}`}
              data-gem={key}
              aria-label={`${card?.t ?? ''} — ${i === 4 ? t('shelf.4.d', {count: assignmentCount}) : card?.d ?? ''}`}
              onPointerEnter={() => onHover(key)}
              onPointerLeave={() => onHover(null)}
              onFocus={() => onHover(key)}
              onBlur={() => onHover(null)}
            >
              <i className="gold-rim" aria-hidden="true" />
              <span className="no mono">{String(i + 1).padStart(2, '0')}</span>
              <h3>{card?.t}</h3>
              <p>{i === 4 ? t('shelf.4.d', {count: assignmentCount}) : card?.d}</p>
              {badges[key] && <span className="badge">{badges[key]}</span>}
              {key === 'labs' && <span className="badge">{t('featured')}</span>}
            </Link>
            <button
              type="button"
              className="sel-mark"
              aria-pressed={isSelected}
              aria-label={isSelected ? t('unlockAria', {name: card?.t ?? ''}) : t('lockAria', {name: card?.t ?? ''})}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggle(key);
              }}
            >
              ◆
            </button>
            {i === 3 && renderSecret(3, 'corner')}
          </span>
        );
      })}
    </div>
  );
}
