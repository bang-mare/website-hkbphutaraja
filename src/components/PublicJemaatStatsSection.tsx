import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Cake } from 'lucide-react';
import type { ReactNode } from 'react';
import type { PublicJemaatStats } from '../types/cms';

interface PublicJemaatStatsSectionProps {
  stats: PublicJemaatStats;
  loading?: boolean;
  primaryColor: string;
  accentColor: string;
  subtitle?: string;
  title?: string;
  showCtaBar?: boolean;
  onOpenRequestForm?: () => void;
  headerEditControl?: ReactNode;
}

const BULAN_INDO = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function formatBirthdayLabel(birthDate: string): string {
  const parts = String(birthDate || '').split('-').map(Number);
  if (parts.length !== 3 || !parts[1] || !parts[2]) return birthDate;
  return `${parts[2]} ${BULAN_INDO[parts[1] - 1] || ''}`;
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

function formatPct(value: number, total: number): string {
  if (!total || total <= 0) return '0%';
  const pct = (value / total) * 100;
  return pct >= 10 || pct === 0 ? `${Math.round(pct)}%` : `${pct.toFixed(1)}%`;
}

export function PublicJemaatStatsSection({
  stats,
  loading = false,
  primaryColor,
  accentColor,
  subtitle = 'Statistik Ruas Ni Huria (Aktif)',
  title = 'Skala Pelayanan & Demografi Jemaat',
  showCtaBar = true,
  onOpenRequestForm,
  headerEditControl,
}: PublicJemaatStatsSectionProps) {
  const [wijkMetric, setWijkMetric] = useState<'jiwa' | 'kk'>('jiwa');
  const [hoveredWijkId, setHoveredWijkId] = useState<string | null>(null);
  const [pinnedWijkId, setPinnedWijkId] = useState<string | null>(null);
  const [hoveredKatKey, setHoveredKatKey] = useState<string | null>(null);

  const safePrimary = parseHexRgb(primaryColor) ? primaryColor : '#0f294a';
  const safeAccent = parseHexRgb(accentColor) ? accentColor : '#d97706';

  // Pastikan kontras teks di header infografis selalu terjaga (>= AA)
  const isPrimaryDark = getRelativeLuminance(safePrimary) < 0.36;
  const heroBgStart = isPrimaryDark
    ? mixHex(safePrimary, '#050d1a', 0.42)
    : mixHex('#0f294a', safePrimary, 0.2);
  const heroBgEnd = isPrimaryDark ? safePrimary : '#163864';
  const heroGoldTint = mixHex(safeAccent, '#fde68a', 0.48);

  // Palet 6 segmen harmonis diturunkan dari primaryColor & accentColor portal
  const seriesPalette = useMemo(
    () => [
      safePrimary,
      mixHex(safePrimary, '#2563eb', 0.42),
      safeAccent,
      mixHex(safePrimary, '#0f766e', 0.46),
      mixHex(safeAccent, '#f59e0b', 0.45),
      mixHex(safePrimary, '#64748b', 0.45),
    ],
    [safePrimary, safeAccent]
  );

  // Data Wijk & Donut Geometry
  const activeWijkId = pinnedWijkId || hoveredWijkId;
  const totalWijkMetric =
    wijkMetric === 'jiwa' ? stats.total_jiwa : stats.total_kk;

  const wijkSegments = useMemo(() => {
    const circumference = 2 * Math.PI * 52; // r = 52
    const rows = stats.per_wijk.map((w, idx) => {
      const value = wijkMetric === 'jiwa' ? w.jiwa : w.kk;
      const share = totalWijkMetric > 0 ? value / totalWijkMetric : 0;
      return {
        ...w,
        value,
        share,
        pctDisplay: totalWijkMetric > 0 ? Math.round(share * 100) : 0,
        color: seriesPalette[idx % seriesPalette.length],
      };
    });

    const nonZeroCount = rows.filter((r) => r.value > 0).length;
    const gapLen = nonZeroCount > 1 ? 2.2 : 0;

    let offsetAcc = 0;
    return rows.map((row) => {
      const rawLen = row.share * circumference;
      const strokeLen = row.value > 0 ? Math.max(3, rawLen - gapLen) : 0;
      const dashOffset = -offsetAcc;
      offsetAcc += rawLen;
      return {
        ...row,
        circumference,
        strokeLen,
        dashOffset,
      };
    });
  }, [stats.per_wijk, wijkMetric, totalWijkMetric, seriesPalette]);

  const focusedWijk = useMemo(
    () => wijkSegments.find((w) => w.id === activeWijkId) || null,
    [wijkSegments, activeWijkId]
  );

  // Demografi Kategorial HKBP (5 kelompok usia/persekutuan + status Sidi)
  const kategorialAgeGroups = useMemo(
    () => [
      {
        key: 'sekolah_minggu',
        label: 'Sekolah Minggu',
        shortLabel: 'SM',
        sub: '0–12 thn',
        value: stats.kategorial.sekolah_minggu,
        color: seriesPalette[2],
      },
      {
        key: 'remaja_nhkbp',
        label: 'Remaja / NHKBP',
        shortLabel: 'NHKBP',
        sub: '13–25 thn',
        value: stats.kategorial.remaja_nhkbp,
        color: seriesPalette[1],
      },
      {
        key: 'punguan_ama',
        label: 'Punguan Ama',
        shortLabel: 'Ama',
        sub: 'Kepala Keluarga',
        value: stats.kategorial.punguan_ama,
        color: seriesPalette[0],
      },
      {
        key: 'punguan_ina',
        label: 'Punguan Ina',
        shortLabel: 'Ina',
        sub: 'Ina / Istri',
        value: stats.kategorial.punguan_ina,
        color: seriesPalette[3],
      },
      {
        key: 'lansia',
        label: 'Lansia',
        shortLabel: 'Lansia',
        sub: '60+ thn',
        value: stats.kategorial.lansia,
        color: seriesPalette[5],
      },
    ],
    [stats.kategorial, seriesPalette]
  );

  const kategorialSum = useMemo(
    () => kategorialAgeGroups.reduce((acc, g) => acc + g.value, 0),
    [kategorialAgeGroups]
  );

  const maxKatValue = useMemo(
    () => Math.max(1, ...kategorialAgeGroups.map((g) => g.value)),
    [kategorialAgeGroups]
  );

  const avgJiwaPerKk =
    stats.total_kk > 0 ? (stats.total_jiwa / stats.total_kk).toFixed(1) : '0.0';

  const sidiSharePct =
    stats.total_jiwa > 0
      ? Math.min(100, Math.round((stats.kategorial.sudah_sidi / stats.total_jiwa) * 100))
      : 0;

  return (
    <div className="space-y-4">
      {/* 1. HEADER & SKALA PELAYANAN INFOGRAFIS TERPADU */}
      <div
        className="rounded-xl overflow-hidden border text-white"
        style={{
          background: `linear-gradient(125deg, ${heroBgStart} 0%, ${heroBgEnd} 68%, ${mixHex(
            heroBgEnd,
            safeAccent,
            0.16
          )} 100%)`,
          borderColor: mixHex(heroBgStart, '#ffffff', 0.14),
        }}
      >
        <div className="px-5 py-5 sm:px-6 sm:py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Kiri: Identitas & Narasi Ringkas */}
          <div className="lg:col-span-6 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <p
                className="text-[11px] uppercase tracking-[0.12em] font-semibold"
                style={{ color: heroGoldTint }}
              >
                {subtitle}
              </p>
              {headerEditControl}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight [text-wrap:balance]">
              {title}
            </h2>
            <p className="text-[13px] sm:text-sm text-white/80 mt-1.5 leading-relaxed max-w-xl">
              Rekapitulasi Database Induk Jemaat berstatus{' '}
              <strong className="text-white font-semibold">Aktif</strong> pada{' '}
              <span className="font-mono-num text-white">{stats.per_wijk.length || 6}</span>{' '}
              lingkungan pelayanan.
            </p>
          </div>

          {/* Kanan: Strip Angka Kunci & Ringkasan Sakramen */}
          <div className="lg:col-span-6 min-w-0 space-y-3">
            <div className="grid grid-cols-3 divide-x divide-white/15">
              <div className="pr-3 sm:pr-4">
                <div className="text-[11px] sm:text-xs text-white/75 font-medium">
                  Total Jiwa Aktif
                </div>
                <div className="text-2xl sm:text-3xl font-bold font-mono-num text-white tracking-tight mt-0.5">
                  {loading ? '...' : stats.total_jiwa.toLocaleString('id-ID')}
                </div>
              </div>
              <div className="px-3 sm:px-4">
                <div className="text-[11px] sm:text-xs text-white/75 font-medium">
                  Kepala Keluarga
                </div>
                <div
                  className="text-2xl sm:text-3xl font-bold font-mono-num tracking-tight mt-0.5"
                  style={{ color: heroGoldTint }}
                >
                  {loading ? '...' : stats.total_kk.toLocaleString('id-ID')}
                </div>
              </div>
              <div className="pl-3 sm:pl-4">
                <div className="text-[11px] sm:text-xs text-white/75 font-medium">
                  Rata-rata / KK
                </div>
                <div className="text-2xl sm:text-3xl font-bold font-mono-num text-white/95 tracking-tight mt-0.5">
                  {loading ? '...' : avgJiwaPerKk}
                  <span className="text-xs font-sans font-normal text-white/70 ml-1">
                    jiwa
                  </span>
                </div>
              </div>
            </div>

            {/* Pita Sakramen Ringkas */}
            <div className="pt-2.5 border-t border-white/15 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/85">
              <span>
                Sudah Baptis:{' '}
                <strong className="font-mono-num text-white">
                  {loading ? '...' : stats.kategorial.sudah_baptis.toLocaleString('id-ID')}
                </strong>{' '}
                <span className="font-mono-num text-white/65">
                  ({formatPct(stats.kategorial.sudah_baptis, stats.total_jiwa)})
                </span>
              </span>
              <span aria-hidden="true" className="text-white/35">
                &middot;
              </span>
              <span>
                Sudah Sidi:{' '}
                <strong className="font-mono-num text-white">
                  {loading ? '...' : stats.kategorial.sudah_sidi.toLocaleString('id-ID')}
                </strong>{' '}
                <span className="font-mono-num text-white/65">
                  ({formatPct(stats.kategorial.sudah_sidi, stats.total_jiwa)})
                </span>
              </span>
              <span aria-hidden="true" className="text-white/35">
                &middot;
              </span>
              <span>
                Menikah:{' '}
                <strong className="font-mono-num text-white">
                  {loading ? '...' : stats.kategorial.sudah_menikah.toLocaleString('id-ID')}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. KANVAS INFOGRAFIS UTAMA: 3 MODUL PADAT DALAM 1 BARIS DESKTOP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* MODUL A: SEBARAN JEMAAT DI 6 WIJK (Donut SVG Interaktif + Matriks Padat) */}
        <div className="lg:col-span-7 xl:col-span-5 min-w-0">
          <div className="surface-card p-4 sm:p-5 h-full flex flex-col justify-between">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.08em] font-semibold text-slate-600">
                  Peta Lingkungan Pelayanan
                </p>
                <h3 className="font-display text-lg font-bold text-[#0f172a] leading-snug">
                  Sebaran Jemaat di {stats.per_wijk.length || 6} Wijk / Lingkungan
                </h3>
              </div>

              {/* Pemilih Metrik (Jiwa / KK) */}
              <div
                className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg shrink-0"
                role="group"
                aria-label="Satuan grafik sebaran Wijk"
              >
                <button
                  type="button"
                  onClick={() => setWijkMetric('jiwa')}
                  aria-pressed={wijkMetric === 'jiwa'}
                  style={
                    wijkMetric === 'jiwa'
                      ? { backgroundColor: safePrimary, color: '#ffffff' }
                      : undefined
                  }
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    wijkMetric === 'jiwa'
                      ? 'shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Jiwa
                </button>
                <button
                  type="button"
                  onClick={() => setWijkMetric('kk')}
                  aria-pressed={wijkMetric === 'kk'}
                  style={
                    wijkMetric === 'kk'
                      ? { backgroundColor: safePrimary, color: '#ffffff' }
                      : undefined
                  }
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    wijkMetric === 'kk'
                      ? 'shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  KK
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-5 my-auto">
              {/* SVG Donut Chart Ringkas */}
              <div className="relative w-[144px] h-[144px] shrink-0">
                <svg
                  viewBox="0 0 132 132"
                  className="w-full h-full -rotate-90"
                  role="img"
                  aria-label="Diagram proporsi jemaat per Wijk"
                >
                  <circle
                    cx="66"
                    cy="66"
                    r="52"
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="15"
                  />
                  {!loading &&
                    totalWijkMetric > 0 &&
                    wijkSegments.map((seg) => {
                      if (seg.strokeLen <= 0) return null;
                      const isDimmed =
                        activeWijkId !== null && activeWijkId !== seg.id;
                      const isSelected = activeWijkId === seg.id;
                      return (
                        <circle
                          key={seg.id}
                          cx="66"
                          cy="66"
                          r="52"
                          fill="none"
                          stroke={seg.color}
                          strokeWidth={isSelected ? 18 : 15}
                          strokeDasharray={`${seg.strokeLen} ${seg.circumference}`}
                          strokeDashoffset={seg.dashOffset}
                          className="cursor-pointer transition-opacity duration-150"
                          style={{ opacity: isDimmed ? 0.3 : 1 }}
                          onMouseEnter={() => setHoveredWijkId(seg.id)}
                          onMouseLeave={() => setHoveredWijkId(null)}
                          onClick={() =>
                            setPinnedWijkId((prev) =>
                              prev === seg.id ? null : seg.id
                            )
                          }
                        />
                      );
                    })}
                </svg>

                {/* Readout Tengah Donut */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none">
                  <span className="text-[10px] uppercase tracking-[0.06em] font-semibold text-slate-500 truncate max-w-[92px]">
                    {focusedWijk
                      ? `Wijk ${focusedWijk.name}`
                      : wijkMetric === 'jiwa'
                      ? 'Total Jiwa'
                      : 'Total KK'}
                  </span>
                  <span
                    className="text-xl font-bold font-mono-num leading-tight mt-0.5"
                    style={{ color: focusedWijk ? focusedWijk.color : safePrimary }}
                  >
                    {loading
                      ? '...'
                      : focusedWijk
                      ? focusedWijk.value.toLocaleString('id-ID')
                      : totalWijkMetric.toLocaleString('id-ID')}
                  </span>
                  <span className="text-[11px] font-mono-num text-slate-600">
                    {focusedWijk
                      ? `${focusedWijk.pctDisplay}% · ${
                          wijkMetric === 'jiwa'
                            ? `${focusedWijk.kk} KK`
                            : `${focusedWijk.jiwa} jiwa`
                        }`
                      : `${stats.per_wijk.length} Wijk`}
                  </span>
                </div>
              </div>

              {/* Matriks 6 Wijk Padat */}
              <div className="w-full flex-1 min-w-0 divide-y divide-slate-100">
                {wijkSegments.map((w) => {
                  const isActive = activeWijkId === w.id;
                  const isDimmed = activeWijkId !== null && !isActive;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onMouseEnter={() => setHoveredWijkId(w.id)}
                      onMouseLeave={() => setHoveredWijkId(null)}
                      onClick={() =>
                        setPinnedWijkId((prev) => (prev === w.id ? null : w.id))
                      }
                      className={`w-full text-left py-1.5 px-1.5 -mx-1.5 rounded-md transition-colors cursor-pointer ${
                        isActive ? 'bg-slate-100/90' : 'hover:bg-slate-50'
                      }`}
                      style={{ opacity: isDimmed ? 0.55 : 1 }}
                    >
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                            style={{ backgroundColor: w.color }}
                            aria-hidden="true"
                          />
                          <span className="font-semibold text-[#0f172a] truncate">
                            Wijk {w.name}
                          </span>
                        </span>
                        <span className="font-mono-num text-xs text-slate-700 shrink-0">
                          <strong className="text-[#0f172a]">
                            {loading
                              ? '...'
                              : wijkMetric === 'jiwa'
                              ? w.jiwa
                              : w.kk}
                          </strong>{' '}
                          {wijkMetric === 'jiwa' ? 'jiwa' : 'KK'} &middot;{' '}
                          <span className="text-slate-500">
                            {wijkMetric === 'jiwa' ? `${w.kk} KK` : `${w.jiwa} jiwa`}
                          </span>{' '}
                          <span className="font-semibold" style={{ color: w.color }}>
                            ({w.pctDisplay}%)
                          </span>
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{
                            width: `${Math.max(
                              w.value > 0 ? 4 : 0,
                              Math.min(100, w.pctDisplay)
                            )}%`,
                            backgroundColor: w.color,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2.5 mt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>Klik atau arahkan ke Wijk untuk fokus data</span>
              {pinnedWijkId && (
                <button
                  type="button"
                  onClick={() => setPinnedWijkId(null)}
                  className="font-semibold hover:underline cursor-pointer"
                  style={{ color: safePrimary }}
                >
                  Reset pilihan
                </button>
              )}
            </div>
          </div>
        </div>

        {/* MODUL B: DEMOGRAFI KATEGORIAL HKBP (Pita Komposisi + Bar Proporsional + Indikator Sidi) */}
        <div className="lg:col-span-5 xl:col-span-4 min-w-0">
          <div className="surface-card p-4 sm:p-5 h-full flex flex-col justify-between">
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.08em] font-semibold text-slate-600">
                    Pelayanan Kategorial
                  </p>
                  <h3 className="font-display text-lg font-bold text-[#0f172a] leading-snug">
                    Demografi Kategorial HKBP
                  </h3>
                </div>
                <span className="text-[11px] font-mono-num text-slate-500 shrink-0">
                  {kategorialSum.toLocaleString('id-ID')} jiwa
                </span>
              </div>

              {/* Pita Komposisi Generasi (Stacked Proportional Bar) */}
              <div className="mb-3.5">
                <div
                  className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex gap-[2px]"
                  role="img"
                  aria-label="Komposisi demografi kategorial jemaat"
                >
                  {!loading &&
                    kategorialSum > 0 &&
                    kategorialAgeGroups.map((item) => {
                      const widthPct = (item.value / kategorialSum) * 100;
                      if (widthPct <= 0) return null;
                      const isDimmed =
                        hoveredKatKey !== null && hoveredKatKey !== item.key;
                      return (
                        <div
                          key={item.key}
                          title={`${item.label}: ${item.value} (${formatPct(
                            item.value,
                            stats.total_jiwa
                          )})`}
                          onMouseEnter={() => setHoveredKatKey(item.key)}
                          onMouseLeave={() => setHoveredKatKey(null)}
                          className="h-full transition-opacity duration-150"
                          style={{
                            width: `${widthPct}%`,
                            backgroundColor: item.color,
                            opacity: isDimmed ? 0.35 : 1,
                          }}
                        />
                      );
                    })}
                </div>
              </div>

              {/* Daftar Bar Proporsional Kategorial */}
              <div className="space-y-2.5">
                {kategorialAgeGroups.map((item) => {
                  const barPct =
                    item.value > 0
                      ? Math.max(6, Math.round((item.value / maxKatValue) * 100))
                      : 0;
                  const shareOfTotal = formatPct(item.value, stats.total_jiwa);
                  const isDimmed =
                    hoveredKatKey !== null && hoveredKatKey !== item.key;
                  return (
                    <div
                      key={item.key}
                      onMouseEnter={() => setHoveredKatKey(item.key)}
                      onMouseLeave={() => setHoveredKatKey(null)}
                      className="transition-opacity duration-150"
                      style={{ opacity: isDimmed ? 0.5 : 1 }}
                    >
                      <div className="flex items-baseline justify-between gap-2 text-[13px] mb-1">
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                            style={{ backgroundColor: item.color }}
                            aria-hidden="true"
                          />
                          <span className="font-semibold text-[#0f172a] truncate">
                            {item.label}
                          </span>
                          <span className="text-[11px] text-slate-500 hidden sm:inline shrink-0">
                            {item.sub}
                          </span>
                        </span>
                        <span className="font-mono-num text-xs shrink-0 text-slate-700">
                          <strong className="text-[#0f172a]">
                            {loading ? '...' : item.value.toLocaleString('id-ID')}
                          </strong>{' '}
                          <span className="text-slate-500">({shareOfTotal})</span>
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${barPct}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Indikator Sidi / Malua Terpisah & Ringkas */}
            <div className="pt-3 mt-3.5 border-t border-slate-100">
              <div className="flex items-baseline justify-between gap-2 text-xs mb-1.5">
                <span className="font-semibold text-[#0f172a]">
                  Sudah Sidi / Malua{' '}
                  <span className="font-normal text-slate-500">
                    (Tercatat tanggal sidi)
                  </span>
                </span>
                <span
                  className="font-mono-num font-bold shrink-0"
                  style={{ color: safeAccent }}
                >
                  {loading ? '...' : stats.kategorial.sudah_sidi.toLocaleString('id-ID')}{' '}
                  <span className="font-normal text-slate-500">
                    ({sidiSharePct}%)
                  </span>
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(
                      stats.kategorial.sudah_sidi > 0 ? 4 : 0,
                      sidiSharePct
                    )}%`,
                    backgroundColor: safeAccent,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* MODUL C: ULANG TAHUN JEMAAT MINGGU INI (Timeline Ringkas) */}
        <div className="lg:col-span-12 xl:col-span-3 min-w-0">
          <div className="surface-card p-4 sm:p-5 h-full flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.08em] font-semibold text-slate-600">
                    Persekutuan &amp; Doa Syukur
                  </p>
                  <h3 className="font-display text-lg font-bold text-[#0f172a] leading-snug">
                    Ulang Tahun Minggu Ini
                  </h3>
                </div>
                <Cake
                  className="w-4 h-4 shrink-0 mt-1"
                  style={{ color: safeAccent }}
                  aria-hidden="true"
                />
              </div>

              {loading ? (
                <p className="text-sm text-slate-600 py-2">
                  Memuat daftar ulang tahun...
                </p>
              ) : stats.ulang_tahun_minggu_ini.length === 0 ? (
                <div className="py-4 border-t border-slate-100 text-sm text-slate-600 leading-relaxed">
                  Belum ada data ulang tahun jemaat dalam 7 hari ke depan.
                </div>
              ) : (
                <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-x-5">
                  {stats.ulang_tahun_minggu_ini.slice(0, 5).map((b) => (
                    <li
                      key={b.id}
                      className="py-2 border-b border-slate-100 last:border-b-0 flex items-start justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[13.5px] text-[#0f172a] truncate">
                          {b.full_name}
                        </p>
                        <p className="text-xs text-slate-500">
                          Wijk {b.wijk_name} &middot; {formatBirthdayLabel(b.birth_date)}
                        </p>
                      </div>
                      <div className="text-right shrink-0 font-mono-num text-xs">
                        <div
                          className="font-semibold"
                          style={{
                            color: b.hari_lagi === 0 ? safeAccent : safePrimary,
                          }}
                        >
                          {b.hari_lagi === 0 ? 'Hari Ini' : `${b.hari_lagi} hr lagi`}
                        </div>
                        <div className="text-slate-500">ke-{b.usia_baru} thn</div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="pt-2.5 mt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                <strong className="font-mono-num text-[#0f172a]">
                  {stats.ulang_tahun_minggu_ini.length}
                </strong>{' '}
                jemaat berulang tahun
              </span>
              <Link
                to="/data-jemaat"
                className="font-semibold hover:underline whitespace-nowrap"
                style={{ color: safePrimary }}
              >
                Selengkapnya &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 3. CTA AJUKAN PERUBAHAN DATA (PADAT) */}
      {showCtaBar && (
        <div className="rounded-xl border border-[#e2e8f0] bg-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-base sm:text-lg font-bold text-[#0f172a]">
              Ada Penambahan Anggota Keluarga atau Perbaikan Data Jemaat?
            </h3>
            <p className="text-sm text-slate-600 mt-0.5">
              Ajukan pembaruan data keluarga secara daring untuk diverifikasi Sintua Wijk dan Sekretariat Huria.
            </p>
          </div>

          {onOpenRequestForm ? (
            <button
              type="button"
              onClick={onOpenRequestForm}
              style={{ backgroundColor: safePrimary, borderColor: safePrimary }}
              className="btn-navy inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 text-sm rounded-lg whitespace-nowrap w-full sm:w-auto cursor-pointer shrink-0"
            >
              <span>Ajukan Perubahan Data</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <Link
              to="/layanan/perubahan-data"
              style={{ backgroundColor: safePrimary, borderColor: safePrimary }}
              className="btn-navy inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 text-sm rounded-lg whitespace-nowrap w-full sm:w-auto shrink-0"
            >
              <span>Data Jemaat &amp; Ajukan Perubahan</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
