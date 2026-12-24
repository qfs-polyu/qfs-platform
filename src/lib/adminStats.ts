import {ASSIGNMENTS} from '../content/assignments';
import {QUIZ_REGISTRY} from '../content/quizzes';
import {LEVELS} from '../content/curriculum';
import {TOTAL_LESSONS} from '../content/lessons';
import {computeLearningProgress, quizProgress, type ProgressInput} from './progress';

/**
 * The numbers behind the admin dashboard. Each member's records are judged
 * with the same functions as the learning map, so the dashboard never disagrees
 * with what a learner sees.
 */

/** One member's records, as the `admin_progress` database function returns them. */
export type MemberRecord = {
  email: string;
  created_at: string;
  last_activity: string | null;
  lesson_ids: number[];
  submissions: ProgressInput['submissions'];
  quiz_attempts: ProgressInput['quizAttempts'];
};

export type MemberRow = {
  email: string;
  created_at: string;
  last_activity: string | null;
  coding: number;
  assignments: number;
  trading: number;
  research: number;
};

export type AdminStats = {
  registered: number;
  /** Members with at least one record of any kind. */
  active: number;
  lessons: {n: number; done: number}[];
  quizzes: {track: 'trading' | 'research'; quizId: string; passed: number; started: number}[];
  assignments: {id: string; level: 'L1' | 'L3'; passed: number; attempted: number}[];
  levels: {id: string; open: boolean; done: number; started: number}[];
  members: MemberRow[];
};

const layerOf = (quizId: string) =>
  Number(QUIZ_REGISTRY[quizId].reviewPath.split('/').pop());

/** Every quiz in the registry: the Trading quizzes in registry order, then the Research quizzes by layer. */
export const ADMIN_QUIZZES: {track: 'trading' | 'research'; quizId: string}[] = Object.keys(
  QUIZ_REGISTRY,
)
  .map((quizId) => ({
    track: quizId.startsWith('trading-') ? ('trading' as const) : ('research' as const),
    quizId
  }))
  .sort((a, b) =>
    a.track === b.track
      ? a.track === 'research'
        ? layerOf(a.quizId) - layerOf(b.quizId)
        : 0
      : a.track === 'trading'
        ? -1
        : 1,
  );

const hasRecord = (record: MemberRecord) =>
  record.lesson_ids.length + record.submissions.length + record.quiz_attempts.length > 0;

const emptyRecord: MemberRecord = {
  email: '',
  created_at: '',
  last_activity: null,
  lesson_ids: [],
  submissions: [],
  quiz_attempts: []
};

export function summarizeCohort(records: MemberRecord[]): AdminStats {
  const input = (record: MemberRecord): ProgressInput => ({
    completedLessons: record.lesson_ids,
    submissions: record.submissions,
    quizAttempts: record.quiz_attempts
  });
  const progress = records.map((record) => computeLearningProgress(input(record)));
  // Which levels are open does not depend on the members; a level without any is still open.
  const fresh = computeLearningProgress(input(emptyRecord));

  return {
    registered: records.length,
    active: records.filter(hasRecord).length,
    lessons: Array.from({length: TOTAL_LESSONS}, (_, i) => ({
      n: i + 1,
      done: records.filter((record) => record.lesson_ids.includes(i + 1)).length
    })),
    quizzes: ADMIN_QUIZZES.map(({track, quizId}) => {
      const statuses = records.map((record) => quizProgress(quizId, input(record)).status);
      return {
        track,
        quizId,
        passed: statuses.filter((status) => status === 'passed').length,
        started: statuses.filter((status) => status === 'in_progress').length
      };
    }),
    assignments: ASSIGNMENTS.map((assignment) => ({
      id: assignment.id,
      level: assignment.level,
      passed: records.filter((record) =>
        record.submissions.some(
          (submission) =>
            submission.assignment_id === assignment.id && submission.passed
        )
      ).length,
      attempted: records.filter((record) =>
        record.submissions.some((submission) => submission.assignment_id === assignment.id)
      ).length
    })),
    levels: LEVELS.map((level) => {
      const states = progress
        .map((item) => item.levels.find((entry) => entry.id === level.id))
        .filter((state) => state !== undefined);
      return {
        id: level.id,
        open: fresh.levels.find((entry) => entry.id === level.id)?.status !== 'upcoming',
        // A level the platform cannot judge yet (L4–L5) counts as done once all of its content is.
        done: states.filter(
          (state) =>
            state.status === 'passed' ||
            (state.gate.total > 0 && state.gate.done === state.gate.total)
        ).length,
        started: states.filter((state) => state.gate.done > 0).length
      };
    }),
    members: records.map((record, index) => ({
      email: record.email,
      created_at: record.created_at,
      last_activity: record.last_activity,
      coding: progress[index].tracks.coding.done,
      trading: progress[index].tracks.trading.done,
      research: progress[index].tracks.research.done,
      assignments: new Set(
        record.submissions
          .filter((submission) => submission.passed)
          .map((submission) => submission.assignment_id)
      ).size
    }))
  };
}
