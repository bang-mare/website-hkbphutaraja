import type { PortalTextEntry, PortalTextsMap, SiteOptionsMap } from '../types/cms';
import { DEFAULT_CHURCH_PROFILE } from './publicData';

export type PortalTextGroup =
  | 'profil'
  | 'ibadah'
  | 'dewan'
  | 'wijk'
  | 'publikasi'
  | 'layanan'
  | 'data_jemaat'
  | 'kontak';

export interface PortalTextDefinition {
  key: string;
  group: PortalTextGroup;
  groupLabel: string;
  adminTitle: string;
  route: string;
  hasEyebrow?: boolean;
  hasTitle?: boolean;
  hasDescription?: boolean;
  defaultEyebrow?: string;
  defaultTitle?: string;
  defaultDescription?: string;
}

export const PORTAL_TEXT_GROUPS: Array<{ key: PortalTextGroup; label: string }> = [
  { key: 'profil', label: 'Profil Gereja' },
  { key: 'ibadah', label: 'Ibadah & Jadwal' },
  { key: 'dewan', label: 'Dewan Pelayanan' },
  { key: 'wijk', label: 'Wijk & Partangiangan' },
  { key: 'publikasi', label: 'Publikasi, Warta & Galeri' },
  { key: 'layanan', label: 'Layanan Jemaat' },
  { key: 'data_jemaat', label: 'Statistik & Data Jemaat' },
  { key: 'kontak', label: 'Kontak & Lokasi' },
];

export const PORTAL_TEXT_DEFINITIONS: PortalTextDefinition[] = [
  // PROFIL (/tentang-kami)
  {
    key: 'profil.header',
    group: 'profil',
    groupLabel: 'Profil Gereja',
    adminTitle: 'Header Utama Halaman Profil',
    route: '/tentang-kami',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: DEFAULT_CHURCH_PROFILE.eyebrow || 'INFO HURIA · PROFIL GEREJA',
    defaultTitle: DEFAULT_CHURCH_PROFILE.page_title || 'Profil & Struktur HKBP Ressort Hutaraja',
    defaultDescription: DEFAULT_CHURCH_PROFILE.page_subtitle,
  },
  {
    key: 'profil.visi_misi_eyebrow',
    group: 'profil',
    groupLabel: 'Profil Gereja',
    adminTitle: 'Label Atas Kartu Visi & Misi',
    route: '/tentang-kami?tab=visi-misi',
    hasEyebrow: true,
    defaultEyebrow: 'Arah & Panggilan Pelayanan',
  },
  {
    key: 'profil.konfesi_eyebrow',
    group: 'profil',
    groupLabel: 'Profil Gereja',
    adminTitle: 'Label Atas Kartu Konfesi HKBP',
    route: '/tentang-kami?tab=visi-misi',
    hasEyebrow: true,
    defaultEyebrow: 'Dasar Pengakuan Iman',
  },
  {
    key: 'profil.parhalado_fulltimer',
    group: 'profil',
    groupLabel: 'Profil Gereja',
    adminTitle: 'Judul Bagian Pelayan Penuh Waktu (Fulltimer)',
    route: '/tentang-kami?tab=parhalado',
    hasEyebrow: true,
    hasTitle: true,
    defaultEyebrow: 'Fulltimer Huria & Ressort',
    defaultTitle: 'Pelayan Penuh Waktu (Fulltimer)',
  },
  {
    key: 'profil.parhalado_sintua',
    group: 'profil',
    groupLabel: 'Profil Gereja',
    adminTitle: 'Judul Bagian Koordinator Sintua & 6 Wijk',
    route: '/tentang-kami?tab=parhalado',
    hasEyebrow: true,
    hasTitle: true,
    defaultEyebrow: 'Majelis Sintua Lingkungan',
    defaultTitle: 'Koordinator Sintua & Enam Wijk Pelayanan',
  },
  {
    key: 'profil.fungsionaris',
    group: 'profil',
    groupLabel: 'Profil Gereja',
    adminTitle: 'Judul Bagian Fungsionaris Gereja & Dewan',
    route: '/tentang-kami?tab=fungsionaris',
    hasEyebrow: true,
    hasTitle: true,
    defaultEyebrow: 'Struktur Fungsionaris',
    defaultTitle: 'Fungsionaris Gereja & Dewan Pelayanan',
  },
  {
    key: 'profil.pagaran',
    group: 'profil',
    groupLabel: 'Profil Gereja',
    adminTitle: 'Judul Bagian Huria Induk & Huria Pagaran',
    route: '/tentang-kami?tab=fungsionaris',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Jaringan Gereja Seressort',
    defaultTitle: 'Huria Induk & Huria Pagaran',
    defaultDescription:
      'Gereja-gereja yang terhimpun dan dilayani bersama dalam kesatuan HKBP Ressort Hutaraja, Distrik VI Dairi.',
  },

  // IBADAH (/jadwal-ibadah)
  {
    key: 'ibadah.overview_header',
    group: 'ibadah',
    groupLabel: 'Ibadah & Jadwal',
    adminTitle: 'Header Utama Laman Jadwal Ibadah',
    route: '/jadwal-ibadah',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Pelayanan Kebaktian',
    defaultTitle: 'Jadwal Ibadah, Pelayan & Kegiatan Rutin',
    defaultDescription:
      'Informasi jam kebaktian Minggu beserta daftar petugas/pelayan ibadah, agenda kegiatan musiman, serta kegiatan rutin Sermon, Katekisasi Sidi, dan PHD enam lingkungan.',
  },
  {
    key: 'ibadah.minggu_header',
    group: 'ibadah',
    groupLabel: 'Ibadah & Jadwal',
    adminTitle: 'Header Laman Jadwal Ibadah Minggu',
    route: '/jadwal-ibadah/minggu',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Pelayanan Kebaktian Minggu',
    defaultTitle: 'Jadwal Ibadah Minggu',
    defaultDescription:
      'Jadwal kebaktian Minggu, minggu liturgi, pengkhotbah, serta agenda kegiatan musiman gereja.',
  },
  {
    key: 'ibadah.petugas_header',
    group: 'ibadah',
    groupLabel: 'Ibadah & Jadwal',
    adminTitle: 'Header Laman Jadwal Petugas / Pelayan Ibadah',
    route: '/jadwal-ibadah/petugas',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Pelayan Kebaktian Huria',
    defaultTitle: 'Jadwal Petugas / Pelayan Ibadah',
    defaultDescription:
      'Daftar Parjamita (Pengkhotbah), Paragenda (Liturgis), Organis, dan Song Leader pada Ibadah Minggu.',
  },
  {
    key: 'ibadah.rutin_header',
    group: 'ibadah',
    groupLabel: 'Ibadah & Jadwal',
    adminTitle: 'Header Laman Kegiatan Rutin Gereja',
    route: '/jadwal-ibadah/kegiatan-rutin',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Pembinaan & Persekutuan Mingguan',
    defaultTitle: 'Kegiatan Rutin (Sermon, Katekisasi, PHD)',
    defaultDescription:
      'Jadwal rutin Sermon Parhalado & Guru Sekolah Minggu, Katekisasi Sidi, Punguan Kategorial, serta PHD 6 Wijk.',
  },
  {
    key: 'ibadah.seasonal_section',
    group: 'ibadah',
    groupLabel: 'Ibadah & Jadwal',
    adminTitle: 'Seksi Agenda Khusus & Kegiatan Musiman',
    route: '/jadwal-ibadah/minggu',
    hasEyebrow: true,
    hasTitle: true,
    defaultEyebrow: 'Agenda Khusus & Perayaan Huria',
    defaultTitle: 'Jadwal Kegiatan Musiman',
  },
  {
    key: 'ibadah.minggu_section',
    group: 'ibadah',
    groupLabel: 'Ibadah & Jadwal',
    adminTitle: 'Seksi Tabel Jadwal Ibadah Minggu',
    route: '/jadwal-ibadah/minggu',
    hasEyebrow: true,
    hasTitle: true,
    defaultEyebrow: 'Kebaktian Rutin Mingguan',
    defaultTitle: 'Jadwal Ibadah Minggu',
  },
  {
    key: 'ibadah.petugas_section',
    group: 'ibadah',
    groupLabel: 'Ibadah & Jadwal',
    adminTitle: 'Seksi Kartu Jadwal Petugas / Pelayan Ibadah',
    route: '/jadwal-ibadah/petugas',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Parhalado & Musik Gerejawi',
    defaultTitle: 'Jadwal Petugas / Pelayan Ibadah Minggu',
    defaultDescription:
      'Daftar Parjamita (Pengkhotbah), Paragenda (Liturgis), Pemusik (Organis), dan Pemandu Pujian (Song Leader).',
  },
  {
    key: 'ibadah.rutin_section',
    group: 'ibadah',
    groupLabel: 'Ibadah & Jadwal',
    adminTitle: 'Seksi Daftar Kegiatan Rutin & Kategorial',
    route: '/jadwal-ibadah/kegiatan-rutin',
    hasEyebrow: true,
    hasTitle: true,
    defaultEyebrow: 'Pembinaan & Persekutuan Mingguan',
    defaultTitle: 'Kegiatan Rutin (Sermon, Katekisasi & Kategorial)',
  },
  {
    key: 'ibadah.phd_section',
    group: 'ibadah',
    groupLabel: 'Ibadah & Jadwal',
    adminTitle: 'Seksi Kartu Jadwal PHD 6 Lingkungan',
    route: '/jadwal-ibadah/kegiatan-rutin',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Partangiangan Lingkungan',
    defaultTitle: 'Jadwal PHD Enam Lingkungan (Wijk)',
    defaultDescription:
      'Ibadah rutin mingguan · Tuan rumah diperbarui berkala oleh majelis gereja.',
  },

  // DEWAN (/dewan)
  {
    key: 'dewan.overview_header',
    group: 'dewan',
    groupLabel: 'Dewan Pelayanan',
    adminTitle: 'Header Direktori Dewan Pelayanan Huria',
    route: '/dewan',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Tri Tugas Panggilan Gereja',
    defaultTitle: 'Dewan Pelayanan Huria',
    defaultDescription:
      'Pelayanan huria dilaksanakan melalui tiga dewan pelayanan sesuai Aturan & Peraturan HKBP. Pilih masing-masing dewan untuk melihat mandat, seksi pelayanan, serta jadwal kegiatannya.',
  },
  {
    key: 'dewan.koinonia_header',
    group: 'dewan',
    groupLabel: 'Dewan Pelayanan',
    adminTitle: 'Header Laman Dewan Koinonia',
    route: '/dewan/koinonia',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Tri Tugas Panggilan Gereja · Dewan Koinonia',
    defaultTitle: 'Dewan Koinonia (Persekutuan)',
    defaultDescription: 'Membangun persekutuan tubuh Kristus lintas generasi di lingkungan huria.',
  },
  {
    key: 'dewan.marturia_header',
    group: 'dewan',
    groupLabel: 'Dewan Pelayanan',
    adminTitle: 'Header Laman Dewan Marturia',
    route: '/dewan/marturia',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Tri Tugas Panggilan Gereja · Dewan Marturia',
    defaultTitle: 'Dewan Marturia (Kesaksian & PI)',
    defaultDescription: 'Memberitakan Injil Kristus melalui firman, kesaksian hidup, dan musik gerejawi.',
  },
  {
    key: 'dewan.diakonia_header',
    group: 'dewan',
    groupLabel: 'Dewan Pelayanan',
    adminTitle: 'Header Laman Dewan Diakonia',
    route: '/dewan/diakonia',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Tri Tugas Panggilan Gereja · Dewan Diakonia',
    defaultTitle: 'Dewan Diakonia (Pelayanan Kasih)',
    defaultDescription: 'Menghadirkan kasih Kristus yang nyata bagi sesama dalam suka maupun duka.',
  },
  {
    key: 'dewan.mandat_eyebrow',
    group: 'dewan',
    groupLabel: 'Dewan Pelayanan',
    adminTitle: 'Label Atas Kartu Mandat Dewan',
    route: '/dewan/koinonia',
    hasEyebrow: true,
    defaultEyebrow: 'Struktur Dewan HKBP',
  },

  // WIJK (/wijk)
  {
    key: 'wijk.wilayah_header',
    group: 'wijk',
    groupLabel: 'Wijk & Partangiangan',
    adminTitle: 'Header Laman Daftar & Wilayah Wijk',
    route: '/wijk/wilayah',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Persekutuan Jemaat Lingkungan',
    defaultTitle: 'Daftar & Wilayah Wijk (6 Lingkungan)',
    defaultDescription:
      'Mengenal pembagian enam lingkungan pelayanan, Koordinator Sintua masing-masing Wijk, serta sebaran keluarga jemaat.',
  },
  {
    key: 'wijk.partangiangan_header',
    group: 'wijk',
    groupLabel: 'Wijk & Partangiangan',
    adminTitle: 'Header Laman Jadwal Partangiangan Wijk',
    route: '/wijk/partangiangan',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Persekutuan Ibadah Rumah Tangga',
    defaultTitle: 'Jadwal & Informasi Partangiangan Wijk',
    defaultDescription:
      'Informasi tuan rumah, waktu pelaksanaan, alamat, serta pemimpin ibadah Partangiangan / PHD rutin mingguan di lingkungan pelayanan.',
  },

  // PUBLIKASI (/publikasi, /warta, /tata-ibadah, /renungan, /berita, /galeri)
  {
    key: 'publikasi.hub_header',
    group: 'publikasi',
    groupLabel: 'Publikasi, Warta & Galeri',
    adminTitle: 'Header Pusat Publikasi',
    route: '/publikasi',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Media & Dokumentasi Huria',
    defaultTitle: 'Publikasi, Berita Kegiatan & Galeri',
    defaultDescription:
      'Akses cepat Warta Jemaat digital, Tata Ibadah Minggu, Renungan Harian, artikel pelayanan, serta galeri dokumentasi kegiatan.',
  },
  {
    key: 'publikasi.artikel_galeri_header',
    group: 'publikasi',
    groupLabel: 'Publikasi, Warta & Galeri',
    adminTitle: 'Header Laman Artikel, Berita Kegiatan & Galeri',
    route: '/publikasi/artikel-galeri',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Liputan & Dokumentasi Huria',
    defaultTitle: 'Artikel, Berita Kegiatan & Galeri',
    defaultDescription:
      'Arsip artikel rohani, liputan berita pelayanan, dan album foto serta video kegiatan gereja.',
  },
  {
    key: 'publikasi.artikel_section',
    group: 'publikasi',
    groupLabel: 'Publikasi, Warta & Galeri',
    adminTitle: 'Seksi Daftar Artikel & Berita Kegiatan',
    route: '/publikasi/artikel-galeri',
    hasTitle: true,
    hasDescription: true,
    defaultTitle: 'Artikel & Berita Kegiatan',
    defaultDescription: 'Liputan kegiatan pelayanan, pembinaan jemaat, dan kabar ressort terbaru.',
  },
  {
    key: 'publikasi.galeri_section',
    group: 'publikasi',
    groupLabel: 'Publikasi, Warta & Galeri',
    adminTitle: 'Seksi Daftar Galeri Foto & Video',
    route: '/publikasi/artikel-galeri',
    hasTitle: true,
    hasDescription: true,
    defaultTitle: 'Galeri Foto & Video Kegiatan',
    defaultDescription: 'Album dokumentasi ibadah raya, pesta huria, dan pelayanan lingkungan.',
  },
  {
    key: 'warta.header',
    group: 'publikasi',
    groupLabel: 'Publikasi, Warta & Galeri',
    adminTitle: 'Header Laman Warta Jemaat (Tingting)',
    route: '/warta',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Tingting & Informasi Mingguan',
    defaultTitle: 'Warta Jemaat Mingguan',
    defaultDescription:
      'Baca warta pelayanan mingguan secara daring atau unduh berkas PDF resmi yang dikeluarkan sekretariat gereja.',
  },
  {
    key: 'tata_ibadah.header',
    group: 'publikasi',
    groupLabel: 'Publikasi, Warta & Galeri',
    adminTitle: 'Header Laman Tata Ibadah Minggu',
    route: '/tata-ibadah',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Publikasi Liturgi Huria',
    defaultTitle: 'Tata Ibadah Minggu',
    defaultDescription:
      'Panduan tata kebaktian Minggu sesuai Agenda HKBP, lengkap dengan nats firman, tema minggu liturgi, dan berkas unduhan Warta/Tata Ibadah resmi.',
  },
  {
    key: 'tata_ibadah.highlight_eyebrow',
    group: 'publikasi',
    groupLabel: 'Publikasi, Warta & Galeri',
    adminTitle: 'Label Kartu Kebaktian Minggu Terdekat',
    route: '/tata-ibadah',
    hasEyebrow: true,
    defaultEyebrow: 'Kebaktian Minggu Terdekat',
  },
  {
    key: 'tata_ibadah.berkas_section',
    group: 'publikasi',
    groupLabel: 'Publikasi, Warta & Galeri',
    adminTitle: 'Seksi Berkas Warta & Tata Ibadah Terbaru',
    route: '/tata-ibadah',
    hasTitle: true,
    hasDescription: true,
    defaultTitle: 'Berkas Warta & Tata Ibadah Terbaru',
    defaultDescription: 'Dokumen PDF mingguan yang dapat dibaca atau diunduh oleh jemaat.',
  },
  {
    key: 'renungan.header',
    group: 'publikasi',
    groupLabel: 'Publikasi, Warta & Galeri',
    adminTitle: 'Header Laman Renungan Harian',
    route: '/renungan',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Publikasi Rohani Huria',
    defaultTitle: 'Renungan Harian & Firman',
    defaultDescription:
      'Ayat harian pegangan iman keluarga serta arsip renungan rohani yang ditulis oleh pelayan firman.',
  },
  {
    key: 'renungan.ayat_eyebrow',
    group: 'publikasi',
    groupLabel: 'Publikasi, Warta & Galeri',
    adminTitle: 'Label Kartu Ayat Harian Huria',
    route: '/renungan',
    hasEyebrow: true,
    defaultEyebrow: 'Ayat Harian Huria',
  },
  {
    key: 'berita.header',
    group: 'publikasi',
    groupLabel: 'Publikasi, Warta & Galeri',
    adminTitle: 'Header Laman Arsip Berita & Artikel',
    route: '/berita',
    hasEyebrow: true,
    hasTitle: true,
    defaultEyebrow: 'Kabar Pelayanan & Renungan',
    defaultTitle: 'Berita & Artikel Huria',
  },
  {
    key: 'galeri.header',
    group: 'publikasi',
    groupLabel: 'Publikasi, Warta & Galeri',
    adminTitle: 'Header Laman Galeri Foto & Video',
    route: '/galeri',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Dokumentasi Kegiatan',
    defaultTitle: 'Galeri Foto & Video Huria',
    defaultDescription:
      'Kumpulan album dokumentasi ibadah, perayaan hari besar gerejawi, dan kegiatan enam lingkungan.',
  },

  // LAYANAN (/layanan)
  {
    key: 'layanan.overview_header',
    group: 'layanan',
    groupLabel: 'Layanan Jemaat',
    adminTitle: 'Header Direktori Layanan Jemaat',
    route: '/layanan',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Pelayanan Administrasi & Pastoral',
    defaultTitle: 'Layanan Jemaat Huria',
    defaultDescription:
      'Pusat layanan administrasi dan pastoral jemaat: Pendaftaran Katekisasi Sidi, Pelayanan Khusus, serta Usulan Perubahan Data Jemaat.',
  },
  {
    key: 'layanan.katekisasi_header',
    group: 'layanan',
    groupLabel: 'Layanan Jemaat',
    adminTitle: 'Header Laman Pendaftaran Katekisasi Sidi',
    route: '/layanan/katekisasi',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Pembinaan Iman Remaja / Pemuda',
    defaultTitle: 'Pendaftaran Katekisasi Sidi',
    defaultDescription:
      'Syarat berkas, jadwal kelas, serta formulir pendaftaran calon pelajar Sidi (Parguru Malua).',
  },
  {
    key: 'layanan.katekisasi_card',
    group: 'layanan',
    groupLabel: 'Layanan Jemaat',
    adminTitle: 'Kartu Informasi Katekisasi Sidi',
    route: '/layanan/katekisasi',
    hasEyebrow: true,
    hasTitle: true,
    defaultEyebrow: 'Pembinaan Iman Remaja / Pemuda',
    defaultTitle: 'Katekisasi Sidi (Manghatindanghon Haporseaon)',
  },
  {
    key: 'layanan.katekisasi_form',
    group: 'layanan',
    groupLabel: 'Layanan Jemaat',
    adminTitle: 'Judul Formulir Pendaftaran Katekisasi Sidi',
    route: '/layanan/katekisasi',
    hasTitle: true,
    hasDescription: true,
    defaultTitle: 'Formulir Pendaftaran Calon Pelajar Sidi',
    defaultDescription:
      'Isi data di bawah ini untuk membuat ringkasan pendaftaran resmi dan langsung mengirimkannya ke Sekretariat Huria.',
  },
  {
    key: 'layanan.khusus_header',
    group: 'layanan',
    groupLabel: 'Layanan Jemaat',
    adminTitle: 'Header Laman Pelayanan Khusus',
    route: '/layanan/pelayanan-khusus',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Sakramen & Pendampingan Keluarga',
    defaultTitle: 'Pelayanan Khusus (Baptis, Nikah, Pembinaan)',
    defaultDescription:
      'Panduan syarat dan permohonan Sakramen Baptisan Kudus, Martumpol/Pemberkatan Nikah, serta Pembinaan Pastoral.',
  },

  // DATA JEMAAT (/data-jemaat & /layanan/perubahan-data)
  {
    key: 'data_jemaat.statistik_header',
    group: 'data_jemaat',
    groupLabel: 'Statistik & Data Jemaat',
    adminTitle: 'Header Laman Statistik & Data Jemaat',
    route: '/data-jemaat',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Administrasi & Ruas Ni Huria',
    defaultTitle: 'Statistik & Data Jemaat Huria',
    defaultDescription:
      'Statistik resmi ruas ni huria aktif di enam lingkungan (Wijk) beserta demografi kategorial dan keluarga jemaat.',
  },
  {
    key: 'data_jemaat.stats_banner',
    group: 'data_jemaat',
    groupLabel: 'Statistik & Data Jemaat',
    adminTitle: 'Banner Seksi Skala Pelayanan & Demografi',
    route: '/data-jemaat',
    hasEyebrow: true,
    hasTitle: true,
    defaultEyebrow: 'Statistik Ruas Ni Huria (Aktif)',
    defaultTitle: 'Skala Pelayanan & Demografi Jemaat',
  },
  {
    key: 'data_jemaat.permohonan_header',
    group: 'data_jemaat',
    groupLabel: 'Statistik & Data Jemaat',
    adminTitle: 'Header Laman Usulan Perubahan Data Jemaat',
    route: '/layanan/perubahan-data',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Layanan Administrasi Jemaat',
    defaultTitle: 'Usulan Perubahan Data Jemaat',
    defaultDescription:
      'Ajukan pembaruan biodata keluarga, tambah anggota/anak lahir, pindah Wijk, dan pantau status verifikasi Sintua serta Sekretariat Huria.',
  },
  {
    key: 'data_jemaat.permohonan_form',
    group: 'data_jemaat',
    groupLabel: 'Statistik & Data Jemaat',
    adminTitle: 'Judul Kartu Formulir Pembaruan Data',
    route: '/layanan/perubahan-data',
    hasTitle: true,
    hasDescription: true,
    defaultTitle: 'Formulir Pengajuan Pembaruan Data Jemaat',
    defaultDescription:
      'Alur verifikasi berjenjang: pengajuan diteruskan ke Sintua Wijk untuk divalidasi lalu diterapkan oleh Sekretaris / Admin ke Database Induk Jemaat.',
  },

  // KONTAK (/kontak)
  {
    key: 'kontak.header',
    group: 'kontak',
    groupLabel: 'Kontak & Lokasi',
    adminTitle: 'Header Laman Kontak & Peta Lokasi',
    route: '/kontak',
    hasEyebrow: true,
    hasTitle: true,
    hasDescription: true,
    defaultEyebrow: 'Sekretariat Gereja',
    defaultTitle: 'Kontak & Peta Lokasi',
    defaultDescription:
      'Hubungi sekretariat untuk pelayanan administrasi gerejawi, pendaftaran baptisan, sidi, pemberkatan nikah, atau surat keterangan pindah jemaat.',
  },
];

export const PORTAL_TEXT_MAP = new Map<string, PortalTextDefinition>(
  PORTAL_TEXT_DEFINITIONS.map((def) => [def.key, def])
);

export function normalizePortalTexts(raw?: unknown): PortalTextsMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: PortalTextsMap = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!val || typeof val !== 'object' || Array.isArray(val)) continue;
    const entry = val as Record<string, unknown>;
    const clean: PortalTextEntry = {};
    if (typeof entry.eyebrow === 'string' && entry.eyebrow.trim()) {
      clean.eyebrow = entry.eyebrow.trim();
    }
    if (typeof entry.title === 'string' && entry.title.trim()) {
      clean.title = entry.title.trim();
    }
    if (typeof entry.description === 'string' && entry.description.trim()) {
      clean.description = entry.description.trim();
    }
    if (clean.eyebrow || clean.title || clean.description) {
      result[key] = clean;
    }
  }
  return result;
}

export function resolvePortalText(
  options: SiteOptionsMap,
  key: string,
  fallbackOverrides?: Partial<PortalTextEntry>
): { eyebrow: string; title: string; description: string } {
  const def = PORTAL_TEXT_MAP.get(key);
  const stored = normalizePortalTexts(options.portal_texts)[key];

  let profileFallbackEyebrow = '';
  let profileFallbackTitle = '';
  let profileFallbackDescription = '';
  if (key === 'profil.header' && options.church_profile) {
    profileFallbackEyebrow = options.church_profile.eyebrow?.trim() || '';
    profileFallbackTitle = options.church_profile.page_title?.trim() || '';
    profileFallbackDescription = options.church_profile.page_subtitle?.trim() || '';
  }

  return {
    eyebrow:
      stored?.eyebrow ||
      profileFallbackEyebrow ||
      fallbackOverrides?.eyebrow ||
      def?.defaultEyebrow ||
      '',
    title:
      stored?.title ||
      profileFallbackTitle ||
      fallbackOverrides?.title ||
      def?.defaultTitle ||
      '',
    description:
      stored?.description ||
      profileFallbackDescription ||
      fallbackOverrides?.description ||
      def?.defaultDescription ||
      '',
  };
}
