-- =============================================================================
-- Migration 0002: Core Tables, Spatial Indexes & Vector Indexes
-- =============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null,
  full_name text not null,
  preferred_locale public.locale_code not null default 'hi',
  dpdp_consent_at timestamptz,
  dpdp_consent_version text not null default 'v1-2026',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Separate table for sensitive contact & simulated eKYC details so RLS
-- strictly blocks phone numbers until a customer hires the worker.
create table if not exists public.private_contacts (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  phone_e164 text not null,
  ekyc_status public.kyc_status not null default 'unverified',
  ekyc_last4 text,
  ekyc_verified_at timestamptz,
  public_contact_opt_in boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.workers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique not null references public.profiles(id) on delete cascade,
  worker_code text unique not null,
  display_name text not null,
  primary_trade public.trade_type not null,
  skills text[] not null default '{}',
  years_experience integer not null default 0 check (years_experience between 0 and 60),
  city text not null,
  state_code text not null,
  area text not null,
  location geography(Point, 4326) not null,
  availability public.availability_status not null default 'available',
  preferred_work_type public.work_preference not null default 'both',
  daily_rate_inr integer not null default 700 check (daily_rate_inr >= 200),
  languages text[] not null default '{"hi"}',
  bio text not null default '',
  photo_url text,
  voice_created boolean not null default false,
  onboarding_seconds integer,
  kyc_verified boolean not null default false,
  response_rate numeric(5,2) not null default 95.00 check (response_rate between 0 and 100),
  avg_rating numeric(3,2) not null default 0.00 check (avg_rating between 0 and 5),
  total_reviews integer not null default 0,
  completed_jobs_count integer not null default 0,
  trust_score integer not null default 0 check (trust_score between 0 and 100),
  trust_breakdown jsonb not null default '{}'::jsonb,
  credential_jws text,
  credential_issued_at timestamptz,
  search_embedding vector(768),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_workers_location on public.workers using gist (location);
create index if not exists idx_workers_trade on public.workers (primary_trade);
create index if not exists idx_workers_city on public.workers (city);
create index if not exists idx_workers_trust on public.workers (trust_score desc);
create index if not exists idx_workers_embedding on public.workers using ivfflat (search_embedding vector_cosine_ops) with (lists = 20);

create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.workers(id) on delete cascade,
  title text not null,
  category public.trade_type not null,
  description text not null,
  skills_shown text[] not null default '{}',
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  before_url text,
  after_url text not null,
  video_poster_url text,
  sha256_hash text not null,
  perceptual_hash text not null,
  exif_geo_present boolean not null default false,
  exif_timestamp timestamptz,
  is_duplicate boolean not null default false,
  ai_quality_score integer not null default 75 check (ai_quality_score between 0 and 100),
  ai_authenticity_score integer not null default 78 check (ai_authenticity_score between 0 and 100),
  authenticity_notes text,
  verified_by_site boolean not null default false,
  sort_order integer not null default 0,
  language public.locale_code not null default 'en',
  created_at timestamptz not null default now()
);

create index if not exists idx_portfolio_worker on public.portfolio_items (worker_id, sort_order);
create index if not exists idx_portfolio_phash on public.portfolio_items (perceptual_hash);

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null,
  trade public.trade_type not null,
  required_skills text[] not null default '{}',
  city text not null,
  area text not null,
  location geography(Point, 4326) not null,
  budget_min_inr integer not null check (budget_min_inr > 0),
  budget_max_inr integer not null check (budget_max_inr >= budget_min_inr),
  duration_days integer not null default 1 check (duration_days >= 1),
  fair_wage_flag boolean not null default false,
  fair_wage_hint text,
  status public.job_status not null default 'open',
  search_embedding vector(768),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_jobs_location on public.jobs using gist (location);
create index if not exists idx_jobs_status_trade on public.jobs (status, trade);

create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  worker_id uuid not null references public.workers(id) on delete cascade,
  status public.application_status not null default 'applied',
  worker_note text,
  proposed_rate_inr integer,
  match_score numeric(5,2),
  match_reason text,
  fair_checklist_confirmed boolean not null default false,
  dispute_summary jsonb,
  customer_confirmed_complete boolean not null default false,
  worker_confirmed_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (job_id, worker_id)
);

create index if not exists idx_applications_job on public.job_applications (job_id);
create index if not exists idx_applications_worker on public.job_applications (worker_id);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  application_id uuid unique not null references public.job_applications(id) on delete cascade,
  worker_id uuid not null references public.workers(id) on delete cascade,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists idx_reviews_worker on public.reviews (worker_id, created_at desc);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  event_type text not null,
  title text not null,
  body text not null,
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications (user_id, created_at desc);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text unique not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.webauthn_credentials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  credential_id text unique not null,
  public_key text not null,
  counter bigint not null default 0,
  device_label text,
  created_at timestamptz not null default now()
);

create table if not exists public.city_wage_benchmarks (
  id serial primary key,
  city text not null,
  trade public.trade_type not null,
  indicative_min_daily_inr integer not null,
  indicative_fair_daily_inr integer not null,
  indicative_skilled_daily_inr integer not null,
  source_note text not null default 'Indicative benchmark derived from state PWD/minimum wage bands (demo reference)',
  unique (city, trade)
);

create table if not exists public.embedding_cache (
  text_hash text primary key,
  query_text text not null,
  embedding vector(768) not null,
  model_id text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.safety_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  target_type text not null check (target_type in ('worker', 'customer', 'job')),
  target_id uuid not null,
  category text not null check (category in ('wage_dispute', 'safety_concern', 'fake_profile', 'harassment', 'other')),
  details text not null,
  status text not null default 'open',
  created_at timestamptz not null default now()
);
