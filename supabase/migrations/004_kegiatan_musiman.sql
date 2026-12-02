-- ==============================================================================
-- MIGRASI 004: HAK AKSES KEGIATAN MUSIMAN (NATAL, PASKAH, PESTA HURIA, DLL.)
-- Mengizinkan peran Administrator, Pendeta, Sekretaris, dan Editor mengelola
-- jadwal kegiatan musiman pada tabel options (option_name = 'seasonal_schedules').
-- Aman dijalankan berulang kali (Idempotent) di Supabase SQL Editor.
-- ==============================================================================

DROP POLICY IF EXISTS "options_jadwal_staff_write" ON public.options;
CREATE POLICY "options_jadwal_staff_write" ON public.options
  FOR ALL
  USING (
    option_name = 'seasonal_schedules'
    AND public.has_any_role(ARRAY['administrator', 'pendeta', 'sekretaris', 'editor'])
  )
  WITH CHECK (
    option_name = 'seasonal_schedules'
    AND public.has_any_role(ARRAY['administrator', 'pendeta', 'sekretaris', 'editor'])
  );

INSERT INTO public.options (option_name, option_value, autoload)
VALUES ('seasonal_schedules', '[]'::jsonb, true)
ON CONFLICT (option_name) DO NOTHING;
