import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, HeartHandshake, Users } from 'lucide-react';
import { usePublicSite } from '../../layouts/PublicLayout';
import { usePageSeo } from '../../hooks/usePageSeo';
import { PortalEditButton, usePortalText } from '../../components/PortalSectionHeading';
import { normalizeChurchProfile } from '../../lib/publicData';

export type DewanPageMode = 'overview' | 'koinonia' | 'marturia' | 'diakonia';
type DewanTabKey = 'koinonia' | 'marturia' | 'diakonia';

interface DewanSpec {
  key: DewanTabKey;
  route: string;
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
    route: '/dewan/koinonia',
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
    ctaTo: '/jadwal-ibadah/kegiatan-rutin',
  },
  {
    key: 'marturia',
    route: '/dewan/marturia',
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
    route: '/dewan/diakonia',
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
    ctaLabel: 'Buka Laman Pelayanan Khusus Pastoral',
    ctaTo: '/layanan/pelayanan-khusus',
  },
];

export function DewanPublicPage({ mode = 'overview' }: { mode?: DewanPageMode }) {
  const { options } = usePublicSite();
  const [searchParams] = useSearchParams();
  const legacyTab = searchParams.get('tab');

  const primaryColor = options.theme_primary_color || '#0f294a';
  const accentColor = options.theme_accent_color || '#d97706';
  const churchProfile = normalizeChurchProfile(options.church_profile);

  const activeSpec =
    mode === 'overview'
      ? null
      : DEWAN_SPECS.find((d) => d.key === mode) || DEWAN_SPECS[0];

  const overviewText = usePortalText('dewan.overview_header');
  const detailTextKey = activeSpec
    ? activeSpec.key === 'koinonia'
      ? 'dewan.koinonia_header'
      : activeSpec.key === 'marturia'
      ? 'dewan.marturia_header'
      : 'dewan.diakonia_header'
    : 'dewan.overview_header';
  const detailText = usePortalText(detailTextKey);
  const mandatText = usePortalText('dewan.mandat_eyebrow');

  usePageSeo({
    title: activeSpec ? detailText.title : overviewText.title,
    description: activeSpec ? detailText.description : overviewText.description,
    siteTitle: options.site_title,
  });

  if (
    mode === 'overview' &&
    (legacyTab === 'koinonia' || legacyTab === 'marturia' || legacyTab === 'diakonia')
  ) {
    return <Navigate to={`/dewan/${legacyTab}`} replace />;
  }

  // Halaman Induk Direktori Ketiga Dewan (/dewan)
  if (!activeSpec) {
    return (
      <div className="bg-[#f8fafc] min-h-[70vh]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
          <header className="max-w-3xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <p
                className="text-xs uppercase tracking-[0.12em] font-semibold"
                style={{ color: accentColor }}
              >
                {overviewText.eyebrow}
              </p>
              <PortalEditButton textKey="dewan.overview_header" />
            </div>
            <h1 className="heading-page font-display font-bold text-[#0f172a] [text-wrap:balance]">
              {overviewText.title}
            </h1>
            <p className="text-[15px] sm:text-base text-slate-600 leading-relaxed">
              {overviewText.description}
            </p>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {DEWAN_SPECS.map((spec) => {
              const Icon =
                spec.key === 'koinonia'
                  ? Users
                  : spec.key === 'marturia'
                  ? BookOpen
                  : HeartHandshake;
              const matchedFunc = churchProfile.functionaries.find((fn) =>
                fn.unit.toLowerCase().includes(spec.key)
              );

              return (
                <article
                  key={spec.key}
                  className="rounded-xl overflow-hidden border border-slate-200 bg-white shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div
                      className="px-5 py-4 text-white flex items-center gap-3"
                      style={{
                        background: `linear-gradient(135deg, ${primaryColor} 0%, #0f294a 100%)`,
                        borderBottom: `3px solid ${accentColor}`,
                      }}
                    >
                      <Icon className="w-5 h-5 text-amber-200 shrink-0" aria-hidden="true" />
                      <h2 className="font-display text-lg font-bold text-white leading-snug">
                        {spec.title}
                      </h2>
                    </div>

                    <div className="p-5 space-y-3">
                      <p className="text-sm font-medium text-[#0f172a] leading-snug">
                        {spec.tagline}
                      </p>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {matchedFunc?.desc || spec.overview}
                      </p>
                      {matchedFunc?.chairperson && (
                        <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                          Koordinator: <strong className="text-[#0f172a]">{matchedFunc.chairperson}</strong>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="px-5 pb-5">
                    <Link
                      to={spec.route}
                      style={{ backgroundColor: primaryColor }}
                      className="inline-flex items-center justify-center gap-2 w-full min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold text-white hover:opacity-90 transition-opacity"
                    >
                      <span>Buka Laman {spec.shortLabel}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Halaman Tersendiri untuk Tiap Dewan (/dewan/koinonia, /dewan/marturia, /dewan/diakonia)
  const matchedFunc = churchProfile.functionaries.find((fn) =>
    fn.unit.toLowerCase().includes(activeSpec.key)
  );
  const siblingDewan = DEWAN_SPECS.filter((d) => d.key !== activeSpec.key);

  return (
    <div className="bg-[#f8fafc] min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-7">
        <div className="space-y-3">
          <Link
            to="/dewan"
            className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
            style={{ color: primaryColor }}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Semua Dewan Pelayanan</span>
          </Link>

          <header>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <p
                className="text-xs uppercase tracking-[0.12em] font-semibold"
                style={{ color: accentColor }}
              >
                {detailText.eyebrow}
              </p>
              <PortalEditButton textKey={detailTextKey} />
            </div>
            <h1 className="heading-page font-display font-bold text-[#0f172a] mb-2 [text-wrap:balance]">
              {detailText.title}
            </h1>
            <p className="text-[15px] sm:text-base text-slate-600 max-w-3xl leading-relaxed">
              {detailText.description}
            </p>
          </header>
        </div>

        {/* Kartu Utama Dewan */}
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
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs uppercase tracking-[0.12em] font-semibold text-amber-200">
                    {mandatText.eyebrow}
                  </p>
                  <PortalEditButton textKey="dewan.mandat_eyebrow" tone="dark" />
                </div>
                <h2 className="font-display text-2xl sm:text-[26px] font-bold text-white leading-tight">
                  Mandat &amp; Lingkup Pelayanan {activeSpec.shortLabel}
                </h2>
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

        {/* Tautan Dewan Lainnya */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {siblingDewan.map((other) => (
            <Link
              key={other.key}
              to={other.route}
              className="surface-card p-4 flex items-center justify-between gap-3 hover:border-[#d97706] transition-colors group"
            >
              <div>
                <p className="text-xs text-slate-500">Dewan Pelayanan Lainnya</p>
                <p className="font-display font-bold text-[#0f172a] group-hover:underline">
                  {other.title}
                </p>
              </div>
              <ArrowRight className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-[#0f294a]" aria-hidden="true" />
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
