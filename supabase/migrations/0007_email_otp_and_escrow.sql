-- =============================================================================
-- Migration 0007: Real-Time Email OTP Channel & Simulated UPI Escrow Tracking
-- - Adds verified email identity columns (email OTP login without paid SMS)
-- - Extends auth_otp_challenges with explicit channel metadata
-- - Adds milestone escrow status columns to job_applications
-- =============================================================================

alter table public.profiles
  add column if not exists email text,
  add column if not exists email_verified_at timestamptz;

create unique index if not exists idx_profiles_email_unique
  on public.profiles (lower(email))
  where email is not null;

alter table public.private_contacts
  alter column phone_e164 drop not null;

alter table public.private_contacts
  add column if not exists email text;

alter table public.workers
  add column if not exists email text;

alter table public.auth_otp_challenges
  add column if not exists channel text not null default 'phone'
    check (channel in ('phone', 'email'));

alter table public.job_applications
  add column if not exists escrow_status text not null default 'unfunded'
    check (escrow_status in ('unfunded', 'held_demo', 'released_demo')),
  add column if not exists escrow_amount_inr integer check (escrow_amount_inr is null or escrow_amount_inr >= 0),
  add column if not exists escrow_upi_ref text,
  add column if not exists escrow_updated_at timestamptz;
