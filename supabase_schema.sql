-- ============================================================================
-- Skema database Supabase untuk formulir kontak portofolio
-- Tabel: portfolio_messages
-- ----------------------------------------------------------------------------
-- Cara pakai:
--   1. Buka dashboard Supabase > SQL Editor > New query
--   2. Tempel seluruh isi file ini lalu klik Run
-- ============================================================================

create table if not exists public.portfolio_messages (
  id          bigserial primary key,
  full_name   varchar(80)  not null,
  email       varchar(120) not null,
  subject     varchar(120) not null,
  message     text         not null,
  created_at  timestamptz  not null default now()
);

-- Aktifkan Row Level Security agar tabel tidak bisa diakses tanpa aturan
alter table public.portfolio_messages enable row level security;

-- Pengunjung (role anon) hanya boleh MENAMBAH pesan, tidak membaca pesan orang lain
drop policy if exists "Allow anonymous insert" on public.portfolio_messages;
create policy "Allow anonymous insert"
  on public.portfolio_messages
  for insert
  to anon
  with check (true);

-- Hapus aturan baca publik bila sebelumnya pernah dibuat,
-- agar isi kotak masuk hanya bisa dibaca lewat dashboard Supabase
drop policy if exists "Allow public read" on public.portfolio_messages;

-- Beri izin (grant) ke role anon supaya pengunjung bisa MENAMBAH pesan.
-- Tanpa grant, PostgREST akan menolak dengan error 42501 "permission denied".
grant insert on public.portfolio_messages to anon;
grant usage, select on sequence public.portfolio_messages_id_seq to anon;
