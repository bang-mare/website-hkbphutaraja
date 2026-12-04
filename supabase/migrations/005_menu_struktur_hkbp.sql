-- ==============================================================================
-- MIGRASI 005: STRUKTUR MENU & SUBMENU LENGKAP PORTAL HKBP
-- Idempotent: aman dijalankan pada database yang sudah memiliki menu-utama
-- ==============================================================================

INSERT INTO public.menus (name, slug, location)
VALUES ('Menu Utama', 'menu-utama', 'header')
ON CONFLICT (slug) DO NOTHING;

DO $$
DECLARE
  v_menu_id UUID;
  v_profil_id UUID;
  v_ibadah_id UUID;
  v_dewan_id UUID;
  v_wijk_id UUID;
  v_publikasi_id UUID;
  v_layanan_id UUID;
BEGIN
  SELECT id INTO v_menu_id FROM public.menus WHERE location = 'header' LIMIT 1;
  IF v_menu_id IS NULL THEN
    SELECT id INTO v_menu_id FROM public.menus WHERE slug = 'menu-utama' LIMIT 1;
  END IF;
  IF v_menu_id IS NULL THEN
    RETURN;
  END IF;

  DELETE FROM public.menu_items WHERE menu_id = v_menu_id;

  INSERT INTO public.menu_items (menu_id, parent_id, title, item_type, url, sort_order)
  VALUES (v_menu_id, NULL, 'Beranda', 'custom', '/', 1);

  INSERT INTO public.menu_items (menu_id, parent_id, title, item_type, url, sort_order)
  VALUES (v_menu_id, NULL, 'Profil', 'custom', '/tentang-kami', 2)
  RETURNING id INTO v_profil_id;

  INSERT INTO public.menu_items (menu_id, parent_id, title, item_type, url, sort_order) VALUES
    (v_menu_id, v_profil_id, 'Sejarah', 'custom', '/tentang-kami?tab=sejarah', 1),
    (v_menu_id, v_profil_id, 'Visi, Misi & Pengajaran', 'custom', '/tentang-kami?tab=visi-misi', 2),
    (v_menu_id, v_profil_id, 'Parhalado (Fulltimer dan Sintua)', 'custom', '/tentang-kami?tab=parhalado', 3),
    (v_menu_id, v_profil_id, 'Fungsionaris Gereja', 'custom', '/tentang-kami?tab=fungsionaris', 4);

  INSERT INTO public.menu_items (menu_id, parent_id, title, item_type, url, sort_order)
  VALUES (v_menu_id, NULL, 'Ibadah', 'custom', '/jadwal-ibadah', 3)
  RETURNING id INTO v_ibadah_id;

  INSERT INTO public.menu_items (menu_id, parent_id, title, item_type, url, sort_order) VALUES
    (v_menu_id, v_ibadah_id, 'Jadwal Ibadah Minggu', 'custom', '/jadwal-ibadah?bagian=minggu', 1),
    (v_menu_id, v_ibadah_id, 'Jadwal Petugas/Pelayan Ibadah', 'custom', '/jadwal-ibadah?bagian=petugas', 2),
    (v_menu_id, v_ibadah_id, 'Kegiatan Rutin (Sermon, Katekisasi, PHD)', 'custom', '/jadwal-ibadah?bagian=kegiatan-rutin', 3);

  INSERT INTO public.menu_items (menu_id, parent_id, title, item_type, url, sort_order)
  VALUES (v_menu_id, NULL, 'Dewan', 'custom', '/dewan', 4)
  RETURNING id INTO v_dewan_id;

  INSERT INTO public.menu_items (menu_id, parent_id, title, item_type, url, sort_order) VALUES
    (v_menu_id, v_dewan_id, 'Dewan Koinonia (Persekutuan)', 'custom', '/dewan?tab=koinonia', 1),
    (v_menu_id, v_dewan_id, 'Dewan Marturia (Kesaksian & PI)', 'custom', '/dewan?tab=marturia', 2),
    (v_menu_id, v_dewan_id, 'Dewan Diakonia (Pelayanan Kasih)', 'custom', '/dewan?tab=diakonia', 3);

  INSERT INTO public.menu_items (menu_id, parent_id, title, item_type, url, sort_order)
  VALUES (v_menu_id, NULL, 'Wijk', 'custom', '/wijk', 5)
  RETURNING id INTO v_wijk_id;

  INSERT INTO public.menu_items (menu_id, parent_id, title, item_type, url, sort_order) VALUES
    (v_menu_id, v_wijk_id, 'Daftar & Wilayah Wijk (6 Lingkungan)', 'custom', '/wijk?tab=wilayah', 1),
    (v_menu_id, v_wijk_id, 'Jadwal & Informasi Partangiangan Wijk', 'custom', '/wijk?tab=partangiangan', 2);

  INSERT INTO public.menu_items (menu_id, parent_id, title, item_type, url, sort_order)
  VALUES (v_menu_id, NULL, 'Publikasi', 'custom', '/publikasi', 6)
  RETURNING id INTO v_publikasi_id;

  INSERT INTO public.menu_items (menu_id, parent_id, title, item_type, url, sort_order) VALUES
    (v_menu_id, v_publikasi_id, 'Warta Jemaat (Tingting) Digital', 'custom', '/warta', 1),
    (v_menu_id, v_publikasi_id, 'Tata Ibadah Minggu', 'custom', '/tata-ibadah', 2),
    (v_menu_id, v_publikasi_id, 'Renungan Harian', 'custom', '/renungan', 3),
    (v_menu_id, v_publikasi_id, 'Artikel, Berita Kegiatan & Galeri', 'custom', '/publikasi', 4);

  INSERT INTO public.menu_items (menu_id, parent_id, title, item_type, url, sort_order)
  VALUES (v_menu_id, NULL, 'Layanan', 'custom', '/layanan', 7)
  RETURNING id INTO v_layanan_id;

  INSERT INTO public.menu_items (menu_id, parent_id, title, item_type, url, sort_order) VALUES
    (v_menu_id, v_layanan_id, 'Pendaftaran Katekisasi Sidi', 'custom', '/layanan?tab=katekisasi', 1),
    (v_menu_id, v_layanan_id, 'Pelayanan Khusus (Baptis, Nikah, Pembinaan)', 'custom', '/layanan?tab=pelayanan-khusus', 2),
    (v_menu_id, v_layanan_id, 'Usulan Perubahan Data Jemaat', 'custom', '/data-jemaat?tab=permohonan', 3);

  INSERT INTO public.menu_items (menu_id, parent_id, title, item_type, url, sort_order)
  VALUES (v_menu_id, NULL, 'Kontak', 'custom', '/kontak', 8);
END $$;
