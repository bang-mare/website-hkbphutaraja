import { isSupabaseConfigured, supabase } from './supabase';
import { getMediaProxyUrl } from './mediaClient';
import { isSafeHttpOrRelativeUrl } from './blocks';
import type {
  ChurchProfileData,
  FeaturedHotlinkConfig,
  HomepageSectionConfig,
  HomepageSectionId,
  HotlinkDownloadItem,
  IbadahMinggu,
  MenuItemRecord,
  MenuLocation,
  MenuRecord,
  PhdLingkungan,
  PostRecord,
  PostType,
  SeasonalEventItem,
  SeasonalScheduleGroup,
  SiteOptionsMap,
  Term,
  WidgetArea,
  WidgetRecord,
  Wijk,
} from '../types/cms';

export const DEFAULT_HOMEPAGE_LAYOUT: HomepageSectionConfig[] = [
  {
    id: 'hero',
    enabled: true,
    subtitle: 'Distrik VI Dairi · Huria Kristen Batak Protestan',
    description:
      'Melayani persekutuan (Koinonia), kesaksian (Marturia), dan pelayanan kasih (Diakonia) bagi seluruh ruas ni huria yang tersebar di enam lingkungan (Wijk) pelayanan.',
    card_title: 'Kegiatan Gereja Terdekat',
    variant: 'split',
  },
  {
    id: 'hotlink',
    enabled: true,
    subtitle: 'Acara Spesial · Desember 2026',
    title: 'Perayaan Natal Tahun 2026',
    description:
      'Informasi rangkaian ibadah, jadwal perayaan Natal HKBP Ressort Hutaraja 2026, serta tautan unduh susunan acara.',
  },
  {
    id: 'quick_links',
    enabled: true,
    columns: 3,
  },
  {
    id: 'announcements',
    enabled: true,
    title: 'Pengumuman',
  },
  {
    id: 'jemaat_stats',
    enabled: true,
    subtitle: 'Statistik Ruas Ni Huria (Aktif)',
    title: 'Skala Pelayanan & Demografi Jemaat',
  },
  {
    id: 'schedule',
    enabled: true,
    subtitle: 'Jadwal Pelayanan Terdekat',
    title: 'Ibadah Minggu & Kategorial',
    columns: 3,
    limit: 3,
  },
  {
    id: 'seasonal_schedule',
    enabled: true,
    subtitle: 'Agenda Khusus & Perayaan Huria',
    title: 'Jadwal Kegiatan Musiman',
    columns: 4,
    limit: 4,
  },
  {
    id: 'warta',
    enabled: true,
    subtitle: 'Tingting Huria',
    title: 'Warta Jemaat Terbaru',
    columns: 3,
    limit: 3,
  },
  {
    id: 'news',
    enabled: true,
    subtitle: 'Publikasi & Renungan',
    title: 'Berita & Artikel Huria',
    columns: 4,
    limit: 4,
  },
  {
    id: 'wijk',
    enabled: true,
    subtitle: 'Persekutuan Jemaat',
    title: 'Enam Lingkungan (Wijk) Pelayanan',
    columns: 3,
  },
  {
    id: 'contact',
    enabled: true,
    variant: 'banner',
  },
];

export function normalizeHomepageLayout(
  raw?: HomepageSectionConfig[] | null
): HomepageSectionConfig[] {
  const defaultMap = new Map<HomepageSectionId, HomepageSectionConfig>(
    DEFAULT_HOMEPAGE_LAYOUT.map((item) => [item.id, item])
  );
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_HOMEPAGE_LAYOUT.map((item) => ({ ...item }));
  }

  const seen = new Set<HomepageSectionId>();
  const result: HomepageSectionConfig[] = [];

  for (const item of raw) {
    if (!item || !defaultMap.has(item.id) || seen.has(item.id)) continue;
    seen.add(item.id);
    const base = defaultMap.get(item.id)!;
    const validCols =
      item.columns === 1 || item.columns === 2 || item.columns === 3 || item.columns === 4
        ? item.columns
        : base.columns;
    const validLimit =
      typeof item.limit === 'number' && Number.isFinite(item.limit)
        ? Math.max(1, Math.min(12, Math.round(item.limit)))
        : base.limit;
    const validVariant =
      item.variant === 'split' ||
      item.variant === 'centered' ||
      item.variant === 'banner' ||
      item.variant === 'compact'
        ? item.variant
        : base.variant;

    result.push({
      id: item.id,
      enabled: typeof item.enabled === 'boolean' ? item.enabled : base.enabled,
      title: typeof item.title === 'string' ? item.title : base.title,
      subtitle: typeof item.subtitle === 'string' ? item.subtitle : base.subtitle,
      description:
        typeof item.description === 'string' ? item.description : base.description,
      card_title:
        typeof item.card_title === 'string' ? item.card_title : base.card_title,
      columns: validCols,
      limit: validLimit,
      variant: validVariant,
    });
  }

  for (const base of DEFAULT_HOMEPAGE_LAYOUT) {
    if (!seen.has(base.id)) {
      if (base.id === 'hotlink') {
        const heroIdx = result.findIndex((item) => item.id === 'hero');
        if (heroIdx >= 0) {
          result.splice(heroIdx + 1, 0, { ...base });
          continue;
        }
        result.unshift({ ...base });
        continue;
      }
      if (base.id === 'seasonal_schedule') {
        const scheduleIdx = result.findIndex((item) => item.id === 'schedule');
        if (scheduleIdx >= 0) {
          result.splice(scheduleIdx + 1, 0, { ...base });
          continue;
        }
      }
      result.push({ ...base });
    }
  }

  return result;
}

export const DEFAULT_CHURCH_PROFILE: ChurchProfileData = {
  eyebrow: 'INFO HURIA · PROFIL GEREJA',
  page_title: 'Profil & Struktur HKBP Ressort Hutaraja',
  page_subtitle:
    'Sejarah penginjilan HKBP & jemaat lokal, visi-misi & konfesi, direktori Parhalado, fungsionaris gereja, serta Huria Pagaran.',
  sejarah_umum_title: 'Sejarah Singkat HKBP Umum (RMG & I.L. Nommensen)',
  sejarah_umum_body:
    'Huria Kristen Batak Protestan (HKBP) lahir dari karya pekabaran Injil di Tanah Batak oleh para penginjil Rhenish Missionary Society (RMG) dari Jerman, yang berpuncak pada penetapan berdirinya HKBP pada 7 Oktober 1861 di Sipirok dan pelayanan Dr. Ingwer Ludwig Nommensen (Apostel ni Halak Batak).',
  sejarah_lokal_title: 'Sejarah Jemaat Lokal HKBP Ressort Hutaraja',
  sejarah_lokal_body:
    'HKBP Ressort Hutaraja (Distrik VI Dairi) berdiri dari semangat persekutuan warga Kristen Batak di wilayah Siempat Nempu, Kabupaten Dairi. Jemaat berkembang melayani 6 Wijk (Letare, Exaudi, Judika, Galatia, Efesus, dan Jeremia) dalam semangat Koinonia, Marturia, dan Diakonia.',
  visi_title: 'Visi Pelayanan Huria',
  visi_body:
    'Menjadi gereja yang inklusif, berakar kuat pada Firman Tuhan, serta menghadirkan damai sejahtera di tengah enam lingkungan (Wijk), gereja pagaran, dan masyarakat Kabupaten Dairi.',
  misi_items: [
    'Koinonia (Persekutuan): Memperkuat persekutuan ibadah minggu, PHD Lingkungan di 6 Wijk, serta pembinaan kategorial Sekolah Minggu, Remaja, Naposobulung, Ama, Ina, dan Lansia.',
    'Marturia (Kesaksian): Memberitakan Injil Kristus melalui pekabaran firman, katekisasi sidi, paduan suara, dan kesaksian hidup warga jemaat di tengah masyarakat.',
    'Diakonia (Pelayanan Kasih): Menggerakkan kepedulian sosial, kunjungan pastoral keluarga, beasiswa pendidikan, dan pelayanan diakonia yang transparan serta akuntabel.',
  ],
  konfesi_title: 'Konfesi HKBP (Pengakuan Iman)',
  konfesi_body:
    'Sebagai bagian dari gereja reformasi Lutheran di Indonesia, HKBP Ressort Hutaraja berpegang teguh pada Alkitab (Perjanjian Lama & Perjanjian Baru) sebagai sumber kebenaran tertinggi, tiga Pengakuan Iman Oikumenis (Rasuli, Nicea-Konstantinopel, Athanasius), serta Konfesi HKBP Tahun 1951 dan 1996.',
  konfesi_points: [
    'Keselamatan hanya oleh kasih karunia Allah di dalam Yesus Kristus melalui iman (Sola Gratia, Sola Fide, Sola Scriptura).',
    'Gereja adalah persekutuan orang percaya yang kudus dan am, dipanggil memberitakan firman dan melayani dua sakramen: Baptisan Kudus dan Perjamuan Kudus.',
    'Pengakuan iman HKBP meneguhkan tanggung jawab orang percaya terhadap keluarga, kebudayaan Batak yang ditransformasi Injil, keadilan sosial, dan pelestarian ciptaan.',
  ],
  leaders: [
    {
      id: 'ldr-1',
      role: 'Pendeta Ressort',
      name: 'Pdt. (Pendeta Ressort Hutaraja)',
      desc: 'Pemimpin umum ressort, pelayanan firman, sakramen, serta penggembalaan jemaat di induk maupun pagaran.',
    },
    {
      id: 'ldr-2',
      role: 'Guru Huria',
      name: 'Gr. (Guru Huria Induk)',
      desc: 'Pembinaan katekisasi sidi, pengajaran Sekolah Minggu, liturgi jemaat, dan administrasi pelayanan gerejawi.',
    },
    {
      id: 'ldr-3',
      role: 'Bibelvrouw',
      name: 'Bvr. (Bibelvrouw Ressort)',
      desc: 'Pelayanan firman bagi Punguan Ina, kaum perempuan, diakonia sosial, dan kunjungan pastoral keluarga.',
    },
    {
      id: 'ldr-4',
      role: 'Sekretaris & Bendahara Huria',
      name: 'St. (Sekretaris / Parartaon)',
      desc: 'Pengelolaan tata usaha kesekretariatan, registrasi database jemaat, serta pelaporan keuangan yang transparan.',
    },
  ],
  functionaries: [
    {
      id: 'fn-1',
      unit: 'Dewan Koinonia',
      chairperson: 'Ketua Dewan Koinonia',
      members: 'Seksi Sekolah Minggu, Remaja, Naposobulung, Parompuan, Ama, dan Lansia',
      desc: 'Mengkoordinasikan seluruh persekutuan kategorial dan pembinaan kerohanian antar-generasi.',
    },
    {
      id: 'fn-2',
      unit: 'Dewan Marturia',
      chairperson: 'Ketua Dewan Marturia',
      members: 'Seksi Pekabaran Injil & Seksi Musik / Song Leader / Koor',
      desc: 'Membina pelayanan musik gerejawi, paduan suara, liturgi ibadah, serta pekabaran Injil di lingkungan dan pagaran.',
    },
    {
      id: 'fn-3',
      unit: 'Dewan Diakonia',
      chairperson: 'Ketua Dewan Diakonia',
      members: 'Seksi Diakoni Sosial, Kesehatan, Pendidikan, dan Kemasyarakatan',
      desc: 'Menyalurkan diakonia duka/sakit, bantuan pendidikan, serta pelayanan kasih bagi jemaat dan warga sekitar.',
    },
    {
      id: 'fn-4',
      unit: 'Parartaon & Badan Audit Huria',
      chairperson: 'Ketua Parartaon & Tim Pemeriksa Keuangan',
      members: 'Majelis Perbendaharaan, Bendahara Huria, dan Tim Audit Internal',
      desc: 'Menjaga aset gereja, menyusun anggaran tahunan huria, serta mengaudit pembukuan kas jemaat dan sentralisasi.',
    },
  ],
  pagaran: [
    {
      id: 'pg-1',
      name: 'HKBP Hutaraja (Huria Sabungan / Induk)',
      location: 'Jl. Persada No. 205 Sidikalang / Kec. Siempat Nempu, Kab. Dairi',
      leader: 'Pdt. Ressort & Majelis Parhalado (6 Wijk)',
      service_time: 'Minggu Pagi 08.00 WIB · Minggu Siang 10.30 WIB',
      notes: 'Pusat administrasi dan pelayanan HKBP Ressort Hutaraja Distrik VI Dairi.',
    },
    {
      id: 'pg-2',
      name: 'HKBP Pagaran I (Gereja Pagaran)',
      location: 'Wilayah Pelayanan Ressort Hutaraja, Kab. Dairi',
      leader: 'Uluan Huria & Majelis Sintua Pagaran',
      service_time: 'Minggu Pagi / Siang 10.00 WIB',
      notes: 'Melayani jemaat di wilayah pagaran bersama pembinaan berkala dari Pendeta Ressort.',
    },
    {
      id: 'pg-3',
      name: 'HKBP Pagaran II (Gereja Pagaran)',
      location: 'Wilayah Pelayanan Ressort Hutaraja, Kab. Dairi',
      leader: 'Uluan Huria & Majelis Sintua Pagaran',
      service_time: 'Minggu 10.00 WIB',
      notes: 'Persekutuan ibadah minggu, Sekolah Minggu, dan PHD lingkungan pagaran.',
    },
  ],
};

export function normalizeChurchProfile(
  raw?: Partial<ChurchProfileData> | null
): ChurchProfileData {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_CHURCH_PROFILE,
      misi_items: [...DEFAULT_CHURCH_PROFILE.misi_items],
      konfesi_points: [...DEFAULT_CHURCH_PROFILE.konfesi_points],
      leaders: DEFAULT_CHURCH_PROFILE.leaders.map((item) => ({ ...item })),
      functionaries: DEFAULT_CHURCH_PROFILE.functionaries.map((item) => ({ ...item })),
      pagaran: DEFAULT_CHURCH_PROFILE.pagaran.map((item) => ({ ...item })),
    };
  }

  return {
    eyebrow: raw.eyebrow?.trim() || DEFAULT_CHURCH_PROFILE.eyebrow,
    page_title: raw.page_title?.trim() || DEFAULT_CHURCH_PROFILE.page_title,
    page_subtitle: raw.page_subtitle?.trim() || DEFAULT_CHURCH_PROFILE.page_subtitle,
    sejarah_umum_title: raw.sejarah_umum_title?.trim() || DEFAULT_CHURCH_PROFILE.sejarah_umum_title,
    sejarah_umum_body: raw.sejarah_umum_body?.trim() || DEFAULT_CHURCH_PROFILE.sejarah_umum_body,
    sejarah_lokal_title: raw.sejarah_lokal_title?.trim() || DEFAULT_CHURCH_PROFILE.sejarah_lokal_title,
    sejarah_lokal_body: raw.sejarah_lokal_body?.trim() || DEFAULT_CHURCH_PROFILE.sejarah_lokal_body,
    visi_title: raw.visi_title?.trim() || DEFAULT_CHURCH_PROFILE.visi_title,
    visi_body: raw.visi_body?.trim() || DEFAULT_CHURCH_PROFILE.visi_body,
    misi_items:
      Array.isArray(raw.misi_items) && raw.misi_items.length > 0
        ? raw.misi_items.filter((m) => typeof m === 'string' && m.trim().length > 0)
        : [...DEFAULT_CHURCH_PROFILE.misi_items],
    konfesi_title: raw.konfesi_title?.trim() || DEFAULT_CHURCH_PROFILE.konfesi_title,
    konfesi_body: raw.konfesi_body?.trim() || DEFAULT_CHURCH_PROFILE.konfesi_body,
    konfesi_points:
      Array.isArray(raw.konfesi_points) && raw.konfesi_points.length > 0
        ? raw.konfesi_points.filter((p) => typeof p === 'string' && p.trim().length > 0)
        : [...DEFAULT_CHURCH_PROFILE.konfesi_points],
    leaders:
      Array.isArray(raw.leaders) && raw.leaders.length > 0
        ? raw.leaders
        : DEFAULT_CHURCH_PROFILE.leaders.map((item) => ({ ...item })),
    functionaries:
      Array.isArray(raw.functionaries) && raw.functionaries.length > 0
        ? raw.functionaries
        : DEFAULT_CHURCH_PROFILE.functionaries.map((item) => ({ ...item })),
    pagaran:
      Array.isArray(raw.pagaran) && raw.pagaran.length > 0
        ? raw.pagaran
        : DEFAULT_CHURCH_PROFILE.pagaran.map((item) => ({ ...item })),
  };
}

export const DEFAULT_SITE_OPTIONS: SiteOptionsMap = {
  site_title: 'HKBP Ressort Hutaraja',
  site_tagline: 'Distrik VI Dairi — Huria Kristen Batak Protestan',
  site_url: 'https://hkbp-hutaraja.vercel.app',
  admin_email: 'sekretariat@hkbphutaraja.or.id',
  timezone_string: 'Asia/Jakarta',
  date_format: 'd F Y',
  time_format: 'H:i',
  permalink_structure: '/%postname%/',
  posts_per_page: 10,
  max_upload_size_mb: 10,
  allowed_upload_mimes: [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'application/pdf',
    'video/mp4',
  ],
  theme_primary_color: '#0f294a',
  theme_accent_color: '#d97706',
  theme_logo_url: '',
  theme_hero_image_url: '/src/assets/images/church_hero_sanctuary_1795501235668.jpg',
  login_logo_url: '',
  login_title: 'HKBP Ressort Hutaraja',
  login_subtitle: '',
  login_back_text: 'Kembali ke HKBP Ressort Hutaraja',
  church_address: 'Jl. Gereja Hutaraja No. 1, Kec. Siempat Nempu, Kab. Dairi, Sumatera Utara',
  church_phone: '+62 813-6211-0400',
  daily_verse: {
    reference: 'Kolose 2:7',
    text: 'Hendaklah kamu berakar di dalam Dia dan dibangun di atas Dia, hendaklah kamu bertambah teguh dalam iman yang telah diajarkan kepadamu, dan hendaklah hatimu melimpah dengan syukur.',
  },
  homepage_layout: DEFAULT_HOMEPAGE_LAYOUT,
  featured_hotlink: {
    enabled: true,
    badge: 'ACARA SPESIAL · DESEMBER 2026',
    title: 'Perayaan Natal Tahun 2026',
    subtitle:
      'Ikuti informasi dan rangkaian ibadah Perayaan Natal HKBP Ressort Hutaraja Tahun 2026 serta unduh berkas susunan acara per kegiatan.',
    event_label: 'Lihat Acara Natal 2026',
    event_url: '/jadwal-ibadah#kegiatan-musiman',
    download_label: 'Download Acara',
    download_url: '',
    download_links: [
      {
        id: 'hl-natal-ama-2026',
        label: 'Tertib Acara Natal Ama 2026',
        url: '',
        mobile_url: '',
        desktop_url: '',
        online_url: 'https://mare-id.github.io/natal-ama/',
      },
    ],
  },
  church_profile: DEFAULT_CHURCH_PROFILE,
  seasonal_schedules: [],
  portal_texts: {},
};

export const DEFAULT_FEATURED_HOTLINK: FeaturedHotlinkConfig = {
  enabled: true,
  badge: 'ACARA SPESIAL · DESEMBER 2026',
  title: 'Perayaan Natal Tahun 2026',
  subtitle:
    'Ikuti informasi dan rangkaian ibadah Perayaan Natal HKBP Ressort Hutaraja Tahun 2026 serta unduh berkas susunan acara per kegiatan.',
  event_label: 'Lihat Acara Natal 2026',
  event_url: '/jadwal-ibadah#kegiatan-musiman',
  download_label: 'Download Acara',
  download_url: '',
  download_links: [
    {
      id: 'hl-natal-ama-2026',
      label: 'Tertib Acara Natal Ama 2026',
      url: '',
      mobile_url: '',
      desktop_url: '',
      online_url: 'https://mare-id.github.io/natal-ama/',
    },
  ],
};

export function normalizeFeaturedHotlink(
  raw?: Partial<FeaturedHotlinkConfig> | null
): FeaturedHotlinkConfig {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_FEATURED_HOTLINK,
      download_links: (DEFAULT_FEATURED_HOTLINK.download_links || []).map((item) => ({
        ...item,
      })),
    };
  }
  const rawLinks = Array.isArray(raw.download_links) ? raw.download_links : [];
  const normalizedLinks: HotlinkDownloadItem[] = rawLinks
    .filter((item): item is HotlinkDownloadItem => Boolean(item) && typeof item === 'object')
    .map((item, idx) => {
      const legacyItemUrl = typeof item.url === 'string' ? item.url.trim() : '';
      const mobileUrl = typeof item.mobile_url === 'string' ? item.mobile_url.trim() : '';
      const desktopUrl = typeof item.desktop_url === 'string' ? item.desktop_url.trim() : '';
      const onlineUrl = typeof item.online_url === 'string' ? item.online_url.trim() : '';
      return {
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id.trim()
            : `hl-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        label: typeof item.label === 'string' ? item.label : '',
        url: legacyItemUrl,
        mobile_url: mobileUrl,
        desktop_url: desktopUrl || (!mobileUrl && !onlineUrl ? legacyItemUrl : ''),
        online_url: onlineUrl,
      };
    })
    .filter(
      (item) =>
        item.label.trim().length > 0 ||
        Boolean(item.mobile_url) ||
        Boolean(item.desktop_url) ||
        Boolean(item.online_url) ||
        Boolean(item.url)
    );

  const legacyUrl = typeof raw.download_url === 'string' ? raw.download_url.trim() : '';
  if (normalizedLinks.length === 0 && legacyUrl) {
    normalizedLinks.push({
      id: 'hl-legacy-0',
      label:
        typeof raw.download_label === 'string' && raw.download_label.trim()
          ? raw.download_label.trim()
          : 'Download Acara',
      url: legacyUrl,
      mobile_url: '',
      desktop_url: legacyUrl,
      online_url: '',
    });
  }

  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : DEFAULT_FEATURED_HOTLINK.enabled,
    badge: typeof raw.badge === 'string' ? raw.badge : DEFAULT_FEATURED_HOTLINK.badge,
    title:
      typeof raw.title === 'string' && raw.title.trim()
        ? raw.title
        : DEFAULT_FEATURED_HOTLINK.title,
    subtitle:
      typeof raw.subtitle === 'string' ? raw.subtitle : DEFAULT_FEATURED_HOTLINK.subtitle,
    event_label:
      typeof raw.event_label === 'string'
        ? raw.event_label
        : DEFAULT_FEATURED_HOTLINK.event_label,
    event_url:
      typeof raw.event_url === 'string' ? raw.event_url : DEFAULT_FEATURED_HOTLINK.event_url,
    download_label:
      typeof raw.download_label === 'string'
        ? raw.download_label
        : DEFAULT_FEATURED_HOTLINK.download_label,
    download_url: legacyUrl,
    download_links: normalizedLinks,
  };
}

export function getSafeEventResourceUrl(url?: string): string {
  const safe = isSafeHttpOrRelativeUrl(url);
  if (!safe || safe.startsWith('//')) return '';
  return safe;
}

export interface DirectDownloadLinkProps {
  href: string;
  isInternalMedia: boolean;
  download?: boolean;
  target?: '_blank';
  rel?: 'noopener noreferrer';
}

export function getDirectDownloadLinkProps(rawUrl?: string): DirectDownloadLinkProps | null {
  const safe = getSafeEventResourceUrl(rawUrl);
  if (!safe) return null;

  // Rute proxy media internal (/api/media/<uuid>): tambahkan ?download=1 agar server mengirim
  // Content-Disposition: attachment dan jangan pakai target="_blank" agar browser langsung mengunduh.
  if (safe.startsWith('/api/media/')) {
    try {
      const parsed = new URL(safe, 'https://local.invalid');
      parsed.searchParams.set('download', '1');
      return {
        href: `${parsed.pathname}${parsed.search}${parsed.hash}`,
        isInternalMedia: true,
        download: true,
      };
    } catch {
      const sep = safe.includes('?') ? '&' : '?';
      return {
        href: safe.includes('download=1') ? safe : `${safe}${sep}download=1`,
        isInternalMedia: true,
        download: true,
      };
    }
  }

  // Google Drive share link -> tautan unduh langsung
  const driveFileMatch = safe.match(/https?:\/\/drive\.google\.com\/file\/d\/([^/?#]+)/i);
  if (driveFileMatch?.[1]) {
    return {
      href: `https://drive.google.com/uc?export=download&id=${encodeURIComponent(driveFileMatch[1])}`,
      isInternalMedia: false,
      target: '_blank',
      rel: 'noopener noreferrer',
    };
  }
  const driveOpenMatch = safe.match(/https?:\/\/drive\.google\.com\/open\?(?:.*&)?id=([^&#]+)/i);
  if (driveOpenMatch?.[1]) {
    return {
      href: `https://drive.google.com/uc?export=download&id=${encodeURIComponent(driveOpenMatch[1])}`,
      isInternalMedia: false,
      target: '_blank',
      rel: 'noopener noreferrer',
    };
  }

  // Dropbox share link -> paksa dl=1
  if (/https?:\/\/(www\.)?dropbox\.com\//i.test(safe)) {
    try {
      const parsed = new URL(safe);
      if (parsed.searchParams.get('dl') === '0') {
        parsed.searchParams.set('dl', '1');
      } else if (!parsed.searchParams.has('dl')) {
        parsed.searchParams.set('dl', '1');
      }
      return {
        href: parsed.toString(),
        isInternalMedia: false,
        target: '_blank',
        rel: 'noopener noreferrer',
      };
    } catch {
      // fallback di bawah
    }
  }

  return {
    href: safe,
    isInternalMedia: false,
    download: safe.startsWith('/') ? true : undefined,
    target: '_blank',
    rel: 'noopener noreferrer',
  };
}

export interface MergedEventResource {
  id: string;
  label: string;
  mobileUrl: string;
  desktopUrl: string;
  onlineUrl: string;
  source: 'seasonal' | 'hotlink' | 'merged';
  date?: string;
  startTime?: string;
  endTime?: string;
}

const GENERIC_EVENT_WORDS = new Set([
  'tertib',
  'acara',
  'jadwal',
  'ibadah',
  'perayaan',
  'download',
  'unduh',
  'berkas',
  'hkbp',
  'ressort',
  'resort',
  'hutaraja',
  'huria',
  'tahun',
  'dan',
  'di',
  'ke',
]);

function normalizeEventSignature(rawTitle?: string): { core: string; year: string } {
  const cleaned = String(rawTitle || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const yearMatch = cleaned.match(/\b(20\d{2})\b/);
  const year = yearMatch ? yearMatch[1] : '';
  const words = cleaned
    .split(' ')
    .filter((w) => w.length > 0 && !GENERIC_EVENT_WORDS.has(w) && w !== year);
  return { core: words.join(' '), year };
}

function areEventEntriesMatching(
  labelA: string,
  urlsA: [string, string, string],
  labelB: string,
  urlsB: [string, string, string]
): boolean {
  const setA = new Set(urlsA.filter(Boolean));
  if (urlsB.some((u) => u && setA.has(u))) return true;

  const sigA = normalizeEventSignature(labelA);
  const sigB = normalizeEventSignature(labelB);
  if (!sigA.core || !sigB.core) return false;
  if (sigA.year && sigB.year && sigA.year !== sigB.year) return false;
  return sigA.core === sigB.core;
}

export function mergeHotlinkAndSeasonalEvents(
  hotlink: FeaturedHotlinkConfig,
  activeGroups: SeasonalScheduleGroup[]
): {
  combinedEvents: MergedEventResource[];
  standaloneHotlinkEvents: MergedEventResource[];
  getLinksForSeasonalItem: (item: SeasonalEventItem) => {
    mobileUrl: string;
    desktopUrl: string;
    onlineUrl: string;
  };
} {
  const hotlinkItems = (hotlink.download_links || [])
    .map((item) => ({
      id: item.id,
      label: item.label.trim() || hotlink.download_label?.trim() || 'Download Acara',
      mobileUrl: getSafeEventResourceUrl(item.mobile_url),
      desktopUrl: getSafeEventResourceUrl(item.desktop_url || item.url),
      onlineUrl: getSafeEventResourceUrl(item.online_url),
    }))
    .filter((item) => Boolean(item.mobileUrl || item.desktopUrl || item.onlineUrl));

  const matchedHotlinkIds = new Set<string>();
  const combinedEvents: MergedEventResource[] = [];
  const seasonalLinksById = new Map<
    string,
    { mobileUrl: string; desktopUrl: string; onlineUrl: string }
  >();

  activeGroups.forEach((group) => {
    group.items.forEach((ev) => {
      let mobileUrl = getSafeEventResourceUrl(ev.download_mobile_url);
      let desktopUrl = getSafeEventResourceUrl(ev.download_desktop_url || ev.download_url);
      let onlineUrl = getSafeEventResourceUrl(ev.online_url);
      let matchedAny = false;

      hotlinkItems.forEach((hl) => {
        if (
          areEventEntriesMatching(
            ev.event_name,
            [mobileUrl, desktopUrl, onlineUrl],
            hl.label,
            [hl.mobileUrl, hl.desktopUrl, hl.onlineUrl]
          )
        ) {
          matchedHotlinkIds.add(hl.id);
          matchedAny = true;
          if (!mobileUrl && hl.mobileUrl) mobileUrl = hl.mobileUrl;
          if (!desktopUrl && hl.desktopUrl) desktopUrl = hl.desktopUrl;
          if (!onlineUrl && hl.onlineUrl) onlineUrl = hl.onlineUrl;
        }
      });

      seasonalLinksById.set(ev.id, { mobileUrl, desktopUrl, onlineUrl });

      if (mobileUrl || desktopUrl || onlineUrl) {
        combinedEvents.push({
          id: `season-${group.id}-${ev.id}`,
          label: ev.event_name.trim() || hotlink.download_label?.trim() || 'Download Acara',
          mobileUrl,
          desktopUrl,
          onlineUrl,
          source: matchedAny ? 'merged' : 'seasonal',
          date: ev.date,
          startTime: ev.start_time,
          endTime: ev.end_time,
        });
      }
    });
  });

  const standaloneHotlinkEvents: MergedEventResource[] = [];
  hotlinkItems.forEach((hl) => {
    if (matchedHotlinkIds.has(hl.id)) return;
    const entry: MergedEventResource = {
      id: hl.id,
      label: hl.label,
      mobileUrl: hl.mobileUrl,
      desktopUrl: hl.desktopUrl,
      onlineUrl: hl.onlineUrl,
      source: 'hotlink',
    };
    standaloneHotlinkEvents.push(entry);
    combinedEvents.push(entry);
  });

  return {
    combinedEvents,
    standaloneHotlinkEvents,
    getLinksForSeasonalItem: (item: SeasonalEventItem) => {
      const found = seasonalLinksById.get(item.id);
      if (found) return found;
      return {
        mobileUrl: getSafeEventResourceUrl(item.download_mobile_url),
        desktopUrl: getSafeEventResourceUrl(item.download_desktop_url || item.download_url),
        onlineUrl: getSafeEventResourceUrl(item.online_url),
      };
    },
  };
}

export const DEFAULT_WIJK: Wijk[] = [
  {
    id: 'w-1',
    name: 'Letare',
    slug: 'letare',
    description: 'Lingkungan (Wijk) Letare HKBP Ressort Hutaraja',
    koordinator_name: 'St. H. Simanjuntak',
    koordinator_phone: '0812-6000-0001',
    sort_order: 1,
  },
  {
    id: 'w-2',
    name: 'Exaudi',
    slug: 'exaudi',
    description: 'Lingkungan (Wijk) Exaudi HKBP Ressort Hutaraja',
    koordinator_name: 'St. R. Lumbantobing',
    koordinator_phone: '0812-6000-0002',
    sort_order: 2,
  },
  {
    id: 'w-3',
    name: 'Judika',
    slug: 'judika',
    description: 'Lingkungan (Wijk) Judika HKBP Ressort Hutaraja',
    koordinator_name: 'St. M. Siregar',
    koordinator_phone: '0812-6000-0003',
    sort_order: 3,
  },
  {
    id: 'w-4',
    name: 'Galatia',
    slug: 'galatia',
    description: 'Lingkungan (Wijk) Galatia HKBP Ressort Hutaraja',
    koordinator_name: 'St. B. Sihombing',
    koordinator_phone: '0812-6000-0004',
    sort_order: 4,
  },
  {
    id: 'w-5',
    name: 'Efesus',
    slug: 'efesus',
    description: 'Lingkungan (Wijk) Efesus HKBP Ressort Hutaraja',
    koordinator_name: 'St. J. Situmorang',
    koordinator_phone: '0812-6000-0005',
    sort_order: 5,
  },
  {
    id: 'w-6',
    name: 'Jeremia',
    slug: 'jeremia',
    description: 'Lingkungan (Wijk) Jeremia HKBP Ressort Hutaraja',
    koordinator_name: 'St. D. Silaban',
    koordinator_phone: '0812-6000-0006',
    sort_order: 6,
  },
];

export const DEFAULT_PROFILE_SUBMENU_ITEMS: MenuItemRecord[] = [
  { id: 'dm-2-sejarah', menu_id: 'default', parent_id: 'dm-2', title: 'Sejarah', item_type: 'custom', object_id: null, url: '/tentang-kami?tab=sejarah', target: '_self', sort_order: 1, created_at: '', updated_at: '' },
  { id: 'dm-2-visi-misi', menu_id: 'default', parent_id: 'dm-2', title: 'Visi, Misi & Pengajaran', item_type: 'custom', object_id: null, url: '/tentang-kami?tab=visi-misi', target: '_self', sort_order: 2, created_at: '', updated_at: '' },
  { id: 'dm-2-parhalado', menu_id: 'default', parent_id: 'dm-2', title: 'Parhalado (Fulltimer dan Sintua)', item_type: 'custom', object_id: null, url: '/tentang-kami?tab=parhalado', target: '_self', sort_order: 3, created_at: '', updated_at: '' },
  { id: 'dm-2-fungsionaris', menu_id: 'default', parent_id: 'dm-2', title: 'Fungsionaris Gereja', item_type: 'custom', object_id: null, url: '/tentang-kami?tab=fungsionaris', target: '_self', sort_order: 4, created_at: '', updated_at: '' },
];

export const LEGACY_SUBMENU_URL_REWRITES: Record<string, string> = {
  '/jadwal-ibadah?bagian=minggu': '/jadwal-ibadah/minggu',
  '/jadwal-ibadah?bagian=petugas': '/jadwal-ibadah/petugas',
  '/jadwal-ibadah?bagian=kegiatan-rutin': '/jadwal-ibadah/kegiatan-rutin',
  '/dewan?tab=koinonia': '/dewan/koinonia',
  '/dewan?tab=marturia': '/dewan/marturia',
  '/dewan?tab=diakonia': '/dewan/diakonia',
  '/wijk?tab=wilayah': '/wijk/wilayah',
  '/wijk?tab=partangiangan': '/wijk/partangiangan',
  '/layanan?tab=katekisasi': '/layanan/katekisasi',
  '/layanan?tab=pelayanan-khusus': '/layanan/pelayanan-khusus',
  '/data-jemaat?tab=permohonan': '/layanan/perubahan-data',
};

export const DEFAULT_HEADER_MENU_ITEMS: MenuItemRecord[] = [
  { id: 'dm-1', menu_id: 'default', parent_id: null, title: 'Beranda', item_type: 'custom', object_id: null, url: '/', target: '_self', sort_order: 1, created_at: '', updated_at: '' },

  { id: 'dm-2', menu_id: 'default', parent_id: null, title: 'Profil', item_type: 'custom', object_id: null, url: '/tentang-kami', target: '_self', sort_order: 2, created_at: '', updated_at: '' },
  ...DEFAULT_PROFILE_SUBMENU_ITEMS,

  { id: 'dm-3', menu_id: 'default', parent_id: null, title: 'Ibadah', item_type: 'custom', object_id: null, url: '/jadwal-ibadah', target: '_self', sort_order: 3, created_at: '', updated_at: '' },
  { id: 'dm-3-minggu', menu_id: 'default', parent_id: 'dm-3', title: 'Jadwal Ibadah Minggu', item_type: 'custom', object_id: null, url: '/jadwal-ibadah/minggu', target: '_self', sort_order: 1, created_at: '', updated_at: '' },
  { id: 'dm-3-petugas', menu_id: 'default', parent_id: 'dm-3', title: 'Jadwal Petugas/Pelayan Ibadah', item_type: 'custom', object_id: null, url: '/jadwal-ibadah/petugas', target: '_self', sort_order: 2, created_at: '', updated_at: '' },
  { id: 'dm-3-rutin', menu_id: 'default', parent_id: 'dm-3', title: 'Kegiatan Rutin (Sermon, Katekisasi, PHD)', item_type: 'custom', object_id: null, url: '/jadwal-ibadah/kegiatan-rutin', target: '_self', sort_order: 3, created_at: '', updated_at: '' },

  { id: 'dm-4', menu_id: 'default', parent_id: null, title: 'Dewan', item_type: 'custom', object_id: null, url: '/dewan', target: '_self', sort_order: 4, created_at: '', updated_at: '' },
  { id: 'dm-4-koinonia', menu_id: 'default', parent_id: 'dm-4', title: 'Dewan Koinonia (Persekutuan)', item_type: 'custom', object_id: null, url: '/dewan/koinonia', target: '_self', sort_order: 1, created_at: '', updated_at: '' },
  { id: 'dm-4-marturia', menu_id: 'default', parent_id: 'dm-4', title: 'Dewan Marturia (Kesaksian & PI)', item_type: 'custom', object_id: null, url: '/dewan/marturia', target: '_self', sort_order: 2, created_at: '', updated_at: '' },
  { id: 'dm-4-diakonia', menu_id: 'default', parent_id: 'dm-4', title: 'Dewan Diakonia (Pelayanan Kasih)', item_type: 'custom', object_id: null, url: '/dewan/diakonia', target: '_self', sort_order: 3, created_at: '', updated_at: '' },

  { id: 'dm-5', menu_id: 'default', parent_id: null, title: 'Wijk', item_type: 'custom', object_id: null, url: '/wijk', target: '_self', sort_order: 5, created_at: '', updated_at: '' },
  { id: 'dm-5-wilayah', menu_id: 'default', parent_id: 'dm-5', title: 'Daftar & Wilayah Wijk (6 Lingkungan)', item_type: 'custom', object_id: null, url: '/wijk/wilayah', target: '_self', sort_order: 1, created_at: '', updated_at: '' },
  { id: 'dm-5-partangiangan', menu_id: 'default', parent_id: 'dm-5', title: 'Jadwal & Informasi Partangiangan Wijk', item_type: 'custom', object_id: null, url: '/wijk/partangiangan', target: '_self', sort_order: 2, created_at: '', updated_at: '' },

  { id: 'dm-6', menu_id: 'default', parent_id: null, title: 'Publikasi', item_type: 'custom', object_id: null, url: '/publikasi', target: '_self', sort_order: 6, created_at: '', updated_at: '' },
  { id: 'dm-6-warta', menu_id: 'default', parent_id: 'dm-6', title: 'Warta Jemaat (Tingting) Digital', item_type: 'custom', object_id: null, url: '/warta', target: '_self', sort_order: 1, created_at: '', updated_at: '' },
  { id: 'dm-6-tata', menu_id: 'default', parent_id: 'dm-6', title: 'Tata Ibadah Minggu', item_type: 'custom', object_id: null, url: '/tata-ibadah', target: '_self', sort_order: 2, created_at: '', updated_at: '' },
  { id: 'dm-6-renungan', menu_id: 'default', parent_id: 'dm-6', title: 'Renungan Harian', item_type: 'custom', object_id: null, url: '/renungan', target: '_self', sort_order: 3, created_at: '', updated_at: '' },
  { id: 'dm-6-artikel', menu_id: 'default', parent_id: 'dm-6', title: 'Artikel, Berita Kegiatan & Galeri', item_type: 'custom', object_id: null, url: '/publikasi/artikel-galeri', target: '_self', sort_order: 4, created_at: '', updated_at: '' },

  { id: 'dm-7', menu_id: 'default', parent_id: null, title: 'Layanan', item_type: 'custom', object_id: null, url: '/layanan', target: '_self', sort_order: 7, created_at: '', updated_at: '' },
  { id: 'dm-7-katekisasi', menu_id: 'default', parent_id: 'dm-7', title: 'Pendaftaran Katekisasi Sidi', item_type: 'custom', object_id: null, url: '/layanan/katekisasi', target: '_self', sort_order: 1, created_at: '', updated_at: '' },
  { id: 'dm-7-khusus', menu_id: 'default', parent_id: 'dm-7', title: 'Pelayanan Khusus (Baptis, Nikah, Pembinaan)', item_type: 'custom', object_id: null, url: '/layanan/pelayanan-khusus', target: '_self', sort_order: 2, created_at: '', updated_at: '' },
  { id: 'dm-7-perubahan', menu_id: 'default', parent_id: 'dm-7', title: 'Usulan Perubahan Data Jemaat', item_type: 'custom', object_id: null, url: '/layanan/perubahan-data', target: '_self', sort_order: 3, created_at: '', updated_at: '' },

  { id: 'dm-8', menu_id: 'default', parent_id: null, title: 'Kontak', item_type: 'custom', object_id: null, url: '/kontak', target: '_self', sort_order: 8, created_at: '', updated_at: '' },
];

const LEGACY_HEADER_SEED_URLS = new Set([
  '/',
  '/tentang-kami',
  '/jadwal-ibadah',
  '/warta',
  '/data-jemaat',
  '/berita',
  '/galeri',
  '/kontak',
]);

export function isLegacyDefaultHeaderMenu(items: MenuItemRecord[]): boolean {
  if (!Array.isArray(items) || items.length === 0) return true;
  const hasChildren = items.some((i) => Boolean(i.parent_id));
  if (hasChildren) return false;
  return items.every((i) => {
    const clean = i.url.split('?')[0].replace(/\/+$/, '') || '/';
    return LEGACY_HEADER_SEED_URLS.has(clean);
  });
}

export const DEFAULT_WIDGETS: WidgetRecord[] = [
  {
    id: 'dw-1',
    area: 'footer_1',
    widget_type: 'text',
    title: 'HKBP Ressort Hutaraja',
    config: {
      body: 'Distrik VI Dairi, Sumatera Utara. Melayani jemaat dalam persekutuan, kesaksian, dan diakonia.',
    },
    sort_order: 1,
    is_active: true,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'dw-2',
    area: 'footer_2',
    widget_type: 'schedule',
    title: 'Jam Ibadah Minggu',
    config: {
      body: 'Ibadah Pagi & Sekolah Minggu: 08.00 WIB\nIbadah Siang (Utama): 10.30 WIB\nPHD Lingkungan: Tengah Minggu',
    },
    sort_order: 1,
    is_active: true,
    created_at: '',
    updated_at: '',
  },
];

const SUPABASE_REQUIRED_ERROR =
  'Penyimpanan lokal dinonaktifkan. Hubungkan Supabase (VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY) untuk menyimpan pengaturan ke database.';

// ==============================================================================
// OPTIONS (PENGATURAN & KUSTOMISASI TEMA)
// ==============================================================================
export async function fetchSiteOptions(): Promise<SiteOptionsMap> {
  if (!isSupabaseConfigured || !supabase) {
    return { ...DEFAULT_SITE_OPTIONS };
  }

  const { data } = await supabase.from('options').select('option_name, option_value');
  if (!data || data.length === 0) {
    return { ...DEFAULT_SITE_OPTIONS };
  }

  const merged: Record<string, unknown> = { ...DEFAULT_SITE_OPTIONS };
  data.forEach((row) => {
    merged[row.option_name] = row.option_value;
  });

  return merged as unknown as SiteOptionsMap;
}

export async function saveSiteOptions(
  updates: Partial<SiteOptionsMap>,
  autoload = true
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: SUPABASE_REQUIRED_ERROR };
  }

  const rows = Object.entries(updates).map(([option_name, option_value]) => ({
    option_name,
    option_value,
    autoload: option_name === 'admin_email' ? false : autoload,
  }));

  const { error } = await supabase.from('options').upsert(rows, { onConflict: 'option_name' });
  return { error: error ? error.message : null };
}

// ==============================================================================
// MENUS & MENU ITEMS
// ==============================================================================
export async function fetchMenusAndItems(): Promise<{
  menus: MenuRecord[];
  items: MenuItemRecord[];
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { menus: [], items: [] };
  }

  const [menusRes, itemsRes] = await Promise.all([
    supabase.from('menus').select('*').order('created_at', { ascending: true }),
    supabase.from('menu_items').select('*').order('sort_order', { ascending: true }),
  ]);

  return {
    menus: (menusRes.data as MenuRecord[]) || [],
    items: (itemsRes.data as MenuItemRecord[]) || [],
  };
}

export async function fetchMenuByLocation(location: MenuLocation): Promise<MenuItemRecord[]> {
  if (!isSupabaseConfigured || !supabase) {
    return location === 'header' ? DEFAULT_HEADER_MENU_ITEMS : [];
  }

  const { data: menu } = await supabase
    .from('menus')
    .select('id')
    .eq('location', location)
    .maybeSingle();

  if (!menu) return location === 'header' ? DEFAULT_HEADER_MENU_ITEMS : [];

  const { data: items } = await supabase
    .from('menu_items')
    .select('*')
    .eq('menu_id', menu.id)
    .order('sort_order', { ascending: true });

  const list = (items as MenuItemRecord[]) || [];
  if (list.length === 0 && location === 'header') {
    return DEFAULT_HEADER_MENU_ITEMS;
  }
  return list;
}

export async function saveMenuStructure(
  menuId: string,
  location: MenuLocation | null,
  items: Array<{
    id?: string;
    parent_id: string | null;
    title: string;
    item_type: 'page' | 'post' | 'custom' | 'category';
    object_id: string | null;
    url: string;
    target: string;
    sort_order: number;
  }>
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: SUPABASE_REQUIRED_ERROR };
  }

  // Pastikan hanya satu menu yang memakai lokasi tersebut
  if (location) {
    const { error: resetErr } = await supabase
      .from('menus')
      .update({ location: null })
      .eq('location', location)
      .neq('id', menuId);
    if (resetErr) return { error: resetErr.message };
  }
  const { error: menuErr } = await supabase.from('menus').update({ location }).eq('id', menuId);
  if (menuErr) return { error: menuErr.message };

  const { error: delErr } = await supabase.from('menu_items').delete().eq('menu_id', menuId);
  if (delErr) return { error: delErr.message };

  if (items.length > 0) {
    const idMap = new Map<string, string>();
    // Insert level atas dulu agar parent_id valid
    const topItems = items.filter((i) => !i.parent_id);
    for (const item of topItems) {
      const { data: inserted, error } = await supabase
        .from('menu_items')
        .insert({
          menu_id: menuId,
          parent_id: null,
          title: item.title,
          item_type: item.item_type,
          object_id: item.object_id,
          url: item.url,
          target: item.target || '_self',
          sort_order: item.sort_order,
        })
        .select('id')
        .single();
      if (error) return { error: error.message };
      if (item.id && inserted) idMap.set(item.id, inserted.id);
    }

    const childItems = items.filter((i) => Boolean(i.parent_id));
    for (const child of childItems) {
      const mappedParent = child.parent_id ? idMap.get(child.parent_id) || null : null;
      const { error } = await supabase.from('menu_items').insert({
        menu_id: menuId,
        parent_id: mappedParent,
        title: child.title,
        item_type: child.item_type,
        object_id: child.object_id,
        url: child.url,
        target: child.target || '_self',
        sort_order: child.sort_order,
      });
      if (error) return { error: error.message };
    }
  }

  return { error: null };
}

export async function createMenuRecord(
  name: string,
  slug: string
): Promise<{ menu: MenuRecord | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { menu: null, error: SUPABASE_REQUIRED_ERROR };
  }
  const { data, error } = await supabase
    .from('menus')
    .insert({ name, slug })
    .select('*')
    .single();
  return { menu: (data as MenuRecord) || null, error: error ? error.message : null };
}

// ==============================================================================
// WIDGETS
// ==============================================================================
export async function fetchWidgets(area?: WidgetArea): Promise<WidgetRecord[]> {
  if (!isSupabaseConfigured || !supabase) {
    return [];
  }

  let query = supabase.from('widgets').select('*').order('sort_order', { ascending: true });
  if (area) query = query.eq('area', area);
  const { data } = await query;
  return (data as WidgetRecord[]) || [];
}

export async function saveWidgetRecord(
  widget: Partial<WidgetRecord> & { area: WidgetArea; widget_type: WidgetRecord['widget_type']; title: string }
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: SUPABASE_REQUIRED_ERROR };
  }

  if (widget.id) {
    const { error } = await supabase
      .from('widgets')
      .update({
        area: widget.area,
        widget_type: widget.widget_type,
        title: widget.title,
        config: widget.config || {},
        sort_order: widget.sort_order ?? 0,
        is_active: widget.is_active ?? true,
      })
      .eq('id', widget.id);
    return { error: error ? error.message : null };
  }

  const { error } = await supabase.from('widgets').insert({
    area: widget.area,
    widget_type: widget.widget_type,
    title: widget.title,
    config: widget.config || {},
    sort_order: widget.sort_order ?? 0,
    is_active: widget.is_active ?? true,
  });
  return { error: error ? error.message : null };
}

export async function deleteWidgetRecord(id: string): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: SUPABASE_REQUIRED_ERROR };
  }
  const { error } = await supabase.from('widgets').delete().eq('id', id);
  return { error: error ? error.message : null };
}

// ==============================================================================
// PUBLIC CONTENT QUERIES
// ==============================================================================
export async function fetchPublishedPosts(
  type: PostType,
  limit = 20
): Promise<PostRecord[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  let { data, error } = await supabase
    .from('posts')
    .select(
      `
      *,
      term_relationships(term:terms(*))
    `
    )
    .eq('type', type)
    .eq('status', 'publish')
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    const fallbackRes = await supabase
      .from('posts')
      .select('*')
      .eq('type', type)
      .eq('status', 'publish')
      .order('published_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(limit);
    data = fallbackRes.data;
  }

  return (data || []).map((row: Record<string, unknown>) => {
    const rels = (row.term_relationships as Array<{ term: Term | null }> | null) || [];
    return {
      ...(row as unknown as PostRecord),
      terms: rels.map((r) => r.term).filter((t): t is Term => Boolean(t)),
    };
  });
}

export async function fetchPublishedPostBySlug(
  slug: string,
  type?: PostType
): Promise<PostRecord | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  let query = supabase
    .from('posts')
    .select(
      `
      *,
      term_relationships(term:terms(*))
    `
    )
    .eq('slug', slug)
    .eq('status', 'publish');

  if (type) query = query.eq('type', type);
  let { data, error } = await query.maybeSingle();

  if (error) {
    let fallbackQuery = supabase
      .from('posts')
      .select('*')
      .eq('slug', slug)
      .eq('status', 'publish');
    if (type) fallbackQuery = fallbackQuery.eq('type', type);
    const fallbackRes = await fallbackQuery.maybeSingle();
    data = fallbackRes.data;
  }

  if (!data) return null;

  const rels =
    ((data as Record<string, unknown>).term_relationships as Array<{ term: Term | null }>) || [];
  return {
    ...(data as unknown as PostRecord),
    terms: rels.map((r) => r.term).filter((t): t is Term => Boolean(t)),
  };
}

export function resolvePostExcerpt(post: PostRecord, maxLength = 160): string {
  const rawExcerpt = (post.excerpt || '').trim();
  if (rawExcerpt) return rawExcerpt;

  let plain = '';
  if (Array.isArray(post.content) && post.content.length > 0) {
    const parts: string[] = [];
    for (const block of post.content) {
      if (
        (block.type === 'paragraph' || block.type === 'quote' || block.type === 'heading') &&
        typeof block.content === 'string' &&
        block.content.trim()
      ) {
        parts.push(block.content.replace(/<[^>]+>/g, ' ').trim());
      }
      if (parts.join(' ').length >= maxLength) break;
    }
    plain = parts.join(' ');
  }

  if (!plain && post.content_html) {
    plain = post.content_html
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<[^>]+>/g, ' ');
  }

  const normalized = plain
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) return '';
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength).trimEnd()}...`;
}

export function resolvePostFeaturedImage(post: PostRecord): string {
  const metaUrl = ((post.meta?.featured_url as string) || '').trim();
  if (metaUrl) return metaUrl;
  if (post.featured_media_id) {
    return getMediaProxyUrl(post.featured_media_id, { width: 768 });
  }
  if (Array.isArray(post.content)) {
    for (const block of post.content) {
      if (block.type === 'image') {
        if (block.url && block.url.trim()) return block.url.trim();
        if (block.mediaId) return getMediaProxyUrl(block.mediaId, { width: 768 });
      }
      if (block.type === 'gallery' && Array.isArray(block.gallery) && block.gallery[0]?.url) {
        return block.gallery[0].url.trim();
      }
    }
  }
  if (post.content_html) {
    const imgMatch = post.content_html.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (imgMatch?.[1]) return imgMatch[1].trim();
  }
  return '';
}

export function normalizeOgImageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  const match = trimmed.match(
    /\/api\/media\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i
  );
  if (match?.[1]) {
    return `/api/media/${match[1]}?og=1`;
  }
  return trimmed;
}

export function resolvePostOgImage(post: PostRecord, fallbackImage = ''): string {
  const featured = resolvePostFeaturedImage(post);
  if (featured) return normalizeOgImageUrl(featured);
  const albumPhotos = post.meta?.album_photos;
  if (Array.isArray(albumPhotos) && albumPhotos.length > 0) {
    const first = albumPhotos[0] as { url?: string };
    if (first?.url) return normalizeOgImageUrl(first.url);
  }
  return fallbackImage ? normalizeOgImageUrl(fallbackImage) : '';
}

export async function fetchPublicWijk(): Promise<Wijk[]> {
  if (!isSupabaseConfigured || !supabase) return DEFAULT_WIJK;
  const { data } = await supabase
    .from('wijk')
    .select('*')
    .order('sort_order', { ascending: true });
  return data && data.length > 0 ? (data as Wijk[]) : DEFAULT_WIJK;
}

export async function fetchPublicIbadahMinggu(limit = 10): Promise<IbadahMinggu[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data } = await supabase
    .from('ibadah_minggu')
    .select('*')
    .order('service_date', { ascending: false })
    .order('service_time', { ascending: true })
    .limit(limit);
  return (data as IbadahMinggu[]) || [];
}

export async function fetchPublicPhdLingkungan(): Promise<PhdLingkungan[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data } = await supabase
    .from('phd_lingkungan')
    .select('*, wijk:wijk(id, name, sort_order)')
    .order('day_of_week', { ascending: true });
  return (data as PhdLingkungan[]) || [];
}

// ==============================================================================
// JADWAL KEGIATAN MUSIMAN (NATAL, PASKAH, PESTA HURIA, DLL.)
// ==============================================================================
export function sortSeasonalEventItems(items: SeasonalEventItem[]): SeasonalEventItem[] {
  return [...items].sort((a, b) => {
    const dateCompare = (a.date || '').localeCompare(b.date || '');
    if (dateCompare !== 0) return dateCompare;
    return (a.start_time || '').localeCompare(b.start_time || '');
  });
}

export function normalizeSeasonalSchedules(raw?: unknown): SeasonalScheduleGroup[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((group, index) => {
      const rawItems = Array.isArray(group.items) ? group.items : [];
      const normalizedItems: SeasonalEventItem[] = rawItems
        .filter((ev): ev is Record<string, unknown> => Boolean(ev) && typeof ev === 'object')
        .map((ev, evIdx) => ({
          id:
            typeof ev.id === 'string' && ev.id.trim()
              ? ev.id.trim()
              : `ev-${index}-${evIdx}-${Date.now()}`,
          date: typeof ev.date === 'string' ? ev.date.trim() : '',
          start_time: typeof ev.start_time === 'string' ? ev.start_time.trim() : '10:00',
          end_time: typeof ev.end_time === 'string' ? ev.end_time.trim() : '',
          event_name:
            typeof ev.event_name === 'string' && ev.event_name.trim()
              ? ev.event_name.trim()
              : 'Kegiatan Jemaat',
          location: typeof ev.location === 'string' ? ev.location.trim() : '',
          leader_or_pic: typeof ev.leader_or_pic === 'string' ? ev.leader_or_pic.trim() : '',
          notes: typeof ev.notes === 'string' ? ev.notes.trim() : '',
          download_url: typeof ev.download_url === 'string' ? ev.download_url.trim() : '',
          download_mobile_url:
            typeof ev.download_mobile_url === 'string' ? ev.download_mobile_url.trim() : '',
          download_desktop_url:
            typeof ev.download_desktop_url === 'string' && ev.download_desktop_url.trim()
              ? ev.download_desktop_url.trim()
              : typeof ev.download_mobile_url === 'string' && ev.download_mobile_url.trim()
                ? ''
                : typeof ev.online_url === 'string' && ev.online_url.trim()
                  ? ''
                  : typeof ev.download_url === 'string'
                    ? ev.download_url.trim()
                    : '',
          online_url: typeof ev.online_url === 'string' ? ev.online_url.trim() : '',
        }));

      return {
        id:
          typeof group.id === 'string' && group.id.trim()
            ? group.id.trim()
            : `season-${index}-${Date.now()}`,
        title:
          typeof group.title === 'string' && group.title.trim()
            ? group.title.trim()
            : 'Jadwal Kegiatan Musiman',
        season_label: typeof group.season_label === 'string' ? group.season_label.trim() : '',
        description: typeof group.description === 'string' ? group.description.trim() : '',
        is_active: typeof group.is_active === 'boolean' ? group.is_active : true,
        show_on_home: typeof group.show_on_home === 'boolean' ? group.show_on_home : true,
        sort_order:
          typeof group.sort_order === 'number' && Number.isFinite(group.sort_order)
            ? group.sort_order
            : index + 1,
        updated_at:
          typeof group.updated_at === 'string' && group.updated_at.trim()
            ? group.updated_at
            : new Date().toISOString(),
        items: sortSeasonalEventItems(normalizedItems),
      };
    })
    .sort((a, b) => a.sort_order - b.sort_order);
}

export type SeasonalPresetKey = 'natal' | 'paskah' | 'pesta_huria' | 'blank';

export interface SeasonalPresetMeta {
  key: SeasonalPresetKey;
  label: string;
  description: string;
}

export const SEASONAL_PRESET_LIST: SeasonalPresetMeta[] = [
  {
    key: 'natal',
    label: 'Template Perayaan Natal (Desember)',
    description: 'Berisi daftar Natal Sekolah Minggu, Remaja/NHKBP, Ama-Ina, Malam Kudus, Natal I & II, serta Tahun Baru.',
  },
  {
    key: 'paskah',
    label: 'Template Pekan Suci & Paskah',
    description: 'Berisi daftar Minggu Palmarum, Kamis Putih, Jumat Agung, Subuh Paskah (Buha-buha Ijuk), dan Paskah I-II.',
  },
  {
    key: 'pesta_huria',
    label: 'Template Pesta Huria / Parheheon',
    description: 'Berisi rangkaian pembukaan, perlombaan koor/kategorial, dan puncak ibadah syukur Pesta Huria.',
  },
  {
    key: 'blank',
    label: 'Agenda Kosong (Buat Dari Awal)',
    description: 'Mulai dengan daftar kosong untuk kegiatan khusus jemaat atau panitia sewaktu-waktu.',
  },
];

export function buildSeasonalPresetGroup(
  presetKey: SeasonalPresetKey,
  nextSortOrder: number
): SeasonalScheduleGroup {
  const now = new Date();
  const year = now.getFullYear();
  const nextYear = year + 1;
  const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

  if (presetKey === 'natal') {
    return {
      id: `season-natal-${uid()}`,
      title: `Jadwal Perayaan Natal & Tahun Baru ${year}/${nextYear}`,
      season_label: `Desember ${year}`,
      description:
        'Rangkaian ibadah dan perayaan Natal kategorial, Malam Kudus, Natal Umum, hingga Ibadah Tutup Tahun dan Tahun Baru di lingkungan HKBP Ressort Hutaraja.',
      is_active: true,
      show_on_home: true,
      sort_order: nextSortOrder,
      updated_at: now.toISOString(),
      items: sortSeasonalEventItems([
        {
          id: `ev-${uid()}`,
          date: `${year}-12-13`,
          start_time: '16:00',
          end_time: '19:00',
          event_name: 'Perayaan Natal Sekolah Minggu',
          location: 'Gereja Induk HKBP Hutaraja',
          leader_or_pic: 'Seksi Sekolah Minggu & Guru Sekolah Minggu',
          notes: 'Litani anak, koor kelas kecil/besar, dan bingkisan Natal.',
        },
        {
          id: `ev-${uid()}`,
          date: `${year}-12-19`,
          start_time: '17:00',
          end_time: '20:30',
          event_name: 'Perayaan Natal Remaja & Naposobulung (NHKBP)',
          location: 'Gereja Induk HKBP Hutaraja',
          leader_or_pic: 'Seksi Remaja / NHKBP & Panitia Natal Muda-mudi',
          notes: 'Ibadah penyalaan lilin, fragmen Natal, dan pujian koor remaja.',
        },
        {
          id: `ev-${uid()}`,
          date: `${year}-12-20`,
          start_time: '15:00',
          end_time: '18:30',
          event_name: 'Perayaan Natal Punguan Ama, Ina & Lansia',
          location: 'Gereja Induk HKBP Hutaraja',
          leader_or_pic: 'Seksi Parompuan, Seksi Ama & Panitia Natal Huria',
          notes: 'Diikuti seluruh punguan kategorial dari enam lingkungan (Wijk).',
        },
        {
          id: `ev-${uid()}`,
          date: `${year}-12-24`,
          start_time: '18:00',
          end_time: '20:30',
          event_name: 'Ibadah Malam Kudus (Malam Natal)',
          location: 'Gereja Induk & Gereja Pagaran',
          leader_or_pic: 'Pdt. Ressort & Majelis Parhalado',
          notes: 'Penyalaan lilin Malam Kudus bersama seluruh keluarga jemaat.',
        },
        {
          id: `ev-${uid()}`,
          date: `${year}-12-25`,
          start_time: '10:00',
          end_time: '12:30',
          event_name: 'Kebaktian Natal Pertama (Natal I)',
          location: 'Gereja Induk HKBP Hutaraja',
          leader_or_pic: 'Pdt. Ressort & Guru Huria',
          notes: 'Ibadah Raya Kelahiran Tuhan Yesus Kristus & Perjamuan Kudus.',
        },
        {
          id: `ev-${uid()}`,
          date: `${year}-12-26`,
          start_time: '10:00',
          end_time: '12:00',
          event_name: 'Kebaktian Natal Kedua (Natal II) & Baptisan Kudus',
          location: 'Gereja Induk HKBP Hutaraja',
          leader_or_pic: 'Pdt. Ressort & Sintua Lingkungan',
          notes: 'Pelayanan Sakramen Baptisan Kudus (Tardidi) bagi anak jemaat.',
        },
        {
          id: `ev-${uid()}`,
          date: `${year}-12-31`,
          start_time: '18:00',
          end_time: '20:00',
          event_name: 'Ibadah Akhir Tahun (Parpunguan Bodari)',
          location: 'Gereja Induk & Gereja Pagaran',
          leader_or_pic: 'Majelis Parhalado Huria',
          notes: 'Ibadah syukur menutup tahun pelayanan.',
        },
        {
          id: `ev-${uid()}`,
          date: `${nextYear}-01-01`,
          start_time: '10:00',
          end_time: '12:30',
          event_name: 'Kebaktian Tahun Baru (Bona ni Taon)',
          location: 'Gereja Induk HKBP Hutaraja',
          leader_or_pic: 'Pdt. Ressort & Seluruh Parhalado',
          notes: 'Ibadah awal tahun & mandok hata selamat Tahun Baru bersama.',
        },
      ]),
    };
  }

  if (presetKey === 'paskah') {
    const targetYear = now.getMonth() > 4 ? nextYear : year;
    return {
      id: `season-paskah-${uid()}`,
      title: `Rangkaian Ibadah Pekan Suci & Paskah ${targetYear}`,
      season_label: `Paskah ${targetYear}`,
      description:
        'Jadwal ibadah Pekan Suci mengenang sengsara, kematian, dan kebangkitan Tuhan Yesus Kristus.',
      is_active: true,
      show_on_home: true,
      sort_order: nextSortOrder,
      updated_at: now.toISOString(),
      items: sortSeasonalEventItems([
        {
          id: `ev-${uid()}`,
          date: `${targetYear}-03-29`,
          start_time: '10:00',
          end_time: '12:00',
          event_name: 'Minggu Palmarum & Ibadah Pembukaan Pekan Suci',
          location: 'Gereja Induk HKBP Hutaraja',
          leader_or_pic: 'Pdt. Ressort',
          notes: 'Penyesuaian tanggal mengikuti Almanak HKBP tahun berjalan.',
        },
        {
          id: `ev-${uid()}`,
          date: `${targetYear}-04-02`,
          start_time: '18:00',
          end_time: '19:30',
          event_name: 'Ibadah Kamis Putih',
          location: 'Gereja Induk HKBP Hutaraja',
          leader_or_pic: 'Pdt. Ressort & Parhalado',
          notes: 'Peringatan penetapan Perjamuan Malam Terakhir.',
        },
        {
          id: `ev-${uid()}`,
          date: `${targetYear}-04-03`,
          start_time: '09:30',
          end_time: '12:00',
          event_name: 'Kebaktian Jumat Agung & Perjamuan Kudus',
          location: 'Gereja Induk & Gereja Pagaran',
          leader_or_pic: 'Pdt. Ressort & Majelis Parhalado',
          notes: 'Peringatan Kematian Tuhan Yesus Kristus (Ulaon na Badia).',
        },
        {
          id: `ev-${uid()}`,
          date: `${targetYear}-04-05`,
          start_time: '05:00',
          end_time: '06:30',
          event_name: 'Ibadah Subuh Paskah (Buha-buha Ijuk)',
          location: 'Halaman & Gereja Induk HKBP Hutaraja',
          leader_or_pic: 'Seksi Sekolah Minggu, NHKBP & Parhalado',
          notes: 'Pawai obor subuh dan ibadah fajar kebangkitan Tuhan.',
        },
        {
          id: `ev-${uid()}`,
          date: `${targetYear}-04-05`,
          start_time: '10:00',
          end_time: '12:30',
          event_name: 'Kebaktian Paskah Pertama (Paskah I)',
          location: 'Gereja Induk HKBP Hutaraja',
          leader_or_pic: 'Pdt. Ressort & Guru Huria',
          notes: 'Ibadah Raya Paskah disertai paduan suara kategorial.',
        },
      ]),
    };
  }

  if (presetKey === 'pesta_huria') {
    const todayStr = now.toISOString().slice(0, 10);
    return {
      id: `season-pesta-${uid()}`,
      title: `Jadwal Pesta Huria / Parheheon ${year}`,
      season_label: `Tahun ${year}`,
      description:
        'Agenda pelaksanaan Pesta Huria, Parheheon kategorial, atau penggalangan dana pelayanan gereja.',
      is_active: true,
      show_on_home: true,
      sort_order: nextSortOrder,
      updated_at: now.toISOString(),
      items: [
        {
          id: `ev-${uid()}`,
          date: todayStr,
          start_time: '09:30',
          end_time: '14:00',
          event_name: 'Ibadah Syukur & Puncak Pesta Huria',
          location: 'Gereja Induk HKBP Hutaraja',
          leader_or_pic: 'Panitia Pesta Huria & Majelis Parhalado',
          notes: 'Diikuti seluruh Wijk (Letare s.d. Jeremia) dan Gereja Pagaran.',
        },
      ],
    };
  }

  return {
    id: `season-custom-${uid()}`,
    title: 'Agenda Kegiatan Musiman Baru',
    season_label: now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
    description: '',
    is_active: true,
    show_on_home: true,
    sort_order: nextSortOrder,
    updated_at: now.toISOString(),
    items: [],
  };
}
