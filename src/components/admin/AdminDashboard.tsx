'use client';

import {useEffect, useMemo, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {createClient} from '@/lib/supabase/browser';
import {isAdmin} from '@/lib/session';
import {getAssignment} from '@/content/assignments';
import {text} from '@/content/localText';
import {CODE_LESSONS, LEVELS} from '@/content/curriculum';
import {QUIZ_REGISTRY, quizText} from '@/content/quizzes';
import {summarizeCohort, type MemberRecord} from '@/lib/adminStats';

type Row = {key: string; label: string; done: number; note: string};
type Group = {key: string; title: string; rows: Row[]};

const day = (value: string | null) =>
  value ? new Date(value).toISOString().slice(0, 10) : '—';

/** One line of a progress table: the name, a bar out of every active member, the count. */
function ProgressRow({label, done, note, outOf}: Row & {outOf: number}) {
  const pct = outOf ? Math.min(100, (done / outOf) * 100) : 0;
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="min-w-0 flex-1 truncate text-navy/80">{label}</span>
      <div className="h-2 w-24 shrink-0 overflow-hidden rounded-full bg-navy/10">
        <div className="h-full rounded-full bg-accent" style={{width: `${pct}%`}} />
      </div>
      <span className="w-28 shrink-0 text-right text-navy">
        <span className="font-semibold">{done}</span>
        {note && <span className="ml-1.5 text-xs text-navy/50">{note}</span>}
      </span>
    </div>
  );
}

function ProgressGroup({group, outOf, note}: {group: Group; outOf: number; note: string}) {
  return (
    <div className="rounded-xl border border-navy/10 bg-white p-5 shadow-sm">
      <h2 className="font-semibold text-navy">{group.title}</h2>
      <div className="mt-3 space-y-2">
        {group.rows.map(({key, ...row}) => (
          <ProgressRow key={key} {...row} outOf={outOf} />
        ))}
      </div>
      <p className="mt-2 text-xs text-navy/40">{note}</p>
    </div>
  );
}

export default function AdminDashboard() {
  const t = useTranslations('admin');
  const tt = useTranslations('tracks');
  const locale = useLocale();
  const [state, setState] = useState<
    'loading' | 'anon' | 'forbidden' | 'error' | 'ready'
  >('loading');
  const [stats, setStats] = useState<ReturnType<typeof summarizeCohort> | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const supabase = createClient();
        const {
          data: {session}
        } = await supabase.auth.getSession();
        if (!session) {
          if (!cancelled) setState('anon');
          return;
        }
        if (!isAdmin(session)) {
          if (!cancelled) setState('forbidden');
          return;
        }
        const {data, error} = await supabase.rpc('admin_progress');
        if (error) {
          if (!cancelled) setState('error');
          return;
        }
        if (!cancelled) {
          setStats(summarizeCohort((data ?? []) as MemberRecord[]));
          setState('ready');
        }
      } catch {
        if (!cancelled) setState('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const summary = useMemo(
    () => ({
      registered: stats?.registered ?? 0,
      active: stats?.active ?? 0,
      totalDone: stats?.lessons.reduce((sum, lesson) => sum + lesson.done, 0) ?? 0
    }),
    [stats]
  );

  /** The four tables: Trading and Research by quiz, Coding by lesson, the assignments. */
  const groups = useMemo<Group[]>(() => {
    if (!stats) return [];
    const quizRows = (track: 'trading' | 'research'): Row[] =>
      stats.quizzes
        .filter((quiz) => quiz.track === track)
        .map((quiz) => ({
          key: quiz.quizId,
          label: quizText(QUIZ_REGISTRY[quiz.quizId].title, locale),
          done: quiz.passed,
          note: t('rowInProgress', {n: quiz.started})
        }));
    return [
      {key: 'trading', title: tt('nameTrading'), rows: quizRows('trading')},
      {key: 'research', title: tt('nameResearch'), rows: quizRows('research')},
      {
        key: 'coding',
        title: tt('nameCoding'),
        rows: stats.lessons.map((lesson) => ({
          key: String(lesson.n),
          label: `${t('lessonLabel', {n: lesson.n})} · ${text(CODE_LESSONS[lesson.n - 1].title, locale)}`,
          done: lesson.done,
          note: ''
        }))
      },
      {
        key: 'assignments',
        title: t('assignmentsTitle'),
        rows: stats.assignments.map((assignment) => ({
          key: assignment.id,
          label: text(getAssignment(assignment.id)?.title ?? {en: assignment.id, zh: assignment.id}, locale),
          done: assignment.passed,
          note: t('rowAttempted', {n: assignment.attempted})
        }))
      }
    ];
  }, [stats, locale, t, tt]);

  const exportCsv = async () => {
    if (!stats) return;
    setExporting(true);
    try {
      const header =
        'email,signup_date,lessons_done,assignments_passed,trading_quizzes_passed,research_quizzes_passed,last_activity\n';
      const rows = stats.members
        .map((r) =>
          `${r.email},${day(r.created_at)},${r.coding},${r.assignments},${r.trading},${r.research},${r.last_activity ? day(r.last_activity) : ''}`
        )
        .join('\n');
      const blob = new Blob([header + rows], {type: 'text/csv;charset=utf-8'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `qfs-progress-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  if (state === 'loading') {
    return <div className="h-8 w-40 animate-pulse rounded bg-navy/10" />;
  }
  if (state === 'anon') {
    return (
      <div className="rounded-xl border border-navy/10 bg-white p-8 text-center shadow-sm">
        <p className="text-sm text-navy/70">{t('needLogin')}</p>
        <Link
          href="/auth"
          className="mt-3 inline-block rounded-full bg-accent px-5 py-2 text-sm font-medium text-white hover:bg-accent/90"
        >
          {t('loginLink')}
        </Link>
      </div>
    );
  }
  if (state === 'forbidden') {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-8 text-sm text-amber-900">
        {t('notAdmin')}
      </div>
    );
  }
  if (state === 'error' || !stats) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-sm text-red-700">
        {t('loadError')}
      </div>
    );
  }

  const ratio = (done: number, total: number) => `${done} / ${total}`;
  const quizTotals = {
    trading: stats.quizzes.filter((quiz) => quiz.track === 'trading').length,
    research: stats.quizzes.filter((quiz) => quiz.track === 'research').length
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {label: t('registered'), value: summary.registered},
          {label: t('activeLearners'), value: summary.active},
          {label: t('totalCompletions'), value: summary.totalDone}
        ].map((c) => (
          <div
            key={c.label}
            className="rounded-xl border border-navy/10 bg-white p-5 shadow-sm"
          >
            <p className="text-xs text-navy/50">{c.label}</p>
            <p className="mt-3 text-3xl font-bold text-navy">{c.value}</p>
          </div>
        ))}
      </div>

      <ProgressGroup
        group={{
          key: 'levels',
          title: t('levelsTitle'),
          rows: stats.levels.map((level) => ({
            key: level.id,
            label: `${level.id} · ${text(LEVELS.find((item) => item.id === level.id)?.topic ?? {en: level.id, zh: level.id}, locale)}`,
            done: level.open ? level.done : 0,
            note: level.open ? t('rowStarted', {n: level.started}) : t('levelUpcoming')
          }))
        }}
        outOf={summary.active}
        note={t('levelsNote')}
      />

      <div className="grid gap-6 md:grid-cols-2">
        {groups.map((group) => (
          <ProgressGroup
            key={group.key}
            group={group}
            outOf={summary.active}
            note={t('groupNote')}
          />
        ))}
      </div>

      <div className="rounded-xl border border-navy/10 bg-white shadow-sm">
        <div className="flex items-center justify-between px-5 py-4">
          <h2 className="font-semibold text-navy">{t('membersTitle')}</h2>
          <button
            onClick={exportCsv}
            disabled={exporting}
            className="rounded-full border border-navy/20 px-4 py-1.5 text-sm text-navy/70 transition hover:border-navy/40 hover:text-navy disabled:opacity-40"
          >
            {exporting ? '…' : `⬇ ${t('exportCsv')}`}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-navy text-white">
                <th className="px-4 py-2.5 font-medium">{t('colEmail')}</th>
                <th className="px-4 py-2.5 font-medium">{t('colSignup')}</th>
                <th className="px-4 py-2.5 font-medium">{t('colLessons')}</th>
                <th className="px-4 py-2.5 font-medium">{t('colAssignments')}</th>
                <th className="px-4 py-2.5 font-medium">{t('colTrading')}</th>
                <th className="px-4 py-2.5 font-medium">{t('colResearch')}</th>
                <th className="px-4 py-2.5 font-medium">{t('colLastActive')}</th>
              </tr>
            </thead>
            <tbody>
              {stats.members.map((r, i) => (
                <tr
                  key={r.email}
                  className={`border-t border-navy/10 ${i % 2 ? 'bg-surface/60' : ''}`}
                >
                  <td className="px-4 py-2.5 text-navy/85">{r.email}</td>
                  <td className="px-4 py-2.5 text-navy/60">{day(r.created_at)}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={
                        r.coding > 0 ? 'font-semibold text-accent' : 'text-navy/40'
                      }
                    >
                      {ratio(r.coding, stats.lessons.length)}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={
                        r.assignments > 0 ? 'font-semibold text-accent' : 'text-navy/40'
                      }
                    >
                      {ratio(r.assignments, stats.assignments.length)}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-navy/60">
                    {ratio(r.trading, quizTotals.trading)}
                  </td>
                  <td className="px-4 py-2.5 text-navy/60">
                    {ratio(r.research, quizTotals.research)}
                  </td>
                  <td className="px-4 py-2.5 text-navy/60">{day(r.last_activity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
