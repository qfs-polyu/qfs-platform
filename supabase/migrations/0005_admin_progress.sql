-- Admin dashboard: every member's progress across the three tracks and the assignments.
-- Run after 0002_admin.sql (which defines is_admin) and 0003_assignments_and_quizzes.sql.
-- One row per member; the dashboard judges each row with the same rules as the learning map.

create or replace function public.admin_progress()
returns table (
  email text,
  created_at timestamptz,
  last_activity timestamptz,
  lesson_ids integer[],
  submissions jsonb,
  quiz_attempts jsonb
)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;
  return query
  select u.email::text,
         u.created_at,
         greatest(
           lp.last_lesson,
           (select max(s.created_at)
              from public.assignment_submissions s where s.user_id = u.id),
           (select max(q.created_at)
              from public.quiz_attempts q where q.user_id = u.id)
         ),
         coalesce(lp.lesson_ids, '{}'::integer[]),
         coalesce(
           (select jsonb_agg(jsonb_build_object('assignment_id', s.assignment_id, 'passed', s.passed))
              from public.assignment_submissions s where s.user_id = u.id),
           '[]'::jsonb),
         coalesce(
           (select jsonb_agg(jsonb_build_object('quiz_id', q.quiz_id, 'answers', q.answers, 'created_at', q.created_at))
              from public.quiz_attempts q where q.user_id = u.id),
           '[]'::jsonb)
  from auth.users u
  left join (
    select user_id, array_agg(lesson_id) as lesson_ids, max(completed_at) as last_lesson
    from public.lesson_progress
    group by user_id
  ) lp on lp.user_id = u.id
  order by u.created_at;
end $$;

grant execute on function public.admin_progress() to authenticated;
