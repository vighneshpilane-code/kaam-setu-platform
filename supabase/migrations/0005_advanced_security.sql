-- =============================================================================
-- Migration 0005: Database High-Security Hardening (Defense-in-Depth)
-- - DB-backed OTP challenge & session JTI revocation tables (service_role only)
-- - Append-only immutable security_audit_logs with UPDATE/DELETE rejection
-- - Postgres pipeline state-machine enforcement on job_applications
-- - Privileged column protection triggers against client JWT mass-assignment
-- - security_invoker = true public passport view & strict CHECK constraints
-- =============================================================================

-- 1. OTP Challenge Table (HMAC digests only, zero plaintext OTP storage)
create table if not exists public.auth_otp_challenges (
  phone_hash text primary key,
  otp_hmac text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0 check (attempts >= 0 and attempts <= 20),
  locked_until timestamptz,
  last_sent_at timestamptz not null default now(),
  ip_hash text,
  created_at timestamptz not null default now()
);

alter table public.auth_otp_challenges enable row level security;
-- Intentionally NO select/insert/update/delete policies for anon/authenticated:
-- only service_role (server-side) may access OTP challenges.

-- 2. Revoked Session JTI Store (for instant Sign Out / Sign Out Everywhere)
create table if not exists public.revoked_sessions (
  jti text primary key,
  profile_id uuid references public.profiles(id) on delete cascade,
  revoked_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists idx_revoked_sessions_exp on public.revoked_sessions (expires_at);
alter table public.revoked_sessions enable row level security;

-- 3. Immutable Security & Trust Audit Log
create table if not exists public.security_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role text not null default 'anonymous',
  event_type text not null,
  target_type text,
  target_id text,
  ip_hash text,
  ua_hash text,
  outcome text not null check (outcome in ('allowed', 'blocked', 'locked', 'failed')),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_actor_time on public.security_audit_logs (actor_id, created_at desc);
alter table public.security_audit_logs enable row level security;

create policy "Users can view their own security audit log"
  on public.security_audit_logs
  for select
  using (auth.uid() = actor_id);

create or replace function public.reject_audit_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'security_audit_logs is append-only and immutable';
end;
$$;

drop trigger if exists trg_audit_immutable on public.security_audit_logs;
create trigger trg_audit_immutable
before update or delete on public.security_audit_logs
for each row execute function public.reject_audit_mutation();

-- 4. Application Pipeline State-Machine Trigger (blocks skipped states or post-completion reversals)
create or replace function public.enforce_application_state_machine()
returns trigger
language plpgsql
as $$
begin
  if new.status = old.status then
    return new;
  end if;

  if old.status = 'applied' and new.status in ('shortlisted', 'hired', 'rejected') then
    return new;
  elsif old.status = 'shortlisted' and new.status in ('hired', 'rejected') then
    return new;
  elsif old.status = 'hired' and new.status in ('in_progress', 'completed', 'rejected') then
    return new;
  elsif old.status = 'in_progress' and new.status = 'completed' then
    return new;
  end if;

  raise exception 'Invalid job_applications state transition from % to %', old.status, new.status;
end;
$$;

drop trigger if exists trg_enforce_app_state_machine on public.job_applications;
create trigger trg_enforce_app_state_machine
before update on public.job_applications
for each row execute function public.enforce_application_state_machine();

-- 5. Privileged Column Tamper-Protection Triggers (blocks PostgREST mass assignment)
create or replace function public.protect_privileged_profile_columns()
returns trigger
language plpgsql
as $$
declare
  jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
begin
  if jwt_role <> 'service_role' and jwt_role <> '' then
    if new.role is distinct from old.role then
      raise exception 'Insufficient privileges to modify profiles.role';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_role on public.profiles;
create trigger trg_protect_profile_role
before update on public.profiles
for each row execute function public.protect_privileged_profile_columns();

create or replace function public.protect_privileged_worker_columns()
returns trigger
language plpgsql
as $$
declare
  jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
begin
  if jwt_role <> 'service_role' and jwt_role <> '' then
    if new.worker_code is distinct from old.worker_code
       or new.kyc_verified is distinct from old.kyc_verified
       or new.trust_score is distinct from old.trust_score
       or new.trust_breakdown is distinct from old.trust_breakdown
       or new.completed_jobs_count is distinct from old.completed_jobs_count
       or new.avg_rating is distinct from old.avg_rating
       or new.total_reviews is distinct from old.total_reviews then
      raise exception 'Privileged trust/verification columns can only be updated by verified server workflows';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_worker_cols on public.workers;
create trigger trg_protect_worker_cols
before update on public.workers
for each row execute function public.protect_privileged_worker_columns();

-- 6. Safe Public Worker View (security_invoker = true)
create or replace view public.public_workers_safe
with (security_invoker = true) as
select
  id,
  worker_code,
  display_name,
  primary_trade,
  skills,
  years_experience,
  city,
  state_code,
  area,
  availability,
  preferred_work_type,
  daily_rate_inr,
  languages,
  bio,
  photo_url,
  voice_created,
  kyc_verified,
  avg_rating,
  total_reviews,
  completed_jobs_count,
  trust_score,
  trust_breakdown,
  created_at
from public.workers;

-- 7. Strict Input Bounds & Format Constraints
alter table public.private_contacts
  drop constraint if exists chk_phone_e164_format,
  add constraint chk_phone_e164_format check (phone_e164 ~ '^\+?[1-9][0-9]{7,14}$');

alter table public.jobs
  drop constraint if exists chk_job_title_len,
  add constraint chk_job_title_len check (char_length(title) between 4 and 140),
  drop constraint if exists chk_job_desc_len,
  add constraint chk_job_desc_len check (char_length(description) between 10 and 2000);

alter table public.reviews
  drop constraint if exists chk_review_comment_len,
  add constraint chk_review_comment_len check (char_length(comment) between 5 and 800);
