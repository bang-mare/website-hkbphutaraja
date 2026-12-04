import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Calendar, MapPin, Phone, Search, Users } from 'lucide-react';
import { usePublicSite } from '../../layouts/PublicLayout';
import { usePageSeo } from '../../hooks/usePageSeo';
import { fetchPublicPhdLingkungan } from '../../lib/publicData';
import { createEmptyPublicStats, fetchPublicJemaatStats } from '../../lib/jemaatData';
import type { PhdLingkungan, PublicJemaatStats } from '../../types/cms';

type WijkTabKey = 'wilayah' | 'partangiangan';

function resolveWijkTab(raw: string | null): WijkTabKey {
  return raw === 'partangiangan' ? 'partangiangan' : 'wilayah';
}

function formatShortDate(dateStr: string | null): string {
  if (!dateStr) return '';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function WijkPublicPage() {
  const { options, wijkList } = usePublicSite();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = resolveWijkTab(searchParams.get('tab'));

  const primaryColor = options.theme_primary_color || '#0f294a';
  const accentColor = options.theme_accent_color || '#d97706';

  const [phdList, setPhdList] = useState<PhdLingkungan[]>([]);
  const [stats, setStats] = useState<PublicJemaatStats>(() =>
    createEmptyPublicStats(wijkList)
  );
  const [loading, setLoading] = useState(true);
  const [selectedWijkId, setSelectedWijkId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  usePageSeo({
    title:
      activeTab === 'partangiangan'
        ? 'Jadwal & Informasi Partangiangan Wijk'
        : 'Daftar & Wilayah Wijk (6 Lingkungan)',
    description: `Informasi wilayah 6 lingkungan (Wijk), koordinator sintua, dan jadwal Partangiangan / PHD Wijk ${options.site_title}.`,
    siteTitle: options.site_title,
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetchPublicPhdLingkungan(),
      fetchPublicJemaatStats(wijkList),
    ]).then(([phd, statsRes]) => {
      if (!active) return;
      setPhdList(phd);
      setStats(statsRes.stats);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [wijkList]);

  const filteredWijk = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return wijkList.filter((w) => {
      if (selectedWijkId !== 'all' && w.id !== selectedWijkId) return false;
      if (!q) return true;
      const phd = phdList.find((p) => p.wijk_id === w.id);
      return [
        w.name,
        w.description,
        w.koordinator_name,
        phd?.host_family,
        phd?.host_address,
        phd?.leader_name,
        phd?.topic,
      ]
        .filter((f): f is string => Boolean(f))
        .some((f) => f.toLowerCase().includes(q));
    });
  }, [wijkList, phdList, selectedWijkId, searchQuery]);

  const switchTab = (tab: WijkTabKey) => {
    setSearchParams({ tab }, { replace: false });
  };

  return (
    <div className="bg-[#f8fafc] min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-7">
        {/* Header & KPI Ringkas */}
        <header className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-3xl">
              <p
                className="text-xs uppercase tracking-[0.12em] font-semibold mb-1.5"
                style={{ color: accentColor }}
              >
                Persekutuan Jemaat Lingkungan
              </p>
              <h1 className="heading-page font-display font-bold text-[#0f172a] mb-2 [text-wrap:balance]">
                Lingkungan Pelayanan (6 Wijk)
              </h1>
              <p className="text-[15px] sm:text-base text-slate-600 leading-relaxed">
                Mengenal pembagian enam lingkungan pelayanan ({wijkList.map((w) => w.name).join(', ')}), Koordinator Sintua masing-masing Wijk, serta jadwal Partangiangan / PHD rutin.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs font-mono-num bg-white border border-slate-200 rounded-xl px-4 py-3 shrink-0">
              <div>
                <span className="text-slate-500 block">Jumlah Wijk</span>
                <strong className="text-base font-bold text-[#0f172a]">
                  {wijkList.length} Lingkungan
                </strong>
              </div>
              <span className="h-7 w-px bg-slate-200" aria-hidden="true" />
              <div>
                <span className="text-slate-500 block">Jemaat Aktif</span>
                <strong className="text-base font-bold" style={{ color: primaryColor }}>
                  {stats.total_jiwa.toLocaleString('id-ID')} jiwa
                </strong>
              </div>
              <span className="h-7 w-px bg-slate-200" aria-hidden="true" />
              <div>
                <span className="text-slate-500 block">Kepala Keluarga</span>
                <strong className="text-base font-bold" style={{ color: accentColor }}>
                  {stats.total_kk.toLocaleString('id-ID')} KK
                </strong>
              </div>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Navigasi Modul Wijk"
            className="flex flex-wrap items-center gap-2.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'wilayah'}
              onClick={() => switchTab('wilayah')}
              style={
                activeTab === 'wilayah'
                  ? { backgroundColor: primaryColor, borderColor: primaryColor }
                  : undefined
              }
              className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg text-[13.5px] sm:text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'wilayah'
                  ? 'text-white shadow-xs'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Daftar &amp; Wilayah Wijk (6 Lingkungan)</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'partangiangan'}
              onClick={() => switchTab('partangiangan')}
              style={
                activeTab === 'partangiangan'
                  ? { backgroundColor: primaryColor, borderColor: primaryColor }
                  : undefined
              }
              className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg text-[13.5px] sm:text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'partangiangan'
                  ? 'text-white shadow-xs'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Jadwal &amp; Informasi Partangiangan Wijk</span>
            </button>
          </div>
        </header>

        {/* Filter Bar */}
        <div className="surface-card p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedWijkId('all')}
              style={
                selectedWijkId === 'all'
                  ? { backgroundColor: primaryColor, borderColor: primaryColor }
                  : undefined
              }
              className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                selectedWijkId === 'all'
                  ? 'text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Semua Wijk
            </button>
            {wijkList.map((w) => {
              const active = selectedWijkId === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedWijkId(w.id)}
                  style={
                    active
                      ? { backgroundColor: primaryColor, borderColor: primaryColor }
                      : undefined
                  }
                  className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                    active
                      ? 'text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Wijk {w.name}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari Wijk, Sintua, tuan rumah..."
              aria-label="Cari Wijk atau informasi partangiangan"
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>
        </div>

        {/* TAB 1: DAFTAR & WILAYAH 6 WIJK */}
        {activeTab === 'wilayah' && (
          <section className="space-y-5">
            {filteredWijk.length === 0 ? (
              <div className="surface-card p-6 text-center text-sm text-slate-600">
                Tidak ada lingkungan (Wijk) yang cocok dengan filter pencarian.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredWijk.map((w, idx) => {
                  const wStat = stats.per_wijk.find((s) => s.id === w.id || s.name === w.name);
                  const phd = phdList.find((p) => p.wijk_id === w.id);
                  return (
                    <article
                      key={w.id}
                      className="surface-card p-5 sm:p-6 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono-num text-slate-500">
                            0{idx + 1}. Lingkungan
                          </span>
                          <span
                            className="text-xs font-mono-num font-bold"
                            style={{ color: accentColor }}
                          >
                            {wStat ? `${wStat.kk} KK · ${wStat.jiwa} Jiwa` : 'Aktif'}
                          </span>
                        </div>

                        <div>
                          <h2
                            className="font-display text-xl font-bold leading-snug"
                            style={{ color: primaryColor }}
                          >
                            Wijk {w.name}
                          </h2>
                          <p className="text-[14.5px] text-slate-600 leading-relaxed mt-1">
                            {w.description || `Wilayah pelayanan Lingkungan (Wijk) ${w.name} ${options.site_title}.`}
                          </p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 space-y-2.5 text-sm">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs text-slate-500">Koordinator Sintua</p>
                            <p className="font-semibold text-[#0f172a]">
                              {w.koordinator_name || 'Majelis Sintua Wijk'}
                            </p>
                          </div>
                          {w.koordinator_phone && (
                            <a
                              href={`tel:${w.koordinator_phone.replace(/[^+\d]/g, '')}`}
                              className="inline-flex items-center gap-1 text-xs font-mono-num font-semibold hover:underline shrink-0 pt-1"
                              style={{ color: primaryColor }}
                            >
                              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{w.koordinator_phone}</span>
                            </a>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                          <span className="font-mono-num text-slate-600">
                            PHD:{' '}
                            {phd
                              ? `${phd.day_of_week}, ${phd.service_time.slice(0, 5)} WIB`
                              : 'Rabu, 19.00 WIB'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedWijkId(w.id);
                              switchTab('partangiangan');
                            }}
                            className="font-semibold hover:underline cursor-pointer"
                            style={{ color: accentColor }}
                          >
                            Info Partangiangan &rarr;
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <div className="surface-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Users className="w-5 h-5 shrink-0 mt-0.5" style={{ color: primaryColor }} />
                <div>
                  <h3 className="font-display text-base font-bold text-[#0f172a]">
                    Perubahan Alamat atau Data Keluarga di Wijk?
                  </h3>
                  <p className="text-sm text-slate-600">
                    Ajukan pembaruan data jemaat atau pindah lingkungan secara daring untuk diverifikasi Sintua Wijk Anda.
                  </p>
                </div>
              </div>
              <Link
                to="/data-jemaat?tab=permohonan"
                style={{ backgroundColor: primaryColor }}
                className="inline-flex items-center justify-center min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold text-white hover:opacity-90 transition-opacity shrink-0 whitespace-nowrap"
              >
                Usulan Perubahan Data
              </Link>
            </div>
          </section>
        )}

        {/* TAB 2: JADWAL & INFORMASI PARTANGIANGAN WIJK */}
        {activeTab === 'partangiangan' && (
          <section className="space-y-5">
            {loading ? (
              <p className="text-[15px] text-slate-500">Memuat jadwal Partangiangan Wijk...</p>
            ) : filteredWijk.length === 0 ? (
              <div className="surface-card p-6 text-center text-sm text-slate-600">
                Tidak ada jadwal Partangiangan yang cocok dengan filter pencarian.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredWijk.map((w, idx) => {
                  const phd = phdList.find((p) => p.wijk_id === w.id);
                  const nextDateText = phd?.next_date ? formatShortDate(phd.next_date) : '';
                  return (
                    <article
                      key={w.id}
                      className="rounded-xl overflow-hidden border border-slate-200 bg-white shadow-xs flex flex-col justify-between"
                    >
                      <div
                        className="px-5 py-3.5 text-white flex items-center justify-between gap-3"
                        style={{
                          background: `linear-gradient(125deg, ${primaryColor} 0%, #0f294a 100%)`,
                          borderBottom: `2px solid ${accentColor}`,
                        }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono-num text-xs font-bold text-amber-200">
                            0{idx + 1}.
                          </span>
                          <h2 className="font-display text-lg font-bold text-white truncate">
                            Partangiangan Wijk {w.name}
                          </h2>
                        </div>
                        <span className="text-xs font-mono-num font-semibold text-amber-200 shrink-0 whitespace-nowrap">
                          {phd
                            ? `${phd.day_of_week}, ${phd.service_time.slice(0, 5)} WIB`
                            : 'Rabu, 19.00 WIB'}
                        </span>
                      </div>

                      <div className="p-5 space-y-3 text-sm">
                        {phd ? (
                          <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <p className="text-xs text-slate-500">Keluarga Tuan Rumah</p>
                                <p className="font-semibold text-[#0f172a] text-[15px]">
                                  {phd.host_family || 'Menunggu konfirmasi tuan rumah'}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-slate-500">Pelaksanaan Berikutnya</p>
                                <p className="font-semibold text-[#0f172a] font-mono-num">
                                  {nextDateText || `${phd.day_of_week} ini`}
                                </p>
                              </div>
                            </div>

                            {phd.host_address && (
                              <p className="text-slate-600 flex items-start gap-2">
                                <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" />
                                <span>{phd.host_address}</span>
                              </p>
                            )}

                            <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                              <p>
                                Pemimpin Ibadah:{' '}
                                <strong className="text-[#0f172a]">
                                  {phd.leader_name || w.koordinator_name || 'Sintua Wijk'}
                                </strong>
                              </p>
                              {phd.topic && (
                                <p>
                                  Topik / Bahan:{' '}
                                  <strong className="text-[#0f172a]">{phd.topic}</strong>
                                </p>
                              )}
                            </div>

                            {phd.notes && (
                              <p className="text-xs text-slate-500 italic">{phd.notes}</p>
                            )}
                          </>
                        ) : (
                          <div className="space-y-1.5 text-slate-600">
                            <p className="font-medium text-[#0f172a]">
                              Jadwal tuan rumah minggu berjalan menunggu pembaruan sekretariat.
                            </p>
                            <p className="text-xs">
                              Koordinator Sintua: {w.koordinator_name || 'Majelis Wijk'}{' '}
                              {w.koordinator_phone ? `(${w.koordinator_phone})` : ''}
                            </p>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
