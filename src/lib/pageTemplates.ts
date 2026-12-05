import type { GutenbergBlock } from '../types/cms';

export interface PageTemplateDefinition {
  id: string;
  name: string;
  category: 'Standar' | 'Pelayanan' | 'Kegiatan' | 'Keuangan' | 'Informasi' | 'Renungan' | 'Berita';
  description: string;
  defaultTitle: string;
  defaultSubtitle?: string;
  defaultExcerpt: string;
  highlights: string[];
  createBlocks: () => GutenbergBlock[];
}

function makeBlockId(prefix: string, index: number): string {
  return `tpl_${prefix}_${index}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

export const POST_TEMPLATES: PageTemplateDefinition[] = [
  {
    id: 'post-blank',
    name: 'Artikel Kosong (Standar)',
    category: 'Standar',
    description: 'Mulai menulis berita atau artikel dari satu blok paragraf kosong.',
    defaultTitle: '',
    defaultSubtitle: '',
    defaultExcerpt: '',
    highlights: ['1 Paragraf kosong'],
    createBlocks: () => [
      {
        id: makeBlockId('pblank', 1),
        type: 'paragraph',
        content: '',
        align: 'left',
      },
    ],
  },
  {
    id: 'renungan-editorial',
    name: 'Artikel Renungan & Refleksi Iman',
    category: 'Renungan',
    description:
      'Tata letak editorial bersih dengan subjudul miring, paragraf pembuka tebal, kutipan ayat Alkitab, dan subjudul bagian.',
    defaultTitle: 'Dikasihi dengan Kasih yang Kekal',
    defaultSubtitle: 'Ayat Pembuka Bulan Ini',
    defaultExcerpt:
      'Teguhkan dan kuatkanlah hatimu di dalam Tuhan, sebab Ia mengasihi kita dengan kasih yang kekal dan menuntun kita dengan kasih setia-Nya.',
    highlights: ['Subjudul Miring', 'Pembuka Tebal', 'Kutipan Ayat', '2 Bagian Subjudul'],
    createBlocks: () => [
      {
        id: makeBlockId('renungan', 1),
        type: 'paragraph',
        content:
          'Teguhkan dan kuatkanlah hatimu di dalam Tuhan, sebab Ia mengasihi kita dengan kasih yang kekal, dan Ia menuntun kita dengan kasih setia-Nya.',
        contentHtml:
          '<strong>Teguhkan dan kuatkanlah hatimu di dalam Tuhan, sebab Ia mengasihi kita dengan kasih yang kekal, dan Ia menuntun kita dengan kasih setia-Nya.</strong>',
        align: 'left',
      },
      {
        id: makeBlockId('renungan', 2),
        type: 'quote',
        content:
          '“Dari jauh TUHAN menampakkan diri kepadanya: Aku mengasihi engkau dengan kasih yang kekal, sebab itu Aku melanjutkan kasih setia-Ku kepadamu.” (Yeremia 31:3)',
        citation: '',
      },
      {
        id: makeBlockId('renungan', 3),
        type: 'paragraph',
        content:
          'Tuliskan paragraf pengantar renungan di sini. Sampaikan konteks kehidupan jemaat saat ini dan bagaimana firman Tuhan mengingatkan kita bahwa kasih-Nya tidak pernah berubah.',
        align: 'left',
      },
      {
        id: makeBlockId('renungan', 4),
        type: 'heading',
        level: 2,
        content: 'Kasih yang Menjangkau dari Jauh',
        align: 'left',
      },
      {
        id: makeBlockId('renungan', 5),
        type: 'paragraph',
        content:
          'Uraikan latar belakang nas Alkitab atau pesan khotbah dengan bahasa yang hangat, ringkas, dan mudah dipahami seluruh anggota keluarga.',
        align: 'left',
      },
      {
        id: makeBlockId('renungan', 6),
        type: 'paragraph',
        content:
          'Tambahkan refleksi lanjutan mengenai bagaimana kehadiran Tuhan menguatkan kita dalam kesibukan, pergumulan, maupun sukacita pelayanan sehari-hari.',
        align: 'left',
      },
      {
        id: makeBlockId('renungan', 7),
        type: 'heading',
        level: 2,
        content: 'Kasih yang Kekal dalam Pelayanan',
        align: 'left',
      },
      {
        id: makeBlockId('renungan', 8),
        type: 'paragraph',
        content:
          'Tutup renungan dengan ajakan iman yang nyata untuk bertumbuh bersama di keluarga dan lingkungan Wijk. Tuhan Yesus memberkati.',
        align: 'left',
      },
    ],
  },
  {
    id: 'berita-kegiatan',
    name: 'Berita Kegiatan & Liputan Huria',
    category: 'Berita',
    description:
      'Format liputan acara jemaat dengan ringkasan pembuka, poin rangkaian kegiatan, dan kutipan pesan pelayanan.',
    defaultTitle: 'Sukacita Perayaan & Pelayanan Jemaat Huria',
    defaultSubtitle: 'Liputan Pelayanan HKBP Ressort Hutaraja',
    defaultExcerpt:
      'Laporan ringkas pelaksanaan kegiatan pelayanan bersama seluruh ruas ni huria, parhalado, dan panitia pelaksana.',
    highlights: ['Pembuka Tebal', 'Rangkaian Acara', 'Kutipan Pelayan', 'Penutup'],
    createBlocks: () => [
      {
        id: makeBlockId('berita', 1),
        type: 'paragraph',
        content:
          'Pelayanan dan persekutuan jemaat berlangsung dengan penuh sukacita serta dihadiri oleh parhalado, seksi kategorial, dan keluarga jemaat dari seluruh Wijk.',
        contentHtml:
          '<strong>Pelayanan dan persekutuan jemaat berlangsung dengan penuh sukacita serta dihadiri oleh parhalado, seksi kategorial, dan keluarga jemaat dari seluruh Wijk.</strong>',
        align: 'left',
      },
      {
        id: makeBlockId('berita', 2),
        type: 'paragraph',
        content:
          'Tuliskan kronologi singkat waktu pelaksanaan, tempat kegiatan, serta tujuan utama acara yang telah dilaksanakan bersama oleh gereja.',
        align: 'left',
      },
      {
        id: makeBlockId('berita', 3),
        type: 'heading',
        level: 2,
        content: 'Rangkaian Kegiatan Utama',
        align: 'left',
      },
      {
        id: makeBlockId('berita', 4),
        type: 'list',
        ordered: false,
        items: [
          'Ibadah pembukaan dan pemberitaan firman Tuhan yang dipimpin oleh pelayan penuh waktu.',
          'Persembahan pujian dari kelompok kategorial dan lingkungan Wijk.',
          'Ramah tamah serta doa syukur penutup bersama seluruh peserta.',
        ],
      },
      {
        id: makeBlockId('berita', 5),
        type: 'quote',
        content:
          '“Kiranya persekutuan ini semakin meneguhkan semangat kita untuk sehati sepikir melayani Tuhan dan sesama.”',
        citation: 'Pesan Pelayanan Parhalado',
      },
      {
        id: makeBlockId('berita', 6),
        type: 'paragraph',
        content:
          'Terima kasih kepada seluruh panitia dan warga jemaat yang telah mengambil bagian dalam doa, tenaga, dan persembahan demi terselenggaranya kegiatan ini.',
        align: 'left',
      },
    ],
  },
];

export const PAGE_TEMPLATES: PageTemplateDefinition[] = [
  {
    id: 'blank',
    name: 'Halaman Kosong (Standar)',
    category: 'Standar',
    description: 'Mulai dari kanvas bersih hanya dengan satu blok paragraf siap tulis.',
    defaultTitle: '',
    defaultExcerpt: '',
    highlights: ['1 Paragraf kosong'],
    createBlocks: () => [
      {
        id: makeBlockId('blank', 1),
        type: 'paragraph',
        content: '',
        align: 'left',
      },
    ],
  },
  {
    id: 'pelayanan-dewan',
    name: 'Profil Dewan / Seksi Pelayanan',
    category: 'Pelayanan',
    description:
      'Struktur lengkap untuk halaman Dewan Koinonia, Marturia, Diakonia, Sekolah Minggu, NHKBP, Ina, Ama, atau Lansia.',
    defaultTitle: 'Profil Dewan / Seksi Pelayanan',
    defaultExcerpt:
      'Informasi susunan pengurus, jadwal kegiatan rutin, dan program kerja pelayanan gerejawi.',
    highlights: ['Subjudul Gambaran', '2 Kolom Pengurus & Jadwal', 'Daftar Program', 'Ayat & Tombol'],
    createBlocks: () => [
      {
        id: makeBlockId('dewan', 1),
        type: 'heading',
        level: 2,
        content: 'Gambaran Pelayanan',
        align: 'left',
      },
      {
        id: makeBlockId('dewan', 2),
        type: 'paragraph',
        content:
          'Tuliskan deskripsi singkat mengenai tugas panggilan, ruang lingkup pelayanan, serta peran seksi atau dewan ini di tengah jemaat HKBP Ressort Hutaraja.',
        align: 'left',
      },
      {
        id: makeBlockId('dewan', 3),
        type: 'columns',
        columnsCount: 2,
        columns: [
          {
            heading: 'Susunan Pengurus',
            body: 'Ketua: (Nama Ketua)\nSekretaris: (Nama Sekretaris)\nBendahara: (Nama Bendahara)\nPendamping Parhalado: (Nama Sintua)',
          },
          {
            heading: 'Jadwal Kegiatan Rutin',
            body: 'Pertemuan / Latihan Rutin: Setiap Hari (Hari), Pukul (Jam) WIB\nTempat: Gedung Sekolah Minggu / Konsistori Gereja',
          },
        ],
      },
      {
        id: makeBlockId('dewan', 4),
        type: 'heading',
        level: 2,
        content: 'Program Kerja Tahun Berjalan',
        align: 'left',
      },
      {
        id: makeBlockId('dewan', 5),
        type: 'list',
        ordered: false,
        items: [
          'Pembinaan iman dan persekutuan rutin anggota setiap minggu.',
          'Pelayanan diakonia dan kunjungan pastoral bagi anggota yang sakit atau berduka.',
          'Partisipasi aktif dalam perayaan hari besar gerejawi dan pesta huria.',
        ],
      },
      {
        id: makeBlockId('dewan', 6),
        type: 'quote',
        content:
          'Layanilah seorang akan yang lain, sesuai dengan karunia yang telah diperoleh tiap-tiap orang sebagai pengurus yang baik dari kasih karunia Allah.',
        citation: '1 Petrus 4:10',
      },
      {
        id: makeBlockId('dewan', 7),
        type: 'button',
        buttonText: 'Hubungi Sekretariat untuk Bergabung',
        buttonUrl: '/kontak',
        buttonVariant: 'solid',
        align: 'left',
      },
    ],
  },
  {
    id: 'pengumuman-kegiatan',
    name: 'Informasi & Pendaftaran Kegiatan',
    category: 'Kegiatan',
    description:
      'Cocok untuk halaman Katekisasi Sidi, Baptisan Kudus, Pemberkatan Nikah, Retret, atau Panitia Pesta Huria.',
    defaultTitle: 'Informasi & Pendaftaran Kegiatan Huria',
    defaultExcerpt:
      'Jadwal pelaksanaan, syarat pendaftaran, dan narahubung kegiatan pelayanan jemaat.',
    highlights: ['Ayat Tema', 'Syarat & Ketentuan', '2 Kolom Jadwal & Kontak', 'Tombol Aksi'],
    createBlocks: () => [
      {
        id: makeBlockId('event', 1),
        type: 'quote',
        content:
          'Segala sesuatu yang kamu lakukan dengan perkataan atau perbuatan, lakukanlah semuanya itu dalam nama Tuhan Yesus.',
        citation: 'Kolose 3:17',
      },
      {
        id: makeBlockId('event', 2),
        type: 'paragraph',
        content:
          'Shalom bagi seluruh ruas ni huria. Berikut adalah informasi lengkap mengenai pelaksanaan kegiatan serta tata cara pendaftaran bagi jemaat yang hendak berpartisipasi.',
        align: 'left',
      },
      {
        id: makeBlockId('event', 3),
        type: 'heading',
        level: 2,
        content: 'Persyaratan & Ketentuan Peserta',
        align: 'left',
      },
      {
        id: makeBlockId('event', 4),
        type: 'list',
        ordered: true,
        items: [
          'Merupakan anggota jemaat aktif atau membawa surat keterangan dari Sintua Wijk masing-masing.',
          'Mengisi formulir pendaftaran di Sekretariat Huria atau melalui Sintua Lingkungan.',
          'Melampirkan fotokopi dokumen pendukung (Kartu Keluarga Jemaat / Akta Baptis / Surat Pengantar).',
        ],
      },
      {
        id: makeBlockId('event', 5),
        type: 'columns',
        columnsCount: 2,
        columns: [
          {
            heading: 'Waktu & Lokasi Pelaksanaan',
            body: 'Hari / Tanggal: (Isi Tanggal)\nWaktu: Pukul 09.00 WIB – Selesai\nTempat: Gereja HKBP Ressort Hutaraja',
          },
          {
            heading: 'Narahubung & Pendaftaran',
            body: 'Sekretariat Huria (Selasa–Sabtu, 09.00–15.00 WIB)\nKoordinator Panitia: (Nama & Nomor HP/WA)',
          },
        ],
      },
      {
        id: makeBlockId('event', 6),
        type: 'separator',
        separatorStyle: 'line',
      },
      {
        id: makeBlockId('event', 7),
        type: 'button',
        buttonText: 'Buka Halaman Kontak Sekretariat',
        buttonUrl: '/kontak',
        buttonVariant: 'solid',
        align: 'left',
      },
    ],
  },
  {
    id: 'tata-ibadah',
    name: 'Tata Ibadah & Panduan Liturgi Khusus',
    category: 'Kegiatan',
    description:
      'Format siap pakai untuk Agenda Acara Ibadah Khusus, Kebaktian Padang, Malam Kudus, atau Pesta Puncak.',
    defaultTitle: 'Tata Ibadah & Susunan Acara Khusus',
    defaultExcerpt:
      'Panduan liturgi, nas firman Tuhan, dan susunan nyanyian dalam ibadah khusus jemaat.',
    highlights: ['Nas Pembacaan', 'Susunan Ibadah Bernomor', 'Pemisah', 'Catatan Jemaat'],
    createBlocks: () => [
      {
        id: makeBlockId('liturgi', 1),
        type: 'heading',
        level: 2,
        content: 'Tema & Nas Firman Tuhan',
        align: 'left',
      },
      {
        id: makeBlockId('liturgi', 2),
        type: 'quote',
        content:
          'Beribadahlah kepada TUHAN dengan sukacita, datanglah ke hadapan-Nya dengan sorak-sorai!',
        citation: 'Mazmur 100:2',
      },
      {
        id: makeBlockId('liturgi', 3),
        type: 'heading',
        level: 2,
        content: 'Susunan Tata Ibadah',
        align: 'left',
      },
      {
        id: makeBlockId('liturgi', 4),
        type: 'list',
        ordered: true,
        items: [
          'Saat Teduh & Panggilan Beribadah',
          'Bernyanyi Buku Ende No. ... (Jemaat Berdiri)',
          'Votum — Introitus — Doa Pembuka',
          'Pembacaan Epistel: ...',
          'Bernyanyi Buku Ende No. ...',
          'Pengakuan Dosa & Janji Pengampunan',
          'Koor / Puji-Pujian Kategorial',
          'Khotbah (Evangelium): ...',
          'Persembahan Syukur (Pelean)',
          'Doa Syafaat, Doa Bapa Kami & Berkat',
        ],
      },
      {
        id: makeBlockId('liturgi', 5),
        type: 'separator',
        separatorStyle: 'dots',
      },
      {
        id: makeBlockId('liturgi', 6),
        type: 'paragraph',
        content:
          'Catatan: Dimohon kepada seluruh jemaat untuk menjaga ketertiban selama ibadah berlangsung dan menonaktifkan nada dering ponsel.',
        align: 'left',
      },
    ],
  },
  {
    id: 'laporan-transparansi',
    name: 'Laporan Kegiatan & Transparansi Dana',
    category: 'Keuangan',
    description:
      'Menyajikan ringkasan capaian, 3 kolom rekap penerimaan/pengeluaran/saldo, serta rincian pertanggungjawaban.',
    defaultTitle: 'Laporan Pelaksanaan & Transparansi Dana',
    defaultExcerpt:
      'Pertanggungjawaban kegiatan, ringkasan penerimaan, penggunaan anggaran, dan saldo akhir panitia/huria.',
    highlights: ['3 Kolom Ringkasan Anggaran', 'Rincian Penggunaan', 'Pengesahan'],
    createBlocks: () => [
      {
        id: makeBlockId('laporan', 1),
        type: 'paragraph',
        content:
          'Sebagai wujud akuntabilitas dan keterbukaan pelayanan kepada seluruh ruas ni huria, berikut disampaikan laporan ringkas pelaksanaan program dan posisi dana per periode berjalan.',
        align: 'left',
      },
      {
        id: makeBlockId('laporan', 2),
        type: 'columns',
        columnsCount: 3,
        columns: [
          {
            heading: 'Total Penerimaan',
            body: 'Rp 0\n(Persembahan, ucapan syukur, & donatur)',
          },
          {
            heading: 'Total Pengeluaran',
            body: 'Rp 0\n(Realisasi operasional & pelayanan)',
          },
          {
            heading: 'Saldo Akhir',
            body: 'Rp 0\n(Posisi kas per tanggal laporan)',
          },
        ],
      },
      {
        id: makeBlockId('laporan', 3),
        type: 'heading',
        level: 2,
        content: 'Rincian Realisasi Program & Penggunaan Dana',
        align: 'left',
      },
      {
        id: makeBlockId('laporan', 4),
        type: 'list',
        ordered: false,
        items: [
          'Pos Kegiatan 1: (Uraian kegiatan & nominal)',
          'Pos Kegiatan 2: (Uraian kegiatan & nominal)',
          'Pos Kegiatan 3: (Uraian kegiatan & nominal)',
        ],
      },
      {
        id: makeBlockId('laporan', 5),
        type: 'separator',
        separatorStyle: 'line',
      },
      {
        id: makeBlockId('laporan', 6),
        type: 'paragraph',
        content:
          'Demikian laporan ini disampaikan untuk diketahui bersama. Tuhan Yesus Raja Gereja memberkati persembahan dan pelayanan kita sekalian.',
        align: 'left',
      },
    ],
  },
  {
    id: 'panduan-layanan-faq',
    name: 'Panduan Layanan & Tanya Jawab (FAQ)',
    category: 'Informasi',
    description:
      'Format tanya-jawab yang rapi untuk menjelaskan prosedur administrasi gereja (surat pindah, baptis, nikah, atau data jemaat).',
    defaultTitle: 'Panduan Layanan Administrasi Jemaat',
    defaultExcerpt:
      'Pertanyaan yang sering diajukan beserta langkah pengurusan layanan administrasi dan sakramen jemaat.',
    highlights: ['Pertanyaan & Jawaban', 'Langkah Pengajuan', 'Tautan Data Jemaat'],
    createBlocks: () => [
      {
        id: makeBlockId('faq', 1),
        type: 'paragraph',
        content:
          'Halaman ini disusun untuk memudahkan jemaat memahami alur pengurusan surat keterangan gereja, pembaruan data keluarga, maupun pendaftaran pelayanan sakramen.',
        align: 'left',
      },
      {
        id: makeBlockId('faq', 2),
        type: 'heading',
        level: 3,
        content: '1. Bagaimana cara mendaftarkan jemaat baru atau memperbarui data keluarga?',
        align: 'left',
      },
      {
        id: makeBlockId('faq', 3),
        type: 'paragraph',
        content:
          'Jemaat dapat menghubungi Sintua Wijk masing-masing atau mengajukan permohonan perubahan data langsung secara daring melalui menu Data Jemaat di portal ini.',
        align: 'left',
      },
      {
        id: makeBlockId('faq', 4),
        type: 'heading',
        level: 3,
        content: '2. Apa syarat pengurusan Surat Pindah Keanggotaan (Surat Huria)?',
        align: 'left',
      },
      {
        id: makeBlockId('faq', 5),
        type: 'paragraph',
        content:
          'Menyampaikan surat pengantar dari Sintua Wijk dan membawa Kartu Registrasi Jemaat ke Sekretariat pada jam kerja untuk ditindaklanjuti oleh Pendeta Ressort.',
        align: 'left',
      },
      {
        id: makeBlockId('faq', 6),
        type: 'heading',
        level: 3,
        content: '3. Kapan jam pelayanan Sekretariat Gereja?',
        align: 'left',
      },
      {
        id: makeBlockId('faq', 7),
        type: 'paragraph',
        content:
          'Sekretariat melayani pada hari Selasa hingga Sabtu pukul 09.00 – 15.00 WIB, serta setelah ibadah Minggu di kantor gereja.',
        align: 'left',
      },
      {
        id: makeBlockId('faq', 8),
        type: 'button',
        buttonText: 'Buka Portal Data Jemaat',
        buttonUrl: '/data-jemaat',
        buttonVariant: 'solid',
        align: 'left',
      },
    ],
  },
];
