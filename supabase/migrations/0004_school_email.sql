-- School-email sign-up rule (paste into Supabase SQL Editor and Run)
-- The sign-up form only accepts PolyU addresses. This trigger enforces the same
-- rule where the account is created, so a request that skips the form is
-- refused as well. Accounts without an email (anonymous, phone, some OAuth
-- logins) are refused too: revisit this rule before enabling such logins.
-- To remove the rule:
--   drop trigger require_school_email_on_insert on auth.users;

create or replace function public.require_school_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is not null
     and (lower(new.email) like '%@polyu.edu.hk'
          or lower(new.email) like '%@connect.polyu.hk') then
    return new;
  end if;
  raise exception 'Sign-up is limited to PolyU school email addresses'
    using errcode = 'P0001',
          hint = 'Use an address ending in @polyu.edu.hk or @connect.polyu.hk';
end;
$$;

drop trigger if exists require_school_email_on_insert on auth.users;
create trigger require_school_email_on_insert
  before insert on auth.users
  for each row execute function public.require_school_email();
