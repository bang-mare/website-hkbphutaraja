import { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, Home, MapPin, User } from 'lucide-react';
import { usePublicSite } from '../../layouts/PublicLayout';
import { usePageSeo } from '../../hooks/usePageSeo';
import {
  fetchPublicIbadahMinggu,
  fetchPublicPhdLingkungan,
  normalizeSeasonalSchedules,
} from '../../lib/publicData';
import type { IbadahMinggu, PhdLingkungan } from '../../types/cms';

function formatSeasonalDate(dateStr: string): string {
  if (!dateStr) return '-';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function SchedulePublicPage() {
  const { options, wijkList } = usePublicSite();
  usePageSeo({
    title: 'Jadwal Ibadah, Kegiatan Musiman & PHD Lingkungan',
    description: `Jadwal ibadah Minggu, kegiatan musiman gereja, dan PHD enam lingkungan (Wijk) ${options.site_title}.`,
    siteTitle: options.site_title,
  });

  const [ibadahList, setIbadahList] = useState<IbadahMinggu[]>([]);
  const [phdList, setPhdList] = useState<PhdLingkungan[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>('all');

  const activeSeasonalGroups = useMemo(
    () => normalizeSeasonalSchedules(options.seasonal_schedules).filter((g) => g.is_active),
    [options.seasonal_schedules]
  );

  const visibleSeasonalGroups = useMemo(() => {
    if (selectedSeasonId === 'all') return activeSeasonalGroups;
    return activeSeasonalGroups.filter((g) => g.id === selectedSeasonId);
  }, [activeSeasonalGroups, selectedSeasonId]);

  useEffect(() => {
    Promise.all([fetchPublicIbadahMinggu(12), fetchPublicPhdLingkungan()]).then(
      ([ibadah, phd]) => {
        setIbadahList(ibadah);
        setPhdList(phd);
        setLoading(false);
      }
    );
  }, []);

  const primaryColor = options.theme_primary_color || '#0f294a';
  const accentColor = options.theme_accent_color || '#d97706';

  return (
    <div className="bg-[#f8fafc]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10 sm:space-y-12">
        <header>
          <p
            className="text-xs uppercase tracking-[0.12em] font-semibold mb-2"
            style={{ color: accentColor }}
          >
            Pelayanan Kebaktian
          </p>
          <h1 className="heading-page font-display font-bold text-[#0f172a] mb-3 [text-wrap:balance]">
            Jadwal Ibadah &amp; Kegiatan Gereja
          </h1>
          <p className="text-[15px] sm:text-base text-slate-600 max-w-2xl leading-relaxed">
            Informasi lengkap jam kebaktian Minggu beserta petugas pelayan ibadah, agenda kegiatan musiman huria, serta jadwal tuan rumah Partangiangan (PHD) di enam lingkungan (Wijk).
          </p>
        </header>

        {/* Kegiatan Musiman (Natal, Paskah, Pesta Huria, dll.) */}
        {activeSeasonalGroups.length > 0 && (
          <section id="kegiatan-musiman" className="space-y-5 scroll-mt-24">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
              <div>
                <p
                  className="text-xs uppercase tracking-[0.12em] font-semibold mb-1"
                  style={{ color: accentColor }}
                >
                  Agenda Khusus &amp; Perayaan Huria
                </p>
                <h2 className="heading-section font-display font-bold text-[#0f172a]">
                  Jadwal Kegiatan Musiman
                </h2>
              </div>

              {activeSeasonalGroups.length > 1 && (
                <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setSelectedSeasonId('all')}
                    className={`px-3 py-1.5 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedSeasonId === 'all'
                        ? 'bg-white text-[#0f172a] shadow-sm'
                        : 'text-slate-700 hover:text-[#0f172a]'
                    }`}
                  >
                    Semua Agenda ({activeSeasonalGroups.length})
                  </button>
                  {activeSeasonalGroups.map((group) => (
                    <button
                      key={group.id}
                      type="button"
                      onClick={() => setSelectedSeasonId(group.id)}
                      className={`px-3 py-1.5 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 max-w-[220px] truncate cursor-pointer ${
                        selectedSeasonId === group.id
                          ? 'bg-white text-[#0f172a] shadow-sm'
                          : 'text-slate-700 hover:text-[#0f172a]'
                      }`}
                    >
                      {group.season_label || group.title}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-6">
              {visibleSeasonalGroups.map((group) => (
                <div key={group.id} className="surface-card overflow-hidden">
                  <div className="p-5 sm:p-6 border-b border-slate-200 bg-white">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
                      {group.season_label && (
                        <>
                          <span className="font-semibold" style={{ color: accentColor }}>
                            {group.season_label}
                          </span>
                          <span aria-hidden="true">&middot;</span>
                        </>
                      )}
                      <span className="font-mono-num">
                        {group.items.length} rangkaian kegiatan
                      </span>
                    </div>
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0f172a]">
                      {group.title}
                    </h3>
                    {group.description && (
                      <p className="text-[15px] text-slate-600 mt-1.5 max-w-3xl leading-relaxed">
                        {group.description}
                      </p>
                    )}
                  </div>

                  {group.items.length === 0 ? (
                    <div className="p-6 text-[15px] text-slate-600">
                      Daftar rincian acara untuk agenda ini akan segera diperbarui oleh majelis gereja.
                    </div>
                  ) : (
                    <>
                      {/* Kartu Ponsel (< 768px) */}
                      <div className="divide-y divide-slate-200 md:hidden">
                        {group.items.map((item) => (
                          <article key={item.id} className="p-4 space-y-2 bg-white">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num">
                              <span className="font-semibold text-[#0f172a]">
                                {formatSeasonalDate(item.date)}
                              </span>
                              <span className="font-semibold" style={{ color: accentColor }}>
                                {item.start_time.slice(0, 5)}
                                {item.end_time ? `–${item.end_time.slice(0, 5)}` : ''} WIB
                              </span>
                            </div>
                            <h4 className="font-display text-lg font-bold text-[#0f172a]">
                              {item.event_name}
                            </h4>
                            <div className="text-sm text-slate-600 space-y-1">
                              {item.location && (
                                <p className="flex items-start gap-1.5">
                                  <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                                  <span>{item.location}</span>
                                </p>
                              )}
                              {item.leader_or_pic && (
                                <p className="flex items-start gap-1.5">
                                  <User className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                                  <span>Pelayan / Panitia: {item.leader_or_pic}</span>
                                </p>
                              )}
                              {item.notes && (
                                <p className="text-slate-600 pt-1">{item.notes}</p>
                              )}
                            </div>
                          </article>
                        ))}
                      </div>

                      {/* Tabel Desktop (>= 768px) */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full border-collapse text-[15px]">
                          <thead>
                            <tr className="border-b border-[#e2e8f0] bg-slate-50 text-left text-slate-700">
                              <th className="p-3.5 font-semibold">Tanggal &amp; Jam</th>
                              <th className="p-3.5 font-semibold">Nama Kegiatan</th>
                              <th className="p-3.5 font-semibold">Tempat / Lokasi</th>
                              <th className="p-3.5 font-semibold">Pelayan / Panitia</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 bg-white">
                            {group.items.map((item) => (
                              <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                                <td className="p-3.5 font-mono-num whitespace-nowrap align-top">
                                  <p className="font-semibold text-[#0f172a]">
                                    {formatSeasonalDate(item.date)}
                                  </p>
                                  <p className="text-xs font-semibold mt-0.5" style={{ color: accentColor }}>
                                    {item.start_time.slice(0, 5)}
                                    {item.end_time ? `–${item.end_time.slice(0, 5)}` : ''} WIB
                                  </p>
                                </td>
                                <td className="p-3.5 align-top">
                                  <p className="font-semibold text-[#0f172a]">{item.event_name}</p>
                                  {item.notes && (
                                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                                      {item.notes}
                                    </p>
                                  )}
                                </td>
                                <td className="p-3.5 text-slate-700 align-top">
                                  {item.location || '-'}
                                </td>
                                <td className="p-3.5 text-slate-700 align-top">
                                  {item.leader_or_pic || '-'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Ibadah Minggu */}
        <section className="space-y-4">
          <h2 className="heading-section font-display font-bold text-[#0f172a]">
            Jadwal Ibadah Minggu
          </h2>
          {loading ? (
            <p className="text-[15px] text-slate-500">Memuat jadwal ibadah...</p>
          ) : ibadahList.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="surface-card p-5">
                <div
                  className="flex items-center gap-2 text-xs font-semibold mb-1.5 font-mono-num"
                  style={{ color: accentColor }}
                >
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>Setiap Minggu &middot; 08.00 WIB</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#0f172a]">
                  Ibadah Minggu Pagi &amp; Sekolah Minggu
                </h3>
                <p className="text-[15px] text-slate-600 mt-1">
                  Gereja Induk {options.site_title}.
                </p>
              </div>
              <div className="surface-card p-5">
                <div
                  className="flex items-center gap-2 text-xs font-semibold mb-1.5 font-mono-num"
                  style={{ color: accentColor }}
                >
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>Setiap Minggu &middot; 10.30 WIB</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#0f172a]">
                  Ibadah Minggu Siang (Utama)
                </h3>
                <p className="text-[15px] text-slate-600 mt-1">
                  Gereja Induk {options.site_title}.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Tampilan Kartu Bertumpuk untuk Ponsel (< 768px) */}
              <div className="grid grid-cols-1 gap-4 md:hidden">
                {ibadahList.map((row) => (
                  <article key={row.id} className="surface-card p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <span className="font-mono-num text-sm font-semibold text-[#0f172a]">
                        {new Intl.DateTimeFormat('id-ID', {
                          dateStyle: 'medium',
                        }).format(new Date(row.service_date))}
                      </span>
                      <span
                        className="font-mono-num text-xs font-bold px-2 py-0.5 rounded bg-amber-50"
                        style={{ color: accentColor }}
                      >
                        {row.service_time.slice(0, 5)} WIB
                      </span>
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#0f172a]">
                        {row.title}
                      </h3>
                      {row.liturgical_week && (
                        <p className="text-xs text-slate-500 mt-0.5">{row.liturgical_week}</p>
                      )}
                    </div>
                    {(row.preacher || row.liturgist) && (
                      <div className="text-[15px] text-slate-700 space-y-0.5">
                        {row.preacher && <p>Khotbah: {row.preacher}</p>}
                        {row.liturgist && (
                          <p className="text-sm text-slate-500">Agenda: {row.liturgist}</p>
                        )}
                      </div>
                    )}
                    {(row.bible_reading || row.theme) && (
                      <div className="pt-2 border-t border-slate-100 text-sm text-slate-600">
                        {row.bible_reading && (
                          <p className="font-semibold text-slate-800">{row.bible_reading}</p>
                        )}
                        {row.theme && <p className="mt-0.5">{row.theme}</p>}
                      </div>
                    )}
                  </article>
                ))}
              </div>

              {/* Tampilan Tabel untuk Tablet & Desktop (>= 768px) */}
              <div className="hidden md:block surface-card overflow-x-auto">
                <table className="w-full border-collapse text-[15px]">
                  <thead>
                    <tr className="border-b border-[#e2e8f0] bg-slate-50 text-left text-slate-700">
                      <th className="p-3.5 font-semibold">Tanggal &amp; Jam</th>
                      <th className="p-3.5 font-semibold">Kebaktian &amp; Minggu Liturgi</th>
                      <th className="p-3.5 font-semibold">Pengkhotbah &amp; Liturgis</th>
                      <th className="p-3.5 font-semibold">Nats / Tema</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ibadahList.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3.5 font-mono-num whitespace-nowrap">
                          <p className="font-semibold text-[#0f172a]">
                            {new Intl.DateTimeFormat('id-ID', {
                              dateStyle: 'medium',
                            }).format(new Date(row.service_date))}
                          </p>
                          <p className="text-xs font-semibold" style={{ color: accentColor }}>
                            {row.service_time.slice(0, 5)} WIB
                          </p>
                        </td>
                        <td className="p-3.5">
                          <p className="font-semibold text-[#0f172a]">{row.title}</p>
                          {row.liturgical_week && (
                            <p className="text-xs text-slate-500">{row.liturgical_week}</p>
                          )}
                        </td>
                        <td className="p-3.5 text-slate-700">
                          {row.preacher && <p>Khotbah: {row.preacher}</p>}
                          {row.liturgist && (
                            <p className="text-xs text-slate-500">Agenda: {row.liturgist}</p>
                          )}
                        </td>
                        <td className="p-3.5 text-slate-600">
                          {row.bible_reading && (
                            <p className="font-medium text-slate-800">{row.bible_reading}</p>
                          )}
                          {row.theme && <p className="text-xs">{row.theme}</p>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        {/* PHD 6 Lingkungan */}
        <section className="space-y-4">
          <div>
            <h2 className="heading-section font-display font-bold text-[#0f172a]">
              Jadwal PHD 6 Lingkungan (Wijk)
            </h2>
            <p className="text-[15px] text-slate-600 mt-1">
              Hari dan jam ibadah tetap setiap minggu; keluarga tuan rumah diperbarui mingguan oleh majelis gereja.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {wijkList.map((w) => {
              const phd = phdList.find((p) => p.wijk_id === w.id);
              return (
                <div key={w.id} className="surface-card p-5 space-y-3 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3
                      className="font-display text-xl font-bold"
                      style={{ color: primaryColor }}
                    >
                      Wijk {w.name}
                    </h3>
                    <span
                      className="text-xs font-semibold font-mono-num"
                      style={{ color: accentColor }}
                    >
                      {phd
                        ? `${phd.day_of_week}, ${phd.service_time.slice(0, 5)} WIB`
                        : 'Rabu, 19.00 WIB'}
                    </span>
                  </div>

                  {phd ? (
                    <div className="space-y-2 text-[15px] text-slate-700 pt-3 border-t border-slate-100">
                      <div className="flex items-start gap-2 min-w-0">
                        <Home className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                        <div className="min-w-0 break-words">
                          <p className="font-semibold text-[#0f172a]">
                            Tuan Rumah: {phd.host_family || 'Menunggu konfirmasi'}
                          </p>
                          {phd.host_address && (
                            <p className="text-sm text-slate-500 mt-0.5">{phd.host_address}</p>
                          )}
                        </div>
                      </div>
                      {phd.next_date && (
                        <div className="flex items-center gap-2 text-sm text-slate-500 font-mono-num">
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Tanggal:{' '}
                            {new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(
                              new Date(phd.next_date)
                            )}
                          </span>
                        </div>
                      )}
                      {phd.leader_name && (
                        <div className="flex items-center gap-2 text-sm text-slate-500">
                          <User className="w-3.5 h-3.5 shrink-0" />
                          <span>Pembawa Renungan: {phd.leader_name}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-[15px] text-slate-500 pt-3 border-t border-slate-100">
                      Jadwal tuan rumah minggu ini akan segera diperbarui oleh sekretariat huria.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
