-- =============================================================================
-- Migration 0001: Extensions & Custom Enum Types for KAAM-SETU
-- Requires PostgreSQL 15+ with PostGIS and pgvector enabled (Supabase default)
-- =============================================================================

create extension if not exists pgcrypto;
create extension if not exists postgis;
create extension if not exists vector;
create extension if not exists pg_trgm;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('worker', 'customer', 'admin');
  end if;
  if not exists (select 1 from pg_type where typname = 'trade_type') then
    create type public.trade_type as enum (
      'mason',
      'carpenter',
      'electrician',
      'plumber',
      'painter',
      'welder',
      'labourer'
    );
  end if;
  if not exists (select 1 from pg_type where typname = 'availability_status') then
    create type public.availability_status as enum ('available', 'busy', 'offline');
  end if;
  if not exists (select 1 from pg_type where typname = 'work_preference') then
    create type public.work_preference as enum ('daily_wage', 'contract', 'both');
  end if;
  if not exists (select 1 from pg_type where typname = 'job_status') then
    create type public.job_status as enum ('open', 'in_progress', 'completed', 'cancelled');
  end if;
  if not exists (select 1 from pg_type where typname = 'application_status') then
    create type public.application_status as enum (
      'applied',
      'shortlisted',
      'hired',
      'in_progress',
      'completed',
      'rejected'
    );
  end if;
  if not exists (select 1 from pg_type where typname = 'kyc_status') then
    create type public.kyc_status as enum ('unverified', 'pending', 'verified_simulated');
  end if;
  if not exists (select 1 from pg_type where typname = 'locale_code') then
    create type public.locale_code as enum ('en', 'hi', 'mr');
  end if;
end $$;
