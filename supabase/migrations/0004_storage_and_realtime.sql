-- =============================================================================
-- Migration 0004: Supabase Storage Bucket & Realtime Publication
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'kaamsetu-media',
  'kaamsetu-media',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm', 'audio/webm']
)
on conflict (id) do nothing;

create policy "Public read access to kaamsetu-media"
on storage.objects for select
using (bucket_id = 'kaamsetu-media');

create policy "Authenticated users upload to own folder"
on storage.objects for insert
with check (
  bucket_id = 'kaamsetu-media'
  and auth.role() = 'authenticated'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Authenticated users update own folder media"
on storage.objects for update
using (
  bucket_id = 'kaamsetu-media'
  and auth.role() = 'authenticated'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Enable Realtime on pipeline tables
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.job_applications;
    alter publication supabase_realtime add table public.notifications;
    alter publication supabase_realtime add table public.jobs;
  end if;
exception
  when duplicate_object then null;
end $$;
