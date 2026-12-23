'use client';

import {useLocale, useTranslations} from 'next-intl';
import {signedPct} from '@/components/lab/format';
import Downloads from '../Downloads';
import {rise} from '../parts';
import SiteLink, {isDemoSite} from '../site';
import type {SceneProps} from './types';

/** The three lessons of the chapter, each with its number, the way on, and the numbers to take home. */
export default function OutroScene({active, bars, runs, split}: SceneProps) {
  const t = useTranslations('demo');
  const locale = useLocale();
  const honest = runs['next-open'].summary;
  const peek = runs['same-close'].summary;
  const points = [
    t('outro.point1', {honest: signedPct(honest.totalReturn), peek: signedPct(peek.totalReturn)}),
    t('outro.point2', {changes: honest.changes, hkd: Math.round(honest.costPaidOnCapital * 100000).toLocaleString(locale === 'zh' ? 'zh-CN' : 'en-US')}),
    t('outro.point3', {out: split ? signedPct(split.best.outOfSample) : '…'})
  ];
  return (
    <>
      <div className="st-col">
        <div className="st-col-in">
          <h2 className="st-rise st-h">{t('outro.heading')}</h2>
          <ol className="mt-6 space-y-5">
            {points.map((point, i) => (
              <li key={i} className="st-rise st-p flex gap-4" style={rise(i + 1)}>
                <span className="st-index shrink-0">{i + 1}</span>
                <span>{point}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className={`st-viz ${active ? 'is-active' : ''}`}>
        <div className="w-full max-w-[420px]">
          <SiteLink href="/learn" className="st-card block text-center text-lg font-bold">
            {t('outro.lessons')} <span aria-hidden="true">▸</span>
          </SiteLink>
          <SiteLink href="/" className="st-card mt-3 block text-center text-lg font-bold">
            {t('outro.home')}
          </SiteLink>
          <div className="mt-6">
            <p className="text-sm st-muted">{t('outro.check')}</p>
            <Downloads className="mt-3" bars={bars} runs={runs} />
          </div>
          {isDemoSite && <p className="mt-4 text-sm st-muted">{t('outro.note')}</p>}
        </div>
      </div>
    </>
  );
}
