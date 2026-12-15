-- NUSANTARA PULSE — Skema Rapor Keputusan (Supabase PostgreSQL)
-- Jalankan berkas ini di Supabase SQL Editor sekali saja.
-- Prinsip SDG 16:
--   1. Publik (anon/authenticated) hanya boleh MEMBACA (SELECT).
--   2. Penulisan (INSERT/UPDATE) hanya dilakukan melalui server Next.js
--      (SUPABASE_SERVICE_ROLE_KEY) untuk sesi Peran Demo Analis yang terverifikasi.
--   3. Riwayat perubahan bersifat APPEND-ONLY: entri lama tidak bisa diubah atau dihapus.

CREATE TABLE IF NOT EXISTS public.catatan_keputusan (
  id TEXT PRIMARY KEY,
  provinsi_id TEXT NOT NULL,
  komoditas TEXT NOT NULL,
  skenario JSONB NOT NULL,
  hasil JSONB NOT NULL,
  alasan TEXT NOT NULL CHECK (char_length(trim(alasan)) >= 15),
  status TEXT NOT NULL CHECK (status IN ('ditinjau', 'diputuskan', 'dilaksanakan', 'dievaluasi')),
  label TEXT NOT NULL DEFAULT 'CONTOH' CHECK (label = 'CONTOH'),
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT now(),
  diperbarui_pada TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.riwayat_keputusan (
  id BIGSERIAL PRIMARY KEY,
  keputusan_id TEXT NOT NULL REFERENCES public.catatan_keputusan(id) ON DELETE RESTRICT,
  waktu TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL CHECK (status IN ('ditinjau', 'diputuskan', 'dilaksanakan', 'dievaluasi')),
  catatan TEXT NOT NULL CHECK (char_length(trim(catatan)) >= 5)
);

CREATE INDEX IF NOT EXISTS idx_catatan_keputusan_provinsi_komoditas
  ON public.catatan_keputusan (provinsi_id, komoditas);

CREATE INDEX IF NOT EXISTS idx_catatan_keputusan_dibuat_pada
  ON public.catatan_keputusan (dibuat_pada DESC);

CREATE INDEX IF NOT EXISTS idx_riwayat_keputusan_keputusan_id_waktu
  ON public.riwayat_keputusan (keputusan_id, waktu ASC);

-- Trigger ketat: larang UPDATE dan DELETE pada riwayat_keputusan (append-only sejati)
CREATE OR REPLACE FUNCTION public.prevent_riwayat_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Riwayat keputusan bersifat append-only dan tidak dapat diubah atau dihapus.';
END;
$$;

DROP TRIGGER IF EXISTS trg_riwayat_keputusan_no_update ON public.riwayat_keputusan;
CREATE TRIGGER trg_riwayat_keputusan_no_update
  BEFORE UPDATE OR DELETE ON public.riwayat_keputusan
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_riwayat_mutation();

-- Trigger ketat: larang DELETE pada catatan_keputusan agar jejak keputusan tidak bisa dihapus
CREATE OR REPLACE FUNCTION public.prevent_keputusan_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Catatan keputusan tidak dapat dihapus demi akuntabilitas publik.';
END;
$$;

DROP TRIGGER IF EXISTS trg_catatan_keputusan_no_delete ON public.catatan_keputusan;
CREATE TRIGGER trg_catatan_keputusan_no_delete
  BEFORE DELETE ON public.catatan_keputusan
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_keputusan_delete();

-- Aktifkan Row Level Security (RLS)
ALTER TABLE public.catatan_keputusan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.riwayat_keputusan ENABLE ROW LEVEL SECURITY;

-- Kebijakan RLS: Publik hanya boleh membaca (SELECT)
DROP POLICY IF EXISTS "Publik boleh membaca catatan keputusan" ON public.catatan_keputusan;
CREATE POLICY "Publik boleh membaca catatan keputusan"
  ON public.catatan_keputusan
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Publik boleh membaca riwayat keputusan" ON public.riwayat_keputusan;
CREATE POLICY "Publik boleh membaca riwayat keputusan"
  ON public.riwayat_keputusan
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Tidak ada policy INSERT/UPDATE/DELETE untuk anon/authenticated.
-- Seluruh penulisan hanya lewat server Next.js memakai service_role key yang melewati RLS.
