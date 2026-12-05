import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Calendar, Download, FileText, Music } from 'lucide-react';
import { usePublicSite } from '../../layouts/PublicLayout';
import { usePageSeo } from '../../hooks/usePageSeo';
import { PortalEditButton, usePortalText } from '../../components/PortalSectionHeading';
import { fetchPublicIbadahMinggu, fetchPublishedPosts } from '../../lib/publicData';
import type { IbadahMinggu, PostRecord } from '../../types/cms';

const LITURGI_POKOK_HKBP = [
  { step: '01', name: 'Joujou Tu Parsombaon & Marende', desc: 'Nyanyian pujian pembuka dari Buku Ende (BE).' },
  { step: '02', name: 'Votum – Introitus – Tangiang', desc: 'Pengakuan pertolongan di dalam nama Allah Tri Tunggal.' },
  { step: '03', name: 'Patik Ni Debata & Manopoti Dosa', desc: 'Pembacaan Hukum Taurat, pengakuan dosa, dan janji pengampunan.' },
  { step: '04', name: 'Epistel & Manghatindanghon Haporseaon', desc: 'Pembacaan surat rasuli dan Pengakuan Iman Rasuli.' },
  { step: '05', name: 'Tingting & Tangiang Pangondianon', desc: 'Warta jemaat mingguan dan doa syafaat bagi gereja serta sesama.' },
  { step: '06', name: 'Jamita (Khotbah) & Pelean', desc: 'Pemberitaan Firman Tuhan dan persembahan syukur jemaat.' },
];

export function TataIbadahPublicPage() {
  const { options } = usePublicSite();
  const [ibadahList, setIbadahList] = useState<IbadahMinggu[]>([]);
  const [wartaList, setWartaList] = useState<PostRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const primaryColor = options.theme_primary_color || '#0f294a';
  const accentColor = options.theme_accent_color || '#d97706';

  const headerText = usePortalText('tata_ibadah.header');
  const highlightText = usePortalText('tata_ibadah.highlight_eyebrow');
  const berkasText = usePortalText('tata_ibadah.berkas_section');

  usePageSeo({
    title: headerText.title,
    description: headerText.description,
    siteTitle: options.site_title,
  });

  useEffect(() => {
    Promise.all([
      fetchPublicIbadahMinggu(6),
      fetchPublishedPosts('warta', 8),
    ]).then(([ibadah, warta]) => {
      setIbadahList(ibadah);
      setWartaList(warta);
      setLoading(false);
    });
  }, []);

  const todayWibStr = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }, []);

  const activeService = useMemo(() => {
    const upcoming = ibadahList
      .filter((i) => i.service_date >= todayWibStr)
      .sort((a, b) => a.service_date.localeCompare(b.service_date));
    return upcoming[0] || ibadahList[0] || null;
  }, [ibadahList, todayWibStr]);

  const liturgyDownloads = useMemo(
    () =>
      wartaList.filter((w) => Boolean(((w.meta?.warta_pdf_url as string) || '').trim())),
    [wartaList]
  );

  return (
    <div className="bg-[#f8fafc] min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <p
                className="text-xs uppercase tracking-[0.12em] font-semibold"
                style={{ color: accentColor }}
              >
                {headerText.eyebrow}
              </p>
              <PortalEditButton textKey="tata_ibadah.header" />
            </div>
            <h1 className="heading-page font-display font-bold text-[#0f172a] mb-2">
              {headerText.title}
            </h1>
            <p className="text-[15px] sm:text-base text-slate-600 leading-relaxed">
              {headerText.description}
            </p>
          </div>
          <Link
            to="/warta"
            className="inline-flex items-center justify-center min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 shrink-0 whitespace-nowrap"
          >
            Buka Arsip Warta (Tingting) &rarr;
          </Link>
        </header>

        {/* Ibadah Terdekat / Highlight Minggu */}
        <section className="rounded-xl overflow-hidden border border-slate-200 bg-white shadow-xs">
          <div
            className="px-5 py-5 sm:px-7 sm:py-6 text-white"
            style={{
              background: `linear-gradient(135deg, ${primaryColor} 0%, #0f294a 100%)`,
              borderBottom: `3px solid ${accentColor}`,
            }}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <p className="text-xs uppercase tracking-[0.12em] font-semibold text-amber-200">
                    {highlightText.eyebrow}
                  </p>
                  <PortalEditButton textKey="tata_ibadah.highlight_eyebrow" tone="dark" />
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                  {loading
                    ? 'Memuat informasi ibadah...'
                    : activeService
                    ? activeService.title
                    : 'Kebaktian Minggu Umum HKBP'}
                </h2>
                {activeService && (
                  <p className="text-sm text-white/85 mt-1 font-mono-num">
                    {new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(
                      new Date(`${activeService.service_date}T00:00:00`)
                    )}{' '}
                    &middot; {activeService.service_time.slice(0, 5)} WIB
                    {activeService.liturgical_week ? ` · ${activeService.liturgical_week}` : ''}
                  </p>
                )}
              </div>
              <Link
                to="/jadwal-ibadah/petugas"
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold bg-white/12 border border-white/25 text-white hover:bg-white/20 shrink-0 whitespace-nowrap"
              >
                <Music className="w-4 h-4" aria-hidden="true" />
                <span>Lihat Petugas Ibadah</span>
              </Link>
            </div>
          </div>

          <div className="p-5 sm:p-7 space-y-6">
            {activeService && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-xl border border-slate-200 bg-[#f8fafc] p-4">
                <div>
                  <p className="text-xs text-slate-500">Nats Khotbah / Epistel</p>
                  <p className="font-semibold text-[#0f172a] mt-0.5">
                    {activeService.bible_reading || 'Mengikuti Almanak HKBP'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Tema Minggu</p>
                  <p className="font-semibold text-[#0f172a] mt-0.5">
                    {activeService.theme || activeService.liturgical_week || 'Kesaksian & Persekutuan'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Pelayan Firman &amp; Agenda</p>
                  <p className="font-semibold text-[#0f172a] mt-0.5">
                    {[activeService.preacher, activeService.liturgist].filter(Boolean).join(' · ') || 'Parhalado Ressort'}
                  </p>
                </div>
              </div>
            )}

            {/* Pokok Urutan Tata Ibadah HKBP */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
                <h3 className="font-display text-lg font-bold text-[#0f172a]">
                  Alur Pokok Tata Ibadah Minggu (Agenda HKBP)
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {LITURGI_POKOK_HKBP.map((item) => (
                  <div
                    key={item.step}
                    className="rounded-lg border border-slate-200 p-4 bg-white space-y-1"
                  >
                    <p
                      className="text-xs font-mono-num font-bold"
                      style={{ color: accentColor }}
                    >
                      Tahap {item.step}
                    </p>
                    <h4 className="font-display text-base font-bold text-[#0f172a]">
                      {item.name}
                    </h4>
                    <p className="text-xs sm:text-[13.5px] text-slate-600 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Dokumen Tata Ibadah & Warta PDF */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="heading-section font-display font-bold text-[#0f172a]">
                  {berkasText.title}
                </h2>
                <PortalEditButton textKey="tata_ibadah.berkas_section" />
              </div>
              <p className="text-sm text-slate-600">
                {berkasText.description}
              </p>
            </div>
          </div>

          {loading ? (
            <p className="text-[15px] text-slate-500">Memuat berkas tata ibadah...</p>
          ) : liturgyDownloads.length === 0 ? (
            <div className="surface-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 shrink-0 mt-0.5" style={{ color: primaryColor }} />
                <div>
                  <p className="font-semibold text-[#0f172a]">
                    Daftar nyanyian lengkap tersedia pada Warta Jemaat (Tingting) mingguan.
                  </p>
                  <p className="text-sm text-slate-600">
                    Buka halaman Warta Jemaat Digital untuk membaca tata acara ibadah setiap minggu.
                  </p>
                </div>
              </div>
              <Link
                to="/warta"
                style={{ backgroundColor: primaryColor }}
                className="inline-flex items-center justify-center min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold text-white shrink-0 whitespace-nowrap"
              >
                Buka Warta Jemaat
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {liturgyDownloads.map((item) => {
                const pdfUrl = (item.meta?.warta_pdf_url as string) || '';
                const wartaDate = (item.meta?.warta_date as string) || '';
                return (
                  <article
                    key={item.id}
                    className="surface-card p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <p
                        className="inline-flex items-center gap-1.5 text-xs font-mono-num font-semibold"
                        style={{ color: accentColor }}
                      >
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {wartaDate ||
                            new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(
                              new Date(item.published_at || item.created_at)
                            )}
                        </span>
                      </p>
                      <h3 className="font-display text-lg font-bold text-[#0f172a] leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-sm text-slate-600 line-clamp-2">{item.excerpt}</p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                      <Link
                        to={`/warta/${item.slug}`}
                        className="text-xs font-semibold hover:underline"
                        style={{ color: primaryColor }}
                      >
                        Baca Lengkap
                      </Link>
                      <a
                        href={pdfUrl}
                        style={{ backgroundColor: accentColor }}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-md text-xs font-semibold text-white hover:opacity-90"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Unduh PDF</span>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
