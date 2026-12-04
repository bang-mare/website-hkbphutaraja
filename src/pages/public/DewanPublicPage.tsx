import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpen, HeartHandshake, Users } from 'lucide-react';
import { usePublicSite } from '../../layouts/PublicLayout';
import { usePageSeo } from '../../hooks/usePageSeo';
import { normalizeChurchProfile } from '../../lib/publicData';

type DewanTabKey = 'koinonia' | 'marturia' | 'diakonia';

interface DewanSpec {
  key: DewanTabKey;
  title: string;
  shortLabel: string;
  tagline: string;
  overview: string;
  sections: Array<{
    name: string;
    focus: string;
    schedule: string;
  }>;
  ctaLabel: string;
  ctaTo: string;
}

const DEWAN_SPECS: DewanSpec[] = [
  {
    key: 'koinonia',
    title: 'Dewan Koinonia (Persekutuan)',
    shortLabel: 'Dewan Koinonia',
    tagline: 'Membangun persekutuan tubuh Kristus lintas generasi di lingkungan huria.',
    overview:
      'Dewan Koinonia mengkoordinasikan pembinaan rohani, persekutuan ibadah kategorial, serta penguatan kebersamaan antar-jemaat mulai dari anak Sekolah Minggu hingga Lansia di enam lingkungan (Wijk).',
    sections: [
      {
        name: 'Seksi Sekolah Minggu (ASM)',
        focus: 'Pembinaan iman anak melalui kebaktian Minggu pagi, cerita Alkitab, dan lagu rohani anak.',
        schedule: 'Minggu · 08.00 WIB',
      },
      {
        name: 'Seksi Remaja & Naposobulung (NHKBP)',
        focus: 'Pembinaan karakter Kristen generasi muda, PA remaja/pemuda, paduan suara, dan pelayanan kreatif.',
        schedule: 'Sabtu Sore · 17.00 WIB',
      },
      {
        name: 'Seksi Parompuan (Ina)',
        focus: 'Persekutuan doa ibu-ibu jemaat, pendalaman Alkitab, dan pelayanan koor Ina di ibadah Minggu.',
        schedule: 'Jumat Sore · 16.00 WIB',
      },
      {
        name: 'Seksi Ama & Punguan Lansia',
        focus: 'Persekutuan kaum bapak dan warga lanjut usia dalam doa syafaat, PA, dan penguatan keluarga Kristen.',
        schedule: 'Sesuai jadwal bulanan Wijk & Huria',
      },
    ],
    ctaLabel: 'Lihat Jadwal Kegiatan Kategorial & Rutin',
    ctaTo: '/jadwal-ibadah?bagian=kegiatan-rutin',
  },
  {
    key: 'marturia',
    title: 'Dewan Marturia (Kesaksian & PI)',
    shortLabel: 'Dewan Marturia',
    tagline: 'Memberitakan Injil Kristus melalui firman, kesaksian hidup, dan musik gerejawi.',
    overview:
      'Dewan Marturia bertanggung jawab atas pekabaran Injil (sending/zending), pelayanan musik dan paduan suara liturgi, serta penyiapan materi kesaksian iman di jemaat induk, pagaran, dan masyarakat.',
    sections: [
      {
        name: 'Seksi Pekabaran Injil (PI / Sending)',
        focus: 'Pelayanan firman bagi warga binaan, kunjungan penguatan iman, dan kegiatan evangelisasi ressort.',
        schedule: 'Terjadwal bersama Pendeta Ressort',
      },
      {
        name: 'Seksi Musik, Song Leader & Koor',
        focus: 'Membina organis, pemandu pujian (Song Leader), dan jadwal persembahan koor seluruh punguan pada Ibadah Minggu.',
        schedule: 'Minggu Pagi & Siang · Latihan Sabtu',
      },
      {
        name: 'Tim Tata Ibadah & Dokumentasi Liturgi',
        focus: 'Menyelaraskan urutan liturgi (Buku Ende / Almanak HKBP), warta digital, dan renungan mingguan.',
        schedule: 'Setiap pekan sebelum Ibadah Minggu',
      },
    ],
    ctaLabel: 'Buka Tata Ibadah & Renungan Harian',
    ctaTo: '/tata-ibadah',
  },
  {
    key: 'diakonia',
    title: 'Dewan Diakonia (Pelayanan Kasih)',
    shortLabel: 'Dewan Diakonia',
    tagline: 'Menghadirkan kasih Kristus yang nyata bagi sesama dalam suka maupun duka.',
    overview:
      'Dewan Diakonia menggerakkan solidaritas jemaat melalui kunjungan pastoral bagi yang sakit atau berduka, dukungan pendidikan anak jemaat, serta pelayanan sosial kemasyarakatan yang transparan dan tepat sasaran.',
    sections: [
      {
        name: 'Seksi Diakoni Sosial',
        focus: 'Penyaluran bantuan sosial bagi keluarga berduka, jemaat kurang mampu, janda/yatim piatu, serta tanggap bencana.',
        schedule: 'Tanggap cepat bersama Sintua Wijk',
      },
      {
        name: 'Seksi Kesehatan & Kunjungan Pastoral',
        focus: 'Kunjungan dan doa penghiburan bagi jemaat yang sakit di rumah maupun rumah sakit, serta penyuluhan kesehatan.',
        schedule: 'Terkoordinasi tiap lingkungan (Wijk)',
      },
      {
        name: 'Seksi Pendidikan & Kemasyarakatan',
        focus: 'Dukungan beasiswa/dorongan belajar pelajar berprestasi dan dialog kerukunan di tengah masyarakat.',
        schedule: 'Program semester & tahunan huria',
      },
    ],
    ctaLabel: 'Hubungi Sekretariat & Layanan Pastoral',
    ctaTo: '/layanan?tab=pelayanan-khusus',
  },
];

function resolveDewanTab(raw: string | null): DewanTabKey {
  if (raw === 'marturia' || raw === 'diakonia' || raw === 'koinonia') {
    return raw;
  }
  return 'koinonia';
}

export function DewanPublicPage() {
  const { options } = usePublicSite();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = resolveDewanTab(searchParams.get('tab'));

  const primaryColor = options.theme_primary_color || '#0f294a';
  const accentColor = options.theme_accent_color || '#d97706';
  const churchProfile = normalizeChurchProfile(options.church_profile);

  const activeSpec = DEWAN_SPECS.find((d) => d.key === activeTab) || DEWAN_SPECS[0];
  const matchedFunc = churchProfile.functionaries.find((fn) =>
    fn.unit.toLowerCase().includes(activeTab)
  );

  usePageSeo({
    title: activeSpec.title,
    description: `${activeSpec.title} di ${options.site_title}: ${activeSpec.tagline}`,
    siteTitle: options.site_title,
  });

  const handleSelectTab = (key: DewanTabKey) => {
    setSearchParams({ tab: key }, { replace: false });
  };

  return (
    <div className="bg-[#f8fafc] min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-7">
        {/* Header & Segmented Tabs */}
        <header className="space-y-4">
          <div>
            <p
              className="text-xs uppercase tracking-[0.12em] font-semibold mb-1.5"
              style={{ color: accentColor }}
            >
              Tri Tugas Panggilan Gereja
            </p>
            <h1 className="heading-page font-display font-bold text-[#0f172a] mb-2 [text-wrap:balance]">
              Dewan Pelayanan Huria
            </h1>
            <p className="text-[15px] sm:text-base text-slate-600 max-w-3xl leading-relaxed">
              Pelayanan {options.site_title} diselenggarakan melalui tiga dewan pelayanan sesuai Aturan &amp; Peraturan HKBP: Koinonia (Persekutuan), Marturia (Kesaksian), dan Diakonia (Pelayanan Kasih).
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Pilih Dewan Pelayanan HKBP"
            className="flex flex-wrap items-center gap-2.5"
          >
            {DEWAN_SPECS.map((spec) => {
              const isActive = spec.key === activeTab;
              const Icon =
                spec.key === 'koinonia'
                  ? Users
                  : spec.key === 'marturia'
                  ? BookOpen
                  : HeartHandshake;
              return (
                <button
                  key={spec.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectTab(spec.key)}
                  style={
                    isActive
                      ? { backgroundColor: primaryColor, borderColor: primaryColor }
                      : undefined
                  }
                  className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg text-[13.5px] sm:text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'text-white shadow-xs'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{spec.title}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Banner Informasi Dewan Aktif */}
        <section className="rounded-xl overflow-hidden border border-slate-200 bg-white shadow-xs">
          <div
            className="px-5 py-5 sm:px-7 sm:py-6 text-white"
            style={{
              background: `linear-gradient(135deg, ${primaryColor} 0%, #0f294a 100%)`,
              borderBottom: `3px solid ${accentColor}`,
            }}
          >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1.5 max-w-3xl">
                <p className="text-xs uppercase tracking-[0.12em] font-semibold text-amber-200">
                  Struktur Dewan HKBP
                </p>
                <h2 className="font-display text-2xl sm:text-[26px] font-bold text-white leading-tight">
                  {activeSpec.title}
                </h2>
                <p className="text-sm sm:text-[15px] text-white/85 leading-relaxed">
                  {activeSpec.tagline}
                </p>
              </div>
              {matchedFunc?.chairperson && (
                <div className="rounded-lg bg-white/10 border border-white/20 px-4 py-2.5 text-xs sm:text-sm shrink-0">
                  <p className="text-white/70">Koordinator / Ketua</p>
                  <p className="font-semibold text-white">{matchedFunc.chairperson}</p>
                </div>
              )}
            </div>
          </div>

          <div className="p-5 sm:p-7 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 space-y-2.5">
                <h3 className="font-display text-lg font-bold text-[#0f172a]">
                  Mandat &amp; Lingkup Pelayanan
                </h3>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  {matchedFunc?.desc || activeSpec.overview}
                </p>
                {matchedFunc?.members && (
                  <p className="text-sm text-slate-600 pt-1">
                    <strong className="text-[#0f172a]">Seksi di Bawah Koordinasi:</strong>{' '}
                    {matchedFunc.members}
                  </p>
                )}
              </div>

              <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-[#f8fafc] p-4 space-y-3">
                <p className="text-xs uppercase tracking-[0.08em] font-semibold text-slate-500">
                  Akses Terkait
                </p>
                <Link
                  to={activeSpec.ctaTo}
                  style={{ backgroundColor: accentColor }}
                  className="inline-flex items-center justify-center gap-2 w-full min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold text-white hover:opacity-90 transition-opacity"
                >
                  <span>{activeSpec.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>
                <Link
                  to="/tentang-kami?tab=fungsionaris"
                  className="inline-flex items-center justify-center w-full min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Lihat Semua Fungsionaris Gereja
                </Link>
              </div>
            </div>

            {/* Daftar Seksi & Program */}
            <div className="pt-5 border-t border-slate-200 space-y-4">
              <h3 className="font-display text-lg font-bold text-[#0f172a]">
                Seksi &amp; Bidang Pelayanan {activeSpec.shortLabel}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeSpec.sections.map((sec, idx) => (
                  <article
                    key={sec.name}
                    className="rounded-xl border border-slate-200 bg-[#f8fafc] p-4 sm:p-5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <p className="text-xs font-mono-num text-slate-500">
                        0{idx + 1}. Bidang Pelayanan
                      </p>
                      <h4
                        className="font-display text-lg font-bold leading-snug"
                        style={{ color: primaryColor }}
                      >
                        {sec.name}
                      </h4>
                      <p className="text-[14.5px] text-slate-600 leading-relaxed">
                        {sec.focus}
                      </p>
                    </div>
                    <p
                      className="pt-2.5 border-t border-slate-200/80 text-xs font-semibold font-mono-num"
                      style={{ color: accentColor }}
                    >
                      {sec.schedule}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
