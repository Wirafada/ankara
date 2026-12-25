-- 016 · Lepas PostGIS
-- ANKARA tidak memakai PostGIS: tidak ada kolom geometry/geography, fungsi ST_*,
-- atau kode yang memanggilnya. Ekstensi ini hanya terpasang dari 001_initial_schema.
-- Melepasnya menghapus tiga temuan pemeriksa keamanan Supabase:
--   - public.spatial_ref_sys tanpa RLS (milik supabase_admin, tak bisa diberi RLS),
--   - fungsi SECURITY DEFINER st_estimatedextent yang bisa dipanggil anon,
--   - ekstensi terpasang di skema public.
-- Sudah dijalankan di produksi pada 25 Des 2026.
-- Bila nanti butuh data spasial, pasang di skema terpisah:
--   create extension postgis schema extensions;

drop extension if exists postgis;
