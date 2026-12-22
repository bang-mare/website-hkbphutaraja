import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Calendar, ChevronDown, ChevronUp, Clock, Download, ExternalLink, Globe, MapPin, Monitor, Music, Search, Smartphone, Users } from 'lucide-react';
import { usePublicSite } from '../../layouts/PublicLayout';
import { usePageSeo } from '../../hooks/usePageSeo';
import { PortalEditButton, usePortalText } from '../../components/PortalSectionHeading';
import {
  fetchPublicIbadahMinggu,
  fetchPublicPhdLingkungan,
  getDirectDownloadLinkProps,
  mergeHotlinkAndSeasonalEvents,
  normalizeFeaturedHotlink,
  normalizeSeasonalSchedules,
} from '../../lib/publicData';
import type { IbadahMinggu, PhdLingkungan } from '../../types/cms';

const BULAN_SINGKAT = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MEI',
  'JUN',
  'JUL',
  'AGU',
  'SEP',
  'OKT',
  'NOV',
  'DES',
];

function parseDateParts(dateStr: string): {
  dayNum: string;
  monthShort: string;
  weekday: string;
  year: string;
  fullLabel: string;
} {
  if (!dateStr) {
    return { dayNum: '--', monthShort: '---', weekday: '-', year: '', fullLabel: '-' };
  }
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { dayNum: '--', monthShort: '---', weekday: dateStr, year: '', fullLabel: dateStr };
  }
  return {
    dayNum: String(parsed.getDate()).padStart(2, '0'),
    monthShort: BULAN_SINGKAT[parsed.getMonth()] || '---',
    weekday: new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(parsed),
    year: String(parsed.getFullYear()),
    fullLabel: new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(parsed),
  };
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = String(hex || '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

function mixHex(hexA: string, hexB: string, ratioB: number): string {
  const a = parseHexRgb(hexA) || [15, 41, 74];
  const b = parseHexRgb(hexB) || [217, 119, 6];
  const t = Math.max(0, Math.min(1, ratioB));
  const r = Math.round(a[0] * (1 - t) + b[0] * t);
  const g = Math.round(a[1] * (1 - t) + b[1] * t);
  const bl = Math.round(a[2] * (1 - t) + b[2] * t);
  return `#${[r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function getRelativeLuminance(hex: string): number {
  const rgb = parseHexRgb(hex);
  if (!rgb) return 0.1;
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const COMPACT_ROW_LIMIT = 6;

export type IbadahPageMode = 'overview' | 'minggu' | 'petugas' | 'kegiatan-rutin';

export function SchedulePublicPage({ mode = 'overview' }: { mode?: IbadahPageMode }) {
  const { options, wijkList } = usePublicSite();
  const [searchParams] = useSearchParams();
  const legacyBagian = searchParams.get('bagian');

  const headerTextKey =
    mode === 'minggu'
      ? 'ibadah.minggu_header'
      : mode === 'petugas'
      ? 'ibadah.petugas_header'
      : mode === 'kegiatan-rutin'
      ? 'ibadah.rutin_header'
      : 'ibadah.overview_header';

  const pageMeta = usePortalText(headerTextKey);
  const seasonalSectionText = usePortalText('ibadah.seasonal_section');
  const mingguSectionText = usePortalText('ibadah.minggu_section');
  const petugasSectionText = usePortalText('ibadah.petugas_section');
  const rutinSectionText = usePortalText('ibadah.rutin_section');
  const phdSectionText = usePortalText('ibadah.phd_section');

  usePageSeo({
    title: pageMeta.title,
    description: pageMeta.description,
    siteTitle: options.site_title,
  });

  const [ibadahList, setIbadahList] = useState<IbadahMinggu[]>([]);
  const [phdList, setPhdList] = useState<PhdLingkungan[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>('all');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [groupFilters, setGroupFilters] = useState<Record<string, string>>({});

  const activeSeasonalGroups = useMemo(
    () => normalizeSeasonalSchedules(options.seasonal_schedules).filter((g) => g.is_active),
    [options.seasonal_schedules]
  );

  const hotlinkConfig = useMemo(
    () => normalizeFeaturedHotlink(options.featured_hotlink),
    [options.featured_hotlink]
  );

  const mergedEventResources = useMemo(
    () => mergeHotlinkAndSeasonalEvents(hotlinkConfig, activeSeasonalGroups),
    [hotlinkConfig, activeSeasonalGroups]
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

  const todayWibStr = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }, []);

  const rawPrimary = options.theme_primary_color || '#0f294a';
  const rawAccent = options.theme_accent_color || '#d97706';
  const primaryColor = parseHexRgb(rawPrimary) ? rawPrimary : '#0f294a';
  const accentColor = parseHexRgb(rawAccent) ? rawAccent : '#d97706';

  // Turunan warna tema untuk tabel modern berwarna & kontras tinggi
  const isPrimaryDark = getRelativeLuminance(primaryColor) < 0.36;
  const headerDarkBg = isPrimaryDark
    ? mixHex(primaryColor, '#050d1a', 0.35)
    : mixHex('#0f294a', primaryColor, 0.2);
  const tableHeadBg = isPrimaryDark ? primaryColor : '#0f294a';
  const headerGoldTint = mixHex(accentColor, '#fde68a', 0.45);
  const rowZebraTint = mixHex(primaryColor, '#ffffff', 0.97);
  const rowHighlightTint = mixHex(accentColor, '#ffffff', 0.92);
  const dateTileTintBg = mixHex(primaryColor, '#ffffff', 0.90);
  const dateTileTintBorder = mixHex(primaryColor, '#ffffff', 0.74);

  const nextIbadahId = useMemo(() => {
    const upcoming = ibadahList
      .filter((i) => i.service_date >= todayWibStr)
      .sort((a, b) => a.service_date.localeCompare(b.service_date));
    return upcoming[0]?.id || null;
  }, [ibadahList, todayWibStr]);

  if (
    mode === 'overview' &&
    (legacyBagian === 'minggu' || legacyBagian === 'petugas' || legacyBagian === 'kegiatan-rutin')
  ) {
    return <Navigate to={`/jadwal-ibadah/${legacyBagian}`} replace />;
  }

  const showMinggu = mode === 'overview' || mode === 'minggu';
  const showPetugas = mode === 'overview' || mode === 'petugas';
  const showRutin = mode === 'overview' || mode === 'kegiatan-rutin';

  return (
    <div className="bg-[#f8fafc] min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 sm:space-y-10">
        <header className="space-y-4">
          {mode !== 'overview' && (
            <Link
              to="/jadwal-ibadah"
              className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
              style={{ color: primaryColor }}
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Semua Jadwal Ibadah</span>
            </Link>
          )}

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <p
                  className="text-xs uppercase tracking-[0.12em] font-semibold"
                  style={{ color: accentColor }}
                >
                  {pageMeta.eyebrow}
                </p>
                <PortalEditButton textKey={headerTextKey} />
              </div>
              <h1 className="heading-page font-display font-bold text-[#0f172a] mb-2 [text-wrap:balance]">
                {pageMeta.title}
              </h1>
              <p className="text-[15px] text-slate-600 leading-relaxed">
                {pageMeta.description}
              </p>
            </div>

            {mode === 'minggu' && (
              <Link
                to="/jadwal-ibadah/petugas"
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 shrink-0 whitespace-nowrap"
              >
                <span>Lihat Petugas Ibadah</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
            )}
            {mode === 'petugas' && (
              <Link
                to="/jadwal-ibadah/minggu"
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 shrink-0 whitespace-nowrap"
              >
                <span>Lihat Jadwal Ibadah Minggu</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
            )}
            {mode === 'kegiatan-rutin' && (
              <Link
                to="/wijk/partangiangan"
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 shrink-0 whitespace-nowrap"
              >
                <span>Detail Partangiangan Wijk</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
            )}
          </div>

          {mode === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              <Link
                to="/jadwal-ibadah/minggu"
                className="surface-card p-4 flex items-center justify-between gap-3 hover:border-[#d97706] transition-colors group"
              >
                <div>
                  <p className="font-display font-bold text-[#0f172a] group-hover:underline">
                    Jadwal Ibadah Minggu
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Jam kebaktian, nats khotbah &amp; agenda musiman
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-[#0f294a]" aria-hidden="true" />
              </Link>

              <Link
                to="/jadwal-ibadah/petugas"
                className="surface-card p-4 flex items-center justify-between gap-3 hover:border-[#d97706] transition-colors group"
              >
                <div>
                  <p className="font-display font-bold text-[#0f172a] group-hover:underline">
                    Jadwal Petugas / Pelayan Ibadah
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Parjamita, Paragenda, Organis &amp; Song Leader
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-[#0f294a]" aria-hidden="true" />
              </Link>

              <Link
                to="/jadwal-ibadah/kegiatan-rutin"
                className="surface-card p-4 flex items-center justify-between gap-3 hover:border-[#d97706] transition-colors group"
              >
                <div>
                  <p className="font-display font-bold text-[#0f172a] group-hover:underline">
                    Kegiatan Rutin Gereja
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Sermon Parhalado, Katekisasi Sidi &amp; PHD 6 Wijk
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-[#0f294a]" aria-hidden="true" />
              </Link>
            </div>
          )}
        </header>

        {/* Kegiatan Musiman (Natal, Paskah, Pesta Huria, dll.) */}
        {showMinggu &&
          (activeSeasonalGroups.length > 0 ||
            mergedEventResources.standaloneHotlinkEvents.length > 0) && (
          <section id="kegiatan-musiman" className="space-y-4 scroll-mt-24">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <p
                    className="text-xs uppercase tracking-[0.12em] font-semibold"
                    style={{ color: accentColor }}
                  >
                    {seasonalSectionText.eyebrow}
                  </p>
                  <PortalEditButton textKey="ibadah.seasonal_section" />
                </div>
                <h2 className="heading-section font-display font-bold text-[#0f172a]">
                  {seasonalSectionText.title}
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

            <div className="space-y-5">
              {visibleSeasonalGroups.map((group) => {
                const query = (groupFilters[group.id] || '').trim().toLowerCase();
                const isExpanded = Boolean(expandedGroups[group.id]);

                const filteredItems = query
                  ? group.items.filter((it) =>
                      [it.event_name, it.location, it.leader_or_pic, it.notes]
                        .filter((field): field is string => Boolean(field))
                        .some((field) => field.toLowerCase().includes(query))
                    )
                  : group.items;

                const upcomingOnly = filteredItems.filter(
                  (it) => !it.date || it.date >= todayWibStr
                );
                const nextEventId = upcomingOnly[0]?.id || null;

                // Secara default tampilkan ringkas (6 baris mulai agenda terdekat) agar halaman tidak terlalu panjang
                const hasMoreThanCompact = filteredItems.length > COMPACT_ROW_LIMIT;
                const displayedItems =
                  isExpanded || query || !hasMoreThanCompact
                    ? filteredItems
                    : upcomingOnly.length > 0
                    ? upcomingOnly.slice(0, COMPACT_ROW_LIMIT)
                    : filteredItems.slice(0, COMPACT_ROW_LIMIT);

                return (
                  <div
                    key={group.id}
                    className="rounded-xl overflow-hidden border bg-white shadow-xs"
                    style={{ borderColor: dateTileTintBorder }}
                  >
                    {/* Header Kartu Berwarna Tema */}
                    <div
                      className="px-4 py-4 sm:px-5 sm:py-4 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                      style={{
                        background: `linear-gradient(125deg, ${headerDarkBg} 0%, ${tableHeadBg} 72%, ${mixHex(
                          tableHeadBg,
                          accentColor,
                          0.18
                        )} 100%)`,
                      }}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs mb-1">
                          {group.season_label && (
                            <>
                              <span
                                className="font-semibold tracking-[0.04em]"
                                style={{ color: headerGoldTint }}
                              >
                                {group.season_label}
                              </span>
                              <span aria-hidden="true" className="text-white/40">
                                &middot;
                              </span>
                            </>
                          )}
                          <span className="font-mono-num text-white/80">
                            {group.items.length} rangkaian kegiatan
                          </span>
                        </div>
                        <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                          {group.title}
                        </h3>
                        {group.description && (
                          <p className="text-[13.5px] text-white/80 mt-1 max-w-3xl leading-snug line-clamp-2">
                            {group.description}
                          </p>
                        )}
                      </div>

                      {group.items.length > COMPACT_ROW_LIMIT && (
                        <div className="flex items-center gap-2 shrink-0 w-full lg:w-auto">
                          <div className="relative flex-1 lg:w-56">
                            <Search
                              className="w-3.5 h-3.5 text-white/65 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                              aria-hidden="true"
                            />
                            <input
                              type="search"
                              value={groupFilters[group.id] || ''}
                              onChange={(e) =>
                                setGroupFilters((prev) => ({
                                  ...prev,
                                  [group.id]: e.target.value,
                                }))
                              }
                              placeholder="Cari kegiatan / lokasi..."
                              aria-label={`Cari kegiatan pada ${group.title}`}
                              className="w-full min-h-[38px] pl-8 pr-3 py-1.5 rounded-lg text-xs text-white placeholder:text-white/60 bg-white/12 border border-white/25 focus:outline-none focus:bg-white/18"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {group.items.length === 0 ? (
                      <div className="p-5 text-[15px] text-slate-600">
                        Daftar rincian acara untuk agenda ini akan segera diperbarui oleh majelis gereja.
                      </div>
                    ) : displayedItems.length === 0 ? (
                      <div className="p-5 text-sm text-slate-600 flex items-center justify-between gap-3">
                        <span>Tidak ada kegiatan yang cocok dengan pencarian &ldquo;{groupFilters[group.id]}&rdquo;.</span>
                        <button
                          type="button"
                          onClick={() =>
                            setGroupFilters((prev) => ({ ...prev, [group.id]: '' }))
                          }
                          className="text-xs font-semibold hover:underline cursor-pointer shrink-0"
                          style={{ color: primaryColor }}
                        >
                          Reset pencarian
                        </button>
                      </div>
                    ) : (
                      <>
                        {/* Tampilan Ponsel Padat (< 768px) */}
                        <div
                          className={`divide-y divide-slate-100 md:hidden ${
                            isExpanded ? 'max-h-[460px] overflow-y-auto' : ''
                          }`}
                        >
                          {displayedItems.map((item, idx) => {
                            const dp = parseDateParts(item.date);
                            const isPast = Boolean(item.date && item.date < todayWibStr);
                            const isNext = item.id === nextEventId;
                            return (
                              <article
                                key={item.id}
                                className="px-3.5 py-2.5 flex items-start gap-3 transition-colors"
                                style={{
                                  backgroundColor: isNext
                                    ? rowHighlightTint
                                    : idx % 2 === 1
                                    ? rowZebraTint
                                    : '#ffffff',
                                  opacity: isPast ? 0.72 : 1,
                                }}
                              >
                                <div
                                  className="w-11 h-11 rounded-lg flex flex-col items-center justify-center shrink-0 border"
                                  style={
                                    isNext
                                      ? {
                                          backgroundColor: accentColor,
                                          borderColor: accentColor,
                                          color: '#ffffff',
                                        }
                                      : isPast
                                      ? {
                                          backgroundColor: '#f1f5f9',
                                          borderColor: '#cbd5e1',
                                          color: '#64748b',
                                        }
                                      : {
                                          backgroundColor: dateTileTintBg,
                                          borderColor: dateTileTintBorder,
                                          color: primaryColor,
                                        }
                                  }
                                >
                                  <span className="font-mono-num text-sm font-bold leading-none">
                                    {dp.dayNum}
                                  </span>
                                  <span className="text-[9.5px] font-bold tracking-[0.06em] mt-0.5 leading-none">
                                    {dp.monthShort}
                                  </span>
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] font-mono-num">
                                    <span className="font-semibold text-slate-700 capitalize">
                                      {dp.weekday}
                                    </span>
                                    <span aria-hidden="true" className="text-slate-400">
                                      &middot;
                                    </span>
                                    <span
                                      className="font-bold"
                                      style={{ color: accentColor }}
                                    >
                                      {item.start_time.slice(0, 5)}
                                      {item.end_time ? `–${item.end_time.slice(0, 5)}` : ''} WIB
                                    </span>
                                    {isNext && (
                                      <>
                                        <span aria-hidden="true" className="text-slate-400">
                                          &middot;
                                        </span>
                                        <span
                                          className="font-sans font-bold"
                                          style={{ color: accentColor }}
                                        >
                                          Terdekat
                                        </span>
                                      </>
                                    )}
                                  </div>
                                  <h4 className="font-semibold text-[14.5px] text-[#0f172a] leading-snug mt-0.5">
                                    {item.event_name}
                                  </h4>
                                  <p className="text-xs text-slate-600 mt-0.5 truncate">
                                    {[item.location, item.leader_or_pic].filter(Boolean).join(' · ')}
                                  </p>
                                  {item.notes && (
                                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                                      {item.notes}
                                    </p>
                                  )}
                                  {(() => {
                                    const links = mergedEventResources.getLinksForSeasonalItem(item);
                                    const mProps = getDirectDownloadLinkProps(links.mobileUrl);
                                    const dProps = getDirectDownloadLinkProps(links.desktopUrl);
                                    const oUrl = links.onlineUrl;
                                    if (!mProps && !dProps && !oUrl) return null;
                                    const isInternalOnline =
                                      oUrl.startsWith('/') && !oUrl.startsWith('/api/');
                                    return (
                                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                        {mProps && (
                                          <a
                                            href={mProps.href}
                                            target={mProps.target}
                                            rel={mProps.rel}
                                            download={mProps.download}
                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold text-white transition-opacity hover:opacity-90"
                                            style={{ backgroundColor: primaryColor }}
                                          >
                                            <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                            <span>Versi Mobile</span>
                                            <Download className="w-3 h-3 shrink-0" aria-hidden="true" />
                                          </a>
                                        )}
                                        {dProps && (
                                          <a
                                            href={dProps.href}
                                            target={dProps.target}
                                            rel={dProps.rel}
                                            download={dProps.download}
                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11.5px] font-semibold transition-colors hover:bg-amber-50"
                                            style={{
                                              borderColor: dateTileTintBorder,
                                              color: primaryColor,
                                              backgroundColor: '#ffffff',
                                            }}
                                          >
                                            <Monitor className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} aria-hidden="true" />
                                            <span>Versi Desktop</span>
                                            <Download className="w-3 h-3 shrink-0" style={{ color: accentColor }} aria-hidden="true" />
                                          </a>
                                        )}
                                        {oUrl &&
                                          (isInternalOnline ? (
                                            <Link
                                              to={oUrl}
                                              className="btn-gold inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold transition-all hover:brightness-95"
                                              style={{ backgroundColor: accentColor, borderColor: accentColor }}
                                            >
                                              <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                              <span>Tertib Acara Online</span>
                                            </Link>
                                          ) : (
                                            <a
                                              href={oUrl}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="btn-gold inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold transition-all hover:brightness-95"
                                              style={{ backgroundColor: accentColor, borderColor: accentColor }}
                                            >
                                              <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                              <span>Tertib Acara Online</span>
                                              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                                            </a>
                                          ))}
                                      </div>
                                    );
                                  })()}
                                </div>
                              </article>
                            );
                          })}
                        </div>

                        {/* Tabel Modern Berwarna Desktop (>= 768px) */}
                        <div
                          className={`hidden md:block overflow-x-auto ${
                            isExpanded ? 'max-h-[440px] overflow-y-auto' : ''
                          }`}
                        >
                          <table className="w-full border-collapse text-[14px]">
                            <thead className={isExpanded ? 'sticky top-0 z-10' : undefined}>
                              <tr
                                className="text-left text-white border-b-2"
                                style={{
                                  backgroundColor: tableHeadBg,
                                  borderBottomColor: accentColor,
                                }}
                              >
                                <th className="py-2.5 px-3.5 text-[11px] uppercase tracking-[0.08em] font-semibold whitespace-nowrap">
                                  Tanggal &amp; Jam
                                </th>
                                <th className="py-2.5 px-3.5 text-[11px] uppercase tracking-[0.08em] font-semibold">
                                  Nama Kegiatan
                                </th>
                                <th className="py-2.5 px-3.5 text-[11px] uppercase tracking-[0.08em] font-semibold whitespace-nowrap">
                                  Tempat / Lokasi
                                </th>
                                <th className="py-2.5 px-3.5 text-[11px] uppercase tracking-[0.08em] font-semibold">
                                  Pelayan / Panitia
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {displayedItems.map((item, idx) => {
                                const dp = parseDateParts(item.date);
                                const isPast = Boolean(item.date && item.date < todayWibStr);
                                const isNext = item.id === nextEventId;
                                return (
                                  <tr
                                    key={item.id}
                                    className="transition-colors hover:bg-amber-50/45"
                                    style={{
                                      backgroundColor: isNext
                                        ? rowHighlightTint
                                        : idx % 2 === 1
                                        ? rowZebraTint
                                        : '#ffffff',
                                      opacity: isPast ? 0.72 : 1,
                                    }}
                                  >
                                    <td className="py-2.5 px-3.5 whitespace-nowrap align-middle">
                                      <div className="flex items-center gap-2.5">
                                        <div
                                          className="w-10 h-10 rounded-lg flex flex-col items-center justify-center shrink-0 border"
                                          style={
                                            isNext
                                              ? {
                                                  backgroundColor: accentColor,
                                                  borderColor: accentColor,
                                                  color: '#ffffff',
                                                }
                                              : isPast
                                              ? {
                                                  backgroundColor: '#f1f5f9',
                                                  borderColor: '#cbd5e1',
                                                  color: '#64748b',
                                                }
                                              : {
                                                  backgroundColor: dateTileTintBg,
                                                  borderColor: dateTileTintBorder,
                                                  color: primaryColor,
                                                }
                                          }
                                        >
                                          <span className="font-mono-num text-[13px] font-bold leading-none">
                                            {dp.dayNum}
                                          </span>
                                          <span className="text-[9px] font-bold tracking-[0.05em] mt-0.5 leading-none">
                                            {dp.monthShort}
                                          </span>
                                        </div>
                                        <div className="font-mono-num leading-tight">
                                          <div className="text-[13px] font-semibold text-[#0f172a] capitalize">
                                            {dp.weekday}
                                            {dp.year ? (
                                              <span className="text-slate-500 font-normal">
                                                {' '}
                                                &middot; {dp.year}
                                              </span>
                                            ) : null}
                                          </div>
                                          <div className="flex items-center gap-1.5 text-xs mt-0.5">
                                            <span
                                              className="font-bold"
                                              style={{ color: accentColor }}
                                            >
                                              {item.start_time.slice(0, 5)}
                                              {item.end_time
                                                ? `–${item.end_time.slice(0, 5)}`
                                                : ''}{' '}
                                              WIB
                                            </span>
                                            {isNext && (
                                              <span
                                                className="font-sans font-bold"
                                                style={{ color: accentColor }}
                                              >
                                                &middot; Terdekat
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-3.5 align-middle">
                                      <p className="font-semibold text-[#0f172a] leading-snug">
                                        {item.event_name}
                                      </p>
                                      {item.notes && (
                                        <p className="text-xs text-slate-600 mt-0.5 leading-snug">
                                          {item.notes}
                                        </p>
                                      )}
                                      {(() => {
                                        const links = mergedEventResources.getLinksForSeasonalItem(item);
                                        const mProps = getDirectDownloadLinkProps(links.mobileUrl);
                                        const dProps = getDirectDownloadLinkProps(links.desktopUrl);
                                        const oUrl = links.onlineUrl;
                                        if (!mProps && !dProps && !oUrl) return null;
                                        const isInternalOnline =
                                          oUrl.startsWith('/') && !oUrl.startsWith('/api/');
                                        return (
                                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                            {mProps && (
                                              <a
                                                href={mProps.href}
                                                target={mProps.target}
                                                rel={mProps.rel}
                                                download={mProps.download}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11.5px] font-semibold text-white transition-opacity hover:opacity-90"
                                                style={{ backgroundColor: primaryColor }}
                                              >
                                                <Smartphone className="w-3 h-3 shrink-0" aria-hidden="true" />
                                                <span>Versi Mobile</span>
                                                <Download className="w-3 h-3 shrink-0" aria-hidden="true" />
                                              </a>
                                            )}
                                            {dProps && (
                                              <a
                                                href={dProps.href}
                                                target={dProps.target}
                                                rel={dProps.rel}
                                                download={dProps.download}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11.5px] font-semibold transition-colors hover:bg-amber-50"
                                                style={{
                                                  borderColor: dateTileTintBorder,
                                                  color: primaryColor,
                                                  backgroundColor: '#ffffff',
                                                }}
                                              >
                                                <Monitor className="w-3 h-3 shrink-0" style={{ color: accentColor }} aria-hidden="true" />
                                                <span>Versi Desktop</span>
                                                <Download className="w-3 h-3 shrink-0" style={{ color: accentColor }} aria-hidden="true" />
                                              </a>
                                            )}
                                            {oUrl &&
                                              (isInternalOnline ? (
                                                <Link
                                                  to={oUrl}
                                                  className="btn-gold inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11.5px] font-bold transition-all hover:brightness-95"
                                                  style={{ backgroundColor: accentColor, borderColor: accentColor }}
                                                >
                                                  <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
                                                  <span>Tertib Acara Online</span>
                                                </Link>
                                              ) : (
                                                <a
                                                  href={oUrl}
                                                  target="_blank"
                                                  rel="noopener noreferrer"
                                                  className="btn-gold inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11.5px] font-bold transition-all hover:brightness-95"
                                                  style={{ backgroundColor: accentColor, borderColor: accentColor }}
                                                >
                                                  <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
                                                  <span>Tertib Acara Online</span>
                                                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                                                </a>
                                              ))}
                                          </div>
                                        );
                                      })()}
                                    </td>
                                    <td className="py-2.5 px-3.5 align-middle text-[13.5px] text-slate-700">
                                      <span className="inline-flex items-center gap-1.5">
                                        <MapPin
                                          className="w-3.5 h-3.5 shrink-0"
                                          style={{ color: primaryColor }}
                                          aria-hidden="true"
                                        />
                                        <span>{item.location || '-'}</span>
                                      </span>
                                    </td>
                                    <td className="py-2.5 px-3.5 align-middle text-[13.5px] text-slate-700">
                                      {item.leader_or_pic || '-'}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        {/* Footer Kontrol Ringkas / Perluas */}
                        {(hasMoreThanCompact || isExpanded) && !query && (
                          <div
                            className="px-4 py-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs"
                            style={{ backgroundColor: rowZebraTint }}
                          >
                            <span className="text-slate-600">
                              Menampilkan{' '}
                              <strong className="font-mono-num text-[#0f172a]">
                                {displayedItems.length}
                              </strong>{' '}
                              dari{' '}
                              <strong className="font-mono-num text-[#0f172a]">
                                {group.items.length}
                              </strong>{' '}
                              kegiatan
                              {!isExpanded && upcomingOnly.length > 0
                                ? ' (mulai agenda terdekat)'
                                : ''}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedGroups((prev) => ({
                                  ...prev,
                                  [group.id]: !isExpanded,
                                }))
                              }
                              className="inline-flex items-center gap-1.5 min-h-[36px] sm:min-h-0 px-3 py-1 rounded-md font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
                              style={{ backgroundColor: primaryColor }}
                            >
                              {isExpanded ? (
                                <>
                                  <span>Ringkas (6 baris)</span>
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </>
                              ) : (
                                <>
                                  <span>Lihat semua {group.items.length} kegiatan</span>
                                  <ChevronDown className="w-3.5 h-3.5" />
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}

              {mergedEventResources.standaloneHotlinkEvents.length > 0 && (
                <div
                  className="rounded-xl overflow-hidden border bg-white shadow-xs"
                  style={{ borderColor: dateTileTintBorder }}
                >
                  <div
                    className="px-4 py-3 sm:px-5 sm:py-3.5 text-white flex flex-wrap items-center justify-between gap-2"
                    style={{
                      background: `linear-gradient(125deg, ${headerDarkBg} 0%, ${tableHeadBg} 72%, ${mixHex(
                        tableHeadBg,
                        accentColor,
                        0.18
                      )} 100%)`,
                      borderBottom: `2px solid ${accentColor}`,
                    }}
                  >
                    <div>
                      <p
                        className="text-[11px] font-bold uppercase tracking-[0.12em]"
                        style={{ color: headerGoldTint }}
                      >
                        Unduhan &amp; Tertib Acara Online
                      </p>
                      <h3 className="font-display text-base sm:text-lg font-bold text-white leading-snug">
                        {hotlinkConfig.title || 'Berkas & Tertib Acara Terkait'}
                      </h3>
                    </div>
                  </div>
                  <div
                    className={`p-4 sm:p-5 grid gap-3 items-stretch ${
                      mergedEventResources.standaloneHotlinkEvents.length === 1
                        ? 'grid-cols-1'
                        : 'grid-cols-1 md:grid-cols-2'
                    }`}
                  >
                    {mergedEventResources.standaloneHotlinkEvents.map((ev) => {
                      const mProps = getDirectDownloadLinkProps(ev.mobileUrl);
                      const dProps = getDirectDownloadLinkProps(ev.desktopUrl);
                      const oUrl = ev.onlineUrl;
                      const isInternalOnline =
                        oUrl.startsWith('/') && !oUrl.startsWith('/api/');
                      return (
                        <div
                          key={ev.id}
                          className="rounded-xl border p-4 flex flex-col justify-between gap-3 h-full"
                          style={{
                            borderColor: dateTileTintBorder,
                            backgroundColor: rowZebraTint,
                          }}
                        >
                          <h4
                            className="font-display font-bold text-base leading-snug"
                            style={{ color: primaryColor }}
                          >
                            {ev.label}
                          </h4>
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70 mt-auto">
                            {mProps && (
                              <a
                                href={mProps.href}
                                target={mProps.target}
                                rel={mProps.rel}
                                download={mProps.download}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white transition-opacity hover:opacity-90"
                                style={{ backgroundColor: primaryColor }}
                              >
                                <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>Versi Mobile</span>
                                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              </a>
                            )}
                            {dProps && (
                              <a
                                href={dProps.href}
                                target={dProps.target}
                                rel={dProps.rel}
                                download={dProps.download}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors hover:bg-amber-50"
                                style={{
                                  borderColor: dateTileTintBorder,
                                  color: primaryColor,
                                  backgroundColor: '#ffffff',
                                }}
                              >
                                <Monitor className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} aria-hidden="true" />
                                <span>Versi Desktop</span>
                                <Download className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} aria-hidden="true" />
                              </a>
                            )}
                            {oUrl &&
                              (isInternalOnline ? (
                                <Link
                                  to={oUrl}
                                  className="btn-gold inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all hover:brightness-95"
                                  style={{ backgroundColor: accentColor, borderColor: accentColor }}
                                >
                                  <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  <span>Tertib Acara Online</span>
                                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                </Link>
                              ) : (
                                <a
                                  href={oUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn-gold inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all hover:brightness-95"
                                  style={{ backgroundColor: accentColor, borderColor: accentColor }}
                                >
                                  <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  <span>Tertib Acara Online</span>
                                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                </a>
                              ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Ibadah Minggu */}
        {showMinggu && (
          <section id="jadwal-minggu" className="space-y-4 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <p
                  className="text-xs uppercase tracking-[0.12em] font-semibold"
                  style={{ color: accentColor }}
                >
                  {mingguSectionText.eyebrow}
                </p>
                <PortalEditButton textKey="ibadah.minggu_section" />
              </div>
              <h2 className="heading-section font-display font-bold text-[#0f172a]">
                {mingguSectionText.title}
              </h2>
            </div>
            {ibadahList.length > 0 && (
              <span className="text-xs font-mono-num text-slate-600">
                {ibadahList.length} jadwal tercatat
              </span>
            )}
          </div>

          {loading ? (
            <p className="text-[15px] text-slate-500">Memuat jadwal ibadah...</p>
          ) : ibadahList.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
            <div
              className="rounded-xl overflow-hidden border bg-white shadow-xs"
              style={{ borderColor: dateTileTintBorder }}
            >
              {/* Tampilan Kartu Padat untuk Ponsel (< 768px) */}
              <div className="divide-y divide-slate-100 md:hidden">
                {ibadahList.map((row, idx) => {
                  const dp = parseDateParts(row.service_date);
                  const isNext = row.id === nextIbadahId;
                  return (
                    <article
                      key={row.id}
                      className="px-3.5 py-2.5 flex items-start gap-3"
                      style={{
                        backgroundColor: isNext
                          ? rowHighlightTint
                          : idx % 2 === 1
                          ? rowZebraTint
                          : '#ffffff',
                      }}
                    >
                      <div
                        className="w-11 h-11 rounded-lg flex flex-col items-center justify-center shrink-0 border"
                        style={
                          isNext
                            ? {
                                backgroundColor: accentColor,
                                borderColor: accentColor,
                                color: '#ffffff',
                              }
                            : {
                                backgroundColor: dateTileTintBg,
                                borderColor: dateTileTintBorder,
                                color: primaryColor,
                              }
                        }
                      >
                        <span className="font-mono-num text-sm font-bold leading-none">
                          {dp.dayNum}
                        </span>
                        <span className="text-[9.5px] font-bold tracking-[0.06em] mt-0.5 leading-none">
                          {dp.monthShort}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] font-mono-num">
                          <span className="font-semibold text-slate-700 capitalize">
                            {dp.weekday}
                          </span>
                          <span aria-hidden="true" className="text-slate-400">
                            &middot;
                          </span>
                          <span className="font-bold" style={{ color: accentColor }}>
                            {row.service_time.slice(0, 5)} WIB
                          </span>
                        </div>
                        <h3 className="font-semibold text-[15px] text-[#0f172a] leading-snug mt-0.5">
                          {row.title}
                        </h3>
                        {row.liturgical_week && (
                          <p className="text-xs text-slate-500">{row.liturgical_week}</p>
                        )}
                        {(row.preacher || row.bible_reading) && (
                          <p className="text-xs text-slate-600 mt-1">
                            {[
                              row.preacher ? `Khotbah: ${row.preacher}` : '',
                              row.bible_reading,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Tabel Modern Berwarna untuk Tablet & Desktop (>= 768px) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full border-collapse text-[14px]">
                  <thead>
                    <tr
                      className="text-left text-white border-b-2"
                      style={{
                        backgroundColor: tableHeadBg,
                        borderBottomColor: accentColor,
                      }}
                    >
                      <th className="py-2.5 px-3.5 text-[11px] uppercase tracking-[0.08em] font-semibold whitespace-nowrap">
                        Tanggal &amp; Jam
                      </th>
                      <th className="py-2.5 px-3.5 text-[11px] uppercase tracking-[0.08em] font-semibold">
                        Kebaktian &amp; Minggu Liturgi
                      </th>
                      <th className="py-2.5 px-3.5 text-[11px] uppercase tracking-[0.08em] font-semibold">
                        Pengkhotbah &amp; Liturgis
                      </th>
                      <th className="py-2.5 px-3.5 text-[11px] uppercase tracking-[0.08em] font-semibold">
                        Nats / Tema
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ibadahList.map((row, idx) => {
                      const dp = parseDateParts(row.service_date);
                      const isNext = row.id === nextIbadahId;
                      return (
                        <tr
                          key={row.id}
                          className="transition-colors hover:bg-amber-50/45"
                          style={{
                            backgroundColor: isNext
                              ? rowHighlightTint
                              : idx % 2 === 1
                              ? rowZebraTint
                              : '#ffffff',
                          }}
                        >
                          <td className="py-2.5 px-3.5 whitespace-nowrap align-middle">
                            <div className="flex items-center gap-2.5">
                              <div
                                className="w-10 h-10 rounded-lg flex flex-col items-center justify-center shrink-0 border"
                                style={
                                  isNext
                                    ? {
                                        backgroundColor: accentColor,
                                        borderColor: accentColor,
                                        color: '#ffffff',
                                      }
                                    : {
                                        backgroundColor: dateTileTintBg,
                                        borderColor: dateTileTintBorder,
                                        color: primaryColor,
                                      }
                                }
                              >
                                <span className="font-mono-num text-[13px] font-bold leading-none">
                                  {dp.dayNum}
                                </span>
                                <span className="text-[9px] font-bold tracking-[0.05em] mt-0.5 leading-none">
                                  {dp.monthShort}
                                </span>
                              </div>
                              <div className="font-mono-num leading-tight">
                                <div className="text-[13px] font-semibold text-[#0f172a] capitalize">
                                  {dp.weekday}
                                  {dp.year ? (
                                    <span className="text-slate-500 font-normal">
                                      {' '}
                                      &middot; {dp.year}
                                    </span>
                                  ) : null}
                                </div>
                                <div className="text-xs font-bold mt-0.5" style={{ color: accentColor }}>
                                  {row.service_time.slice(0, 5)} WIB
                                  {isNext ? ' · Terdekat' : ''}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-3.5 align-middle">
                            <p className="font-semibold text-[#0f172a]">{row.title}</p>
                            {row.liturgical_week && (
                              <p className="text-xs text-slate-500">{row.liturgical_week}</p>
                            )}
                          </td>
                          <td className="py-2.5 px-3.5 align-middle text-[13.5px] text-slate-700">
                            {row.preacher && <p>Khotbah: {row.preacher}</p>}
                            {row.liturgist && (
                              <p className="text-xs text-slate-500">Agenda: {row.liturgist}</p>
                            )}
                          </td>
                          <td className="py-2.5 px-3.5 align-middle text-[13.5px] text-slate-600">
                            {row.bible_reading && (
                              <p className="font-medium text-slate-800">{row.bible_reading}</p>
                            )}
                            {row.theme && <p className="text-xs">{row.theme}</p>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
        )}

        {/* Jadwal Petugas / Pelayan Ibadah Minggu */}
        {showPetugas && (
          <section id="petugas-ibadah" className="space-y-4 scroll-mt-24">
            <div
              className="rounded-xl overflow-hidden border bg-white shadow-xs"
              style={{ borderColor: dateTileTintBorder }}
            >
              <div
                className="px-4 py-3.5 sm:px-5 sm:py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                style={{
                  background: `linear-gradient(125deg, ${headerDarkBg} 0%, ${tableHeadBg} 72%, ${mixHex(
                    tableHeadBg,
                    accentColor,
                    0.18
                  )} 100%)`,
                  borderBottom: `2px solid ${accentColor}`,
                }}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-0.5">
                    <p
                      className="text-[11px] uppercase tracking-[0.12em] font-semibold"
                      style={{ color: headerGoldTint }}
                    >
                      {petugasSectionText.eyebrow}
                    </p>
                    <PortalEditButton textKey="ibadah.petugas_section" tone="dark" />
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                    {petugasSectionText.title}
                  </h2>
                  <p className="text-xs sm:text-[13px] text-white/80 mt-0.5 leading-snug">
                    {petugasSectionText.description}
                  </p>
                </div>
                <Link
                  to="/tata-ibadah"
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold bg-white/12 border border-white/25 text-white hover:bg-white/20 transition-colors shrink-0 whitespace-nowrap"
                >
                  <Music className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Lihat Tata Ibadah</span>
                </Link>
              </div>

              {loading ? (
                <div className="p-5 text-[15px] text-slate-500">Memuat jadwal petugas ibadah...</div>
              ) : ibadahList.length === 0 ? (
                <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-lg border border-slate-200 p-4 bg-[#f8fafc] space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-[0.08em]" style={{ color: accentColor }}>
                      Minggu Pagi &middot; 08.00 WIB
                    </p>
                    <h3 className="font-display text-base font-bold text-[#0f172a]">
                      Tim Pelayan Ibadah Pagi &amp; Sekolah Minggu
                    </h3>
                    <p className="text-sm text-slate-600">
                      Parjamita, Paragenda, Guru Sekolah Minggu, Organis, dan Song Leader bertugas sesuai daftar bulanan Parhalado.
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-4 bg-[#f8fafc] space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-[0.08em]" style={{ color: accentColor }}>
                      Minggu Siang &middot; 10.30 WIB
                    </p>
                    <h3 className="font-display text-base font-bold text-[#0f172a]">
                      Tim Pelayan Ibadah Utama
                    </h3>
                    <p className="text-sm text-slate-600">
                      Dilayani oleh Pendeta Ressort / Fulltimer, Sintua Paragenda &amp; Tingting, Organis Huria, serta Paduan Suara terjadwal.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Ponsel */}
                  <div className="divide-y divide-slate-100 md:hidden">
                    {ibadahList.map((row, idx) => {
                      const dp = parseDateParts(row.service_date);
                      const isNext = row.id === nextIbadahId;
                      return (
                        <article
                          key={`petugas-m-${row.id}`}
                          className="px-4 py-3 space-y-2"
                          style={{
                            backgroundColor: isNext
                              ? rowHighlightTint
                              : idx % 2 === 1
                              ? rowZebraTint
                              : '#ffffff',
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono-num text-xs font-bold" style={{ color: accentColor }}>
                              {dp.fullLabel} &middot; {row.service_time.slice(0, 5)} WIB
                            </span>
                            {isNext && (
                              <span className="text-[11px] font-bold" style={{ color: primaryColor }}>
                                Terdekat
                              </span>
                            )}
                          </div>
                          <h3 className="font-semibold text-[15px] text-[#0f172a]">{row.title}</h3>
                          <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-slate-700 pt-1">
                            <div>
                              <dt className="text-slate-500">Khotbah (Parjamita)</dt>
                              <dd className="font-semibold text-[#0f172a]">{row.preacher || '-'}</dd>
                            </div>
                            <div>
                              <dt className="text-slate-500">Agenda (Liturgis)</dt>
                              <dd className="font-semibold text-[#0f172a]">{row.liturgist || '-'}</dd>
                            </div>
                            <div>
                              <dt className="text-slate-500">Organis / Pemusik</dt>
                              <dd className="font-medium">{row.organist || '-'}</dd>
                            </div>
                            <div>
                              <dt className="text-slate-500">Song Leader</dt>
                              <dd className="font-medium">{row.song_leader || '-'}</dd>
                            </div>
                          </dl>
                        </article>
                      );
                    })}
                  </div>

                  {/* Desktop */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full border-collapse text-[13.5px]">
                      <thead>
                        <tr
                          className="text-left text-white border-b-2"
                          style={{
                            backgroundColor: tableHeadBg,
                            borderBottomColor: accentColor,
                          }}
                        >
                          <th className="py-2.5 px-3.5 text-[11px] uppercase tracking-[0.08em] font-semibold whitespace-nowrap">
                            Tanggal &amp; Ibadah
                          </th>
                          <th className="py-2.5 px-3.5 text-[11px] uppercase tracking-[0.08em] font-semibold">
                            Parjamita (Khotbah)
                          </th>
                          <th className="py-2.5 px-3.5 text-[11px] uppercase tracking-[0.08em] font-semibold">
                            Paragenda (Liturgis)
                          </th>
                          <th className="py-2.5 px-3.5 text-[11px] uppercase tracking-[0.08em] font-semibold">
                            Organis / Pemusik
                          </th>
                          <th className="py-2.5 px-3.5 text-[11px] uppercase tracking-[0.08em] font-semibold">
                            Song Leader
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {ibadahList.map((row, idx) => {
                          const dp = parseDateParts(row.service_date);
                          const isNext = row.id === nextIbadahId;
                          return (
                            <tr
                              key={`petugas-d-${row.id}`}
                              style={{
                                backgroundColor: isNext
                                  ? rowHighlightTint
                                  : idx % 2 === 1
                                  ? rowZebraTint
                                  : '#ffffff',
                              }}
                            >
                              <td className="py-2.5 px-3.5 align-middle">
                                <p className="font-semibold text-[#0f172a]">{row.title}</p>
                                <p className="text-xs font-mono-num text-slate-600">
                                  {dp.fullLabel} &middot; {row.service_time.slice(0, 5)} WIB
                                </p>
                              </td>
                              <td className="py-2.5 px-3.5 align-middle font-medium text-[#0f172a]">
                                {row.preacher || '-'}
                              </td>
                              <td className="py-2.5 px-3.5 align-middle text-slate-700">
                                {row.liturgist || '-'}
                              </td>
                              <td className="py-2.5 px-3.5 align-middle text-slate-700">
                                {row.organist || '-'}
                              </td>
                              <td className="py-2.5 px-3.5 align-middle text-slate-700">
                                {row.song_leader || '-'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </section>
        )}

        {/* Kegiatan Rutin (Sermon, Katekisasi, PHD) */}
        {showRutin && (
          <section id="kegiatan-rutin" className="space-y-6 scroll-mt-24">
            <div className="space-y-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <p
                    className="text-xs uppercase tracking-[0.12em] font-semibold"
                    style={{ color: accentColor }}
                  >
                    {rutinSectionText.eyebrow}
                  </p>
                  <PortalEditButton textKey="ibadah.rutin_section" />
                </div>
                <h2 className="heading-section font-display font-bold text-[#0f172a]">
                  {rutinSectionText.title}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <article className="surface-card p-5 flex flex-col justify-between space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em]" style={{ color: accentColor }}>
                      <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Sermon Parhalado &amp; GSM</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#0f172a]">
                      Sermon Persiapan Khotbah &amp; Bahan Ajar
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Pendalaman nats khotbah mingguan (Almanak HKBP) bagi seluruh Majelis Sintua, Parjamita, dan Guru Sekolah Minggu sebelum melayani di kebaktian Minggu dan Partangiangan Wijk.
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 text-xs font-mono-num text-slate-700 flex items-center justify-between gap-2">
                    <span>Setiap Kamis / Jumat</span>
                    <span className="font-bold" style={{ color: primaryColor }}>16.00 &amp; 19.00 WIB</span>
                  </div>
                </article>

                <article className="surface-card p-5 flex flex-col justify-between space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em]" style={{ color: accentColor }}>
                      <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Katekisasi Sidi (Parguru Malua)</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#0f172a]">
                      Pembinaan Remaja &amp; Pemuda Sidi
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Pengajaran Katekismus Kecil Martin Luther, Konfesi HKBP, Tata Gereja, dan pendalaman Alkitab bagi calon peserta Naik Sidi (Manghatindanghon Haporseaon).
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono-num text-slate-700">Sabtu &middot; 15.00 WIB</span>
                    <Link
                      to="/layanan/katekisasi"
                      className="font-semibold hover:underline"
                      style={{ color: primaryColor }}
                    >
                      Daftar Katekisasi &rarr;
                    </Link>
                  </div>
                </article>

                <article className="surface-card p-5 flex flex-col justify-between space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em]" style={{ color: accentColor }}>
                      <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Punguan Kategorial &amp; Koor</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#0f172a]">
                      PA Kategorial &amp; Latihan Koor
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Persekutuan &amp; latihan paduan suara Punguan Ina, Punguan Ama, Remaja &amp; Naposobulung (NHKBP), serta Lansia untuk pelayanan pujian kebaktian Minggu.
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono-num text-slate-700">Jumat &ndash; Sabtu Sore</span>
                    <Link
                      to="/dewan/koinonia"
                      className="font-semibold hover:underline"
                      style={{ color: primaryColor }}
                    >
                      Lihat Seksi Dewan &rarr;
                    </Link>
                  </div>
                </article>
              </div>
            </div>

            {/* PHD 6 Lingkungan — Matriks Modern Padat Berwarna Tema */}
            <div
              className="rounded-xl overflow-hidden border bg-white shadow-xs"
              style={{ borderColor: dateTileTintBorder }}
            >
              {/* Header Banner Berwarna Tema */}
              <div
                className="px-4 py-3.5 sm:px-5 sm:py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                style={{
                  background: `linear-gradient(125deg, ${headerDarkBg} 0%, ${tableHeadBg} 72%, ${mixHex(
                    tableHeadBg,
                    accentColor,
                    0.18
                  )} 100%)`,
                  borderBottom: `2px solid ${accentColor}`,
                }}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-0.5">
                    <p
                      className="text-[11px] uppercase tracking-[0.12em] font-semibold"
                      style={{ color: headerGoldTint }}
                    >
                      {phdSectionText.eyebrow}
                    </p>
                    <PortalEditButton textKey="ibadah.phd_section" tone="dark" />
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                    {phdSectionText.title}
                  </h2>
                  <p className="text-xs sm:text-[13px] text-white/80 mt-0.5 leading-snug">
                    {phdSectionText.description}
                  </p>
                </div>
                <div className="text-xs font-mono-num text-white/85 shrink-0">
                  <strong className="text-white">{phdList.filter((p) => p.host_family).length}</strong> /{' '}
                  {wijkList.length} Wijk terjadwal
                </div>
              </div>

              {/* Grid Matriks Padat 6 Lingkungan */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 bg-slate-200 gap-px">
                {wijkList.map((w, idx) => {
                  const phd = phdList.find((p) => p.wijk_id === w.id);
                  const isAccentTile = idx % 2 === 1;
                  const formattedNextDate = phd?.next_date
                    ? parseDateParts(phd.next_date).fullLabel
                    : '';
                  return (
                    <div
                      key={w.id}
                      className="px-4 py-3.5 min-w-0 flex flex-col justify-between gap-2 transition-colors"
                      style={{
                        backgroundColor: idx % 2 === 1 ? rowZebraTint : '#ffffff',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-7 h-7 rounded-md font-mono-num text-xs font-bold flex items-center justify-center shrink-0"
                            style={
                              isAccentTile
                                ? {
                                    backgroundColor: accentColor,
                                    color: '#ffffff',
                                  }
                                : {
                                    backgroundColor: primaryColor,
                                    color: '#ffffff',
                                  }
                            }
                          >
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <h3
                            className="font-display text-[17px] font-bold truncate"
                            style={{ color: primaryColor }}
                          >
                            Wijk {w.name}
                          </h3>
                        </div>
                        <span
                          className="text-xs font-bold font-mono-num whitespace-nowrap shrink-0"
                          style={{ color: accentColor }}
                        >
                          {phd
                            ? `${phd.day_of_week}, ${phd.service_time.slice(0, 5)} WIB`
                            : 'Rabu, 19.00 WIB'}
                        </span>
                      </div>

                      {phd ? (
                        <div className="pt-2 border-t border-slate-100 space-y-1 text-[13.5px] leading-snug">
                          <p className="font-semibold text-[#0f172a] break-words">
                            Tuan Rumah: {phd.host_family || 'Menunggu konfirmasi'}
                          </p>
                          {phd.host_address && (
                            <p className="text-xs text-slate-600 line-clamp-1">
                              {phd.host_address}
                            </p>
                          )}
                          {(formattedNextDate || phd.leader_name) && (
                            <p className="text-xs text-slate-500 font-mono-num">
                              {[
                                formattedNextDate,
                                phd.leader_name ? `Renungan: ${phd.leader_name}` : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="pt-2 border-t border-slate-100 text-xs text-slate-500 leading-snug">
                          Tuan rumah minggu ini menunggu pembaruan sekretariat huria.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
