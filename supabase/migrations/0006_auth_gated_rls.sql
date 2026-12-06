-- =============================================================================
-- Migration 0006: Zero-Public-Leak Policy (Authenticated Reads Only)
-- Blocks unauthenticated anon-key queries from scraping workers, portfolios,
-- jobs, or reviews from Supabase PostgREST before login.
-- =============================================================================

drop policy if exists "Workers publicly readable" on public.workers;
create policy "Workers readable only by authenticated users"
  on public.workers
  for select
  using (auth.role() = 'authenticated');

drop policy if exists "Portfolio publicly readable" on public.portfolio_items;
create policy "Portfolio readable only by authenticated users"
  on public.portfolio_items
  for select
  using (auth.role() = 'authenticated');

drop policy if exists "Jobs publicly readable" on public.jobs;
create policy "Jobs readable only by authenticated users"
  on public.jobs
  for select
  using (auth.role() = 'authenticated');

drop policy if exists "Reviews publicly readable" on public.reviews;
create policy "Reviews readable only by authenticated users"
  on public.reviews
  for select
  using (auth.role() = 'authenticated');
