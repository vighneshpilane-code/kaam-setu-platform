-- =============================================================================
-- Migration 0003: PostGIS + pgvector RPC, Verified-Review Trigger & RLS
-- =============================================================================

-- Updated-at maintenance trigger
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_touch on public.profiles;
create trigger trg_profiles_touch before update on public.profiles
for each row execute function public.touch_updated_at();

drop trigger if exists trg_workers_touch on public.workers;
create trigger trg_workers_touch before update on public.workers
for each row execute function public.touch_updated_at();

drop trigger if exists trg_jobs_touch on public.jobs;
create trigger trg_jobs_touch before update on public.jobs
for each row execute function public.touch_updated_at();

drop trigger if exists trg_applications_touch on public.job_applications;
create trigger trg_applications_touch before update on public.job_applications
for each row execute function public.touch_updated_at();

-- Enforce rule: reviews ONLY allowed after a completed AND customer-confirmed job
create or replace function public.enforce_confirmed_review()
returns trigger
language plpgsql
as $$
declare
  app_rec record;
begin
  select ja.status, ja.customer_confirmed_complete, ja.worker_id, j.customer_id
    into app_rec
  from public.job_applications ja
  join public.jobs j on j.id = ja.job_id
  where ja.id = new.application_id
    and ja.job_id = new.job_id;

  if not found then
    raise exception 'Referenced job application does not exist';
  end if;

  if app_rec.status <> 'completed' or app_rec.customer_confirmed_complete <> true then
    raise exception 'Reviews are permitted only after job completion is confirmed';
  end if;

  if app_rec.worker_id <> new.worker_id or app_rec.customer_id <> new.customer_id then
    raise exception 'Review parties do not match the completed job';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_confirmed_review on public.reviews;
create trigger trg_enforce_confirmed_review
before insert on public.reviews
for each row execute function public.enforce_confirmed_review();

-- Hybrid spatial + pgvector + trust worker matching RPC
create or replace function public.match_workers_hybrid(
  query_embedding vector(768),
  target_trade public.trade_type default null,
  ref_lat double precision default 18.5204,
  ref_lng double precision default 73.8567,
  max_distance_km double precision default 35.0,
  limit_count integer default 10
)
returns table (
  worker_id uuid,
  worker_code text,
  display_name text,
  primary_trade public.trade_type,
  city text,
  area text,
  distance_km double precision,
  semantic_similarity double precision,
  trust_score integer,
  avg_rating numeric,
  availability public.availability_status,
  hybrid_score double precision
)
language sql
stable
as $$
  with ref as (
    select st_setsrid(st_makepoint(ref_lng, ref_lat), 4326)::geography as pt
  )
  select
    w.id as worker_id,
    w.worker_code,
    w.display_name,
    w.primary_trade,
    w.city,
    w.area,
    round((st_distance(w.location, ref.pt) / 1000.0)::numeric, 2)::double precision as distance_km,
    case
      when w.search_embedding is not null and query_embedding is not null
        then greatest(0, 1 - (w.search_embedding <=> query_embedding))
      else 0.5
    end as semantic_similarity,
    w.trust_score,
    w.avg_rating,
    w.availability,
    (
      0.35 * (case when w.search_embedding is not null and query_embedding is not null
                   then greatest(0, 1 - (w.search_embedding <=> query_embedding))
                   else 0.5 end)
      + 0.25 * greatest(0, 1 - (st_distance(w.location, ref.pt) / (max_distance_km * 1000.0)))
      + 0.15 * (case w.availability when 'available' then 1.0 when 'busy' then 0.4 else 0.1 end)
      + 0.15 * (w.trust_score / 100.0)
      + 0.10 * (coalesce(w.avg_rating, 0) / 5.0)
    ) as hybrid_score
  from public.workers w, ref
  where (target_trade is null or w.primary_trade = target_trade)
    and st_dwithin(w.location, ref.pt, max_distance_km * 1000.0)
  order by hybrid_score desc
  limit limit_count;
$$;

-- =============================================================================
-- Row Level Security (RLS) Everywhere
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.private_contacts enable row level security;
alter table public.workers enable row level security;
alter table public.portfolio_items enable row level security;
alter table public.jobs enable row level security;
alter table public.job_applications enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.webauthn_credentials enable row level security;
alter table public.city_wage_benchmarks enable row level security;
alter table public.embedding_cache enable row level security;
alter table public.safety_reports enable row level security;

-- Profiles
create policy "Profiles readable by self" on public.profiles
  for select using (auth.uid() = id);
create policy "Profiles insertable by self" on public.profiles
  for insert with check (auth.uid() = id);
create policy "Profiles updatable by self" on public.profiles
  for update using (auth.uid() = id);

-- Private Contacts: phone hidden until hire is accepted or worker opts in
create policy "Private contacts readable by owner or hiring customer" on public.private_contacts
  for select using (
    auth.uid() = profile_id
    or public_contact_opt_in = true
    or exists (
      select 1
      from public.workers w
      join public.job_applications ja on ja.worker_id = w.id
      join public.jobs j on j.id = ja.job_id
      where w.profile_id = private_contacts.profile_id
        and j.customer_id = auth.uid()
        and ja.status in ('hired', 'in_progress', 'completed')
    )
  );

create policy "Private contacts managed by owner" on public.private_contacts
  for all using (auth.uid() = profile_id) with check (auth.uid() = profile_id);

-- Workers: public discovery passport without private phone
create policy "Workers publicly readable" on public.workers
  for select using (true);
create policy "Workers insertable by owner" on public.workers
  for insert with check (auth.uid() = profile_id);
create policy "Workers updatable by owner" on public.workers
  for update using (auth.uid() = profile_id);

-- Portfolio items
create policy "Portfolio publicly readable" on public.portfolio_items
  for select using (true);
create policy "Portfolio managed by worker owner" on public.portfolio_items
  for all using (
    exists (
      select 1 from public.workers w
      where w.id = portfolio_items.worker_id and w.profile_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workers w
      where w.id = portfolio_items.worker_id and w.profile_id = auth.uid()
    )
  );

-- Jobs
create policy "Jobs publicly readable" on public.jobs
  for select using (true);
create policy "Jobs insertable by customer" on public.jobs
  for insert with check (auth.uid() = customer_id);
create policy "Jobs updatable by customer" on public.jobs
  for update using (auth.uid() = customer_id);

-- Job applications
create policy "Applications visible to involved worker or customer" on public.job_applications
  for select using (
    exists (select 1 from public.workers w where w.id = job_applications.worker_id and w.profile_id = auth.uid())
    or exists (select 1 from public.jobs j where j.id = job_applications.job_id and j.customer_id = auth.uid())
  );

create policy "Worker can apply to open job" on public.job_applications
  for insert with check (
    exists (select 1 from public.workers w where w.id = job_applications.worker_id and w.profile_id = auth.uid())
  );

create policy "Involved parties can update pipeline" on public.job_applications
  for update using (
    exists (select 1 from public.workers w where w.id = job_applications.worker_id and w.profile_id = auth.uid())
    or exists (select 1 from public.jobs j where j.id = job_applications.job_id and j.customer_id = auth.uid())
  );

-- Reviews
create policy "Reviews publicly readable" on public.reviews
  for select using (true);
create policy "Customer can review own completed job" on public.reviews
  for insert with check (auth.uid() = customer_id);

-- Notifications
create policy "Users manage own notifications" on public.notifications
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Push subscriptions & WebAuthn
create policy "Users manage own push subscriptions" on public.push_subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own webauthn credentials" on public.webauthn_credentials
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Benchmarks & Safety Reports
create policy "Wage benchmarks publicly readable" on public.city_wage_benchmarks
  for select using (true);

create policy "Reports created by authenticated user" on public.safety_reports
  for insert with check (auth.uid() = reporter_id or reporter_id is null);
create policy "Users view own safety reports" on public.safety_reports
  for select using (auth.uid() = reporter_id);
