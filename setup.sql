-- Dogear: run once in Supabase -> SQL Editor, in the same project Ledger uses.
-- Safe to run again. It adds one table and does not touch Ledger's data.
create table if not exists public.dogear_items (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  list       text not null,
  id         text not null,
  data       jsonb not null default '{}'::jsonb,
  edited_at  bigint not null,
  deleted    boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, list, id)
);
create index if not exists dogear_items_pull on public.dogear_items (user_id, updated_at);
alter table public.dogear_items enable row level security;
drop policy if exists "own dogear items" on public.dogear_items;
create policy "own dogear items" on public.dogear_items for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.dogear_items from anon;
grant select, insert, update, delete on public.dogear_items to authenticated;

-- The server stamps each save, so devices with wrong clocks still pick up every change.
create or replace function public.dogear_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := clock_timestamp(); return new; end $$;
drop trigger if exists dogear_touch on public.dogear_items;
create trigger dogear_touch before insert or update on public.dogear_items for each row execute function public.dogear_touch();

-- Photos share Ledger's private "documents" bucket, each person in their own folder.
insert into storage.buckets (id, name, public, file_size_limit) values ('documents', 'documents', false, 20971520) on conflict (id) do nothing;
drop policy if exists "own documents" on storage.objects;
create policy "own documents" on storage.objects for all to authenticated
  using      (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
