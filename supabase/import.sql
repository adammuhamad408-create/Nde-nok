-- Import CSV ke Supabase lewat psql \copy.
-- Jalankan dari folder app/:
--   psql "postgresql://postgres:PASSWORD@db.PROJECT_REF.supabase.co:5432/postgres" -f supabase/import.sql
-- Catatan:
-- 1. Jalankan sebagai role postgres, bukan user biasa, supaya RLS tidak memblokir.
-- 2. id dikosongkan di CSV supaya default generate dipakai.
-- 3. Jalankan supabase/schema.sql dulu kalau tabel belum ada.
\set ON_ERROR_STOP on
\copy public.profiles (id, full_name, created_at, updated_at) from 'supabase/profiles.csv' with (format csv, header true)
\copy public.tasks (id, user_id, title, notes, due_date, status, created_at, updated_at) from 'supabase/tasks.csv' with (format csv, header true)
\copy public.documents (id, user_id, title, body, created_at, updated_at) from 'supabase/documents.csv' with (format csv, header true)
