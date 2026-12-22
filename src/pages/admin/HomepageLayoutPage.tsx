import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  GripVertical,
  LayoutTemplate,
  Paperclip,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useAdmin } from '../../contexts/AdminContext';
import { MediaPickerModal } from '../../components/admin/MediaPickerModal';
import { getMediaProxyUrl } from '../../lib/mediaClient';
import { isSafeHttpOrRelativeUrl } from '../../lib/blocks';
import {
  DEFAULT_FEATURED_HOTLINK,
  DEFAULT_HOMEPAGE_LAYOUT,
  fetchSiteOptions,
  normalizeFeaturedHotlink,
  normalizeHomepageLayout,
  saveSiteOptions,
} from '../../lib/publicData';
import type {
  FeaturedHotlinkConfig,
  HomepageSectionConfig,
  HomepageSectionId,
  HotlinkDownloadItem,
} from '../../types/cms';

interface SectionDescriptor {
  name: string;
  description: string;
  hasTitle?: boolean;
  hasSubtitle?: boolean;
  hasDescription?: boolean;
  hasCardTitle?: boolean;
  cardTitleLabel?: string;
  columnOptions?: Array<1 | 2 | 3 | 4>;
  limitRange?: { min: number; max: number; label: string };
  variantOptions?: Array<{ value: NonNullable<HomepageSectionConfig['variant']>; label: string }>;
}

const SECTION_META: Record<HomepageSectionId, SectionDescriptor> = {
  hero: {
    name: 'Hero & Ayat Renungan',
    description: 'Banner utama identitas huria, ayat renungan harian, tombol aksi, dan kartu ibadah terdekat.',
    hasSubtitle: true,
    hasTitle: true,
    hasDescription: true,
    hasCardTitle: true,
    cardTitleLabel: 'Label Kartu Kanan (Kegiatan Terdekat)',
    variantOptions: [
      { value: 'split', label: 'Kiri-Kanan (Teks + Kartu Ibadah & Foto)' },
      { value: 'centered', label: 'Terpusat (Teks & Ayat di Tengah)' },
    ],
  },
  hotlink: {
    name: 'Hotlink Acara Utama (Natal 2026)',
    description: 'Banner sorotan mencolok di beranda lengkap dengan tautan halaman acara dan tombol download susunan acara.',
  },
  quick_links: {
    name: 'Kartu Akses Cepat',
    description: 'Tautan cepat menuju Warta Jemaat, Jadwal Ibadah & PHD, serta Galeri & Berita.',
    columnOptions: [1, 2, 3],
  },
  announcements: {
    name: 'Bilahan Pengumuman Penting',
    description: 'Pita pengumuman singkat dari pos terbaru berkategori Pengumuman (otomatis tersembunyi jika kosong).',
    hasTitle: true,
  },
  jemaat_stats: {
    name: 'Statistik & Ulang Tahun Jemaat',
    description: 'Ringkasan total jiwa aktif, kepala keluarga, sebaran 6 Wijk, demografi kategorial HKBP, dan ulang tahun minggu ini.',
    hasSubtitle: true,
    hasTitle: true,
  },
  schedule: {
    name: 'Jadwal Ibadah Terdekat',
    description: 'Daftar ibadah Minggu & kategorial terdekat beserta tautan ke jadwal lengkap.',
    hasSubtitle: true,
    hasTitle: true,
    columnOptions: [1, 2, 3],
    limitRange: { min: 1, max: 6, label: 'Jumlah jadwal tampil' },
  },
  seasonal_schedule: {
    name: 'Jadwal Kegiatan Musiman',
    description: 'Daftar agenda khusus & perayaan aktif yang disorot (misalnya Perayaan Natal, Pekan Paskah, Pesta Huria).',
    hasSubtitle: true,
    hasTitle: true,
    columnOptions: [1, 2, 3, 4],
    limitRange: { min: 1, max: 12, label: 'Jumlah acara tampil per agenda' },
  },
  warta: {
    name: 'Warta Jemaat Terbaru',
    description: 'Baris khusus Tingting Huria dengan tautan baca daring dan unduh PDF.',
    hasSubtitle: true,
    hasTitle: true,
    columnOptions: [1, 2, 3],
    limitRange: { min: 1, max: 9, label: 'Jumlah warta tampil' },
  },
  news: {
    name: 'Berita & Artikel Huria',
    description: 'Baris publikasi berita pelayanan dan renungan lengkap dengan thumbnail.',
    hasSubtitle: true,
    hasTitle: true,
    columnOptions: [1, 2, 3, 4],
    limitRange: { min: 1, max: 12, label: 'Jumlah berita tampil' },
  },
  wijk: {
    name: 'Enam Lingkungan (Wijk)',
    description: 'Daftar 6 lingkungan pelayanan (Letare, Exaudi, Judika, Galatia, Efesus, Jeremia).',
    hasSubtitle: true,
    hasTitle: true,
    columnOptions: [1, 2, 3],
  },
  contact: {
    name: 'Strip Kontak Sekretariat',
    description: 'Informasi singkat alamat gereja dan tombol menuju halaman Kontak & Peta.',
    variantOptions: [
      { value: 'banner', label: 'Banner Penuh (Lebar Penuh)' },
      { value: 'compact', label: 'Ringkas (Rata Tengah Kompak)' },
    ],
  },
};

export function HomepageLayoutPage() {
  const { addNotice, setHelpTabs } = useAdmin();

  const [layout, setLayout] = useState<HomepageSectionConfig[]>(() =>
    DEFAULT_HOMEPAGE_LAYOUT.map((item) => ({ ...item }))
  );
  const [hotlink, setHotlink] = useState<FeaturedHotlinkConfig>(() => ({
    ...DEFAULT_FEATURED_HOTLINK,
    download_links: [],
  }));
  const [hotlinkMediaTarget, setHotlinkMediaTarget] = useState<{
    id: string;
    field: 'mobile_url' | 'desktop_url';
  } | null>(null);
  const [expandedId, setExpandedId] = useState<HomepageSectionId | null>('hero');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setHelpTabs([
      {
        id: 'tata-letak',
        title: 'Tata Letak Beranda',
        content: (
          <div className="space-y-2">
            <p>
              Halaman ini memungkinkan Administrator mengatur bagian mana saja yang tampil di Beranda publik, menyembunyikan bagian yang tidak diperlukan, mengubah posisi urutan atas-bawah, serta memilih jumlah kolom dan variasi tata letak tiap bagian.
            </p>
            <p>
              Seret kartu menggunakan ikon pegangan, gunakan panah naik/turun, atau pilih nomor posisi secara langsung lalu klik <strong>Simpan Tata Letak</strong>.
            </p>
          </div>
        ),
      },
    ]);
    return () => setHelpTabs([]);
  }, [setHelpTabs]);

  useEffect(() => {
    setLoading(true);
    fetchSiteOptions().then((opts) => {
      setLayout(normalizeHomepageLayout(opts.homepage_layout));
      setHotlink(normalizeFeaturedHotlink(opts.featured_hotlink));
      setLoading(false);
    });
  }, []);

  const moveItem = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= layout.length ||
      toIndex >= layout.length
    ) {
      return;
    }
    setLayout((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const updateItem = (
    id: HomepageSectionId,
    patch: Partial<HomepageSectionConfig>
  ) => {
    setLayout((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleReset = () => {
    setLayout(DEFAULT_HOMEPAGE_LAYOUT.map((item) => ({ ...item })));
    addNotice({
      type: 'info',
      message: 'Susunan dikembalikan ke bawaan (klik Simpan Tata Letak untuk menerapkan ke situs).',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const safeEventUrl = isSafeHttpOrRelativeUrl(hotlink.event_url);
    if (hotlink.event_url?.trim() && (!safeEventUrl || safeEventUrl.startsWith('//'))) {
      addNotice({
        type: 'error',
        message: 'URL halaman acara pada Hotlink harus diawali https://, http://, atau jalur internal /...',
      });
      return;
    }

    const cleanedLinks: HotlinkDownloadItem[] = [];
    for (const row of hotlink.download_links || []) {
      const label = row.label.trim();
      const rawMobile = (row.mobile_url || '').trim();
      const rawDesktop = (row.desktop_url || row.url || '').trim();
      const rawOnline = (row.online_url || '').trim();
      if (!label && !rawMobile && !rawDesktop && !rawOnline) continue;

      const safeMobile = isSafeHttpOrRelativeUrl(rawMobile);
      const safeDesktop = isSafeHttpOrRelativeUrl(rawDesktop);
      const safeOnline = isSafeHttpOrRelativeUrl(rawOnline);

      if (
        (rawMobile && (!safeMobile || safeMobile.startsWith('//'))) ||
        (rawDesktop && (!safeDesktop || safeDesktop.startsWith('//'))) ||
        (rawOnline && (!safeOnline || safeOnline.startsWith('//')))
      ) {
        addNotice({
          type: 'error',
          message: `Semua link pada "${label || 'acara'}" harus diawali https://, http://, atau jalur internal /...`,
        });
        return;
      }
      cleanedLinks.push({
        id: row.id || `hl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        label: label || 'Acara Natal 2026',
        url: '',
        mobile_url: safeMobile,
        desktop_url: safeDesktop,
        online_url: safeOnline,
      });
    }

    setSaving(true);
    const hotlinkSection = layout.find((item) => item.id === 'hotlink');
    const nextHotlink: FeaturedHotlinkConfig = {
      ...hotlink,
      enabled: hotlinkSection ? hotlinkSection.enabled : hotlink.enabled,
      badge: hotlink.badge?.trim() || '',
      title: hotlink.title.trim() || DEFAULT_FEATURED_HOTLINK.title,
      subtitle: hotlink.subtitle?.trim() || '',
      event_label: hotlink.event_label?.trim() || DEFAULT_FEATURED_HOTLINK.event_label,
      event_url: safeEventUrl,
      download_label: hotlink.download_label?.trim() || DEFAULT_FEATURED_HOTLINK.download_label,
      download_url: '',
      download_links: cleanedLinks,
    };
    const normalized = normalizeHomepageLayout(
      layout.map((sec) =>
        sec.id === 'hotlink'
          ? {
              ...sec,
              title: nextHotlink.title,
              subtitle: nextHotlink.badge || sec.subtitle,
              description: nextHotlink.subtitle || sec.description,
            }
          : sec
      )
    );
    const { error } = await saveSiteOptions({
      homepage_layout: normalized,
      featured_hotlink: nextHotlink,
    });
    setSaving(false);
    if (error) {
      addNotice({ type: 'error', message: `Gagal menyimpan tata letak: ${error}` });
    } else {
      setLayout(normalized);
      setHotlink(nextHotlink);
      addNotice({
        type: 'success',
        message: 'Tata letak dan urutan beranda berhasil disimpan.',
        linkLabel: 'Lihat Beranda Publik',
        linkTo: '/',
      });
    }
  };

  const enabledSections = layout.filter((s) => s.enabled);
  const hiddenSections = layout.filter((s) => !s.enabled);

  if (loading) {
    return (
      <div className="pt-4 text-[13px] text-[#50575e]">
        Memuat konfigurasi tata letak beranda...
      </div>
    );
  }

  return (
    <div className="pt-4 text-[13px]">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-[23px] font-normal text-[#1d2327] leading-tight">
            Tata Letak Beranda
          </h1>
          <p className="text-[12px] text-[#50575e] mt-0.5">
            Atur bagian yang ditampilkan atau disembunyikan, urutan posisi atas-bawah, serta tata letak grid pada halaman beranda publik.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="px-3 py-1.5 bg-white border border-[#2271b1] text-[#2271b1] hover:bg-[#f0f6fc] rounded-[3px] text-[12px] font-medium"
          >
            Lihat Beranda Publik
          </Link>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* KOLOM KIRI: DAFTAR SEKSI & PENGATURAN */}
        <div className="lg:col-span-7 min-w-0 space-y-3">
          <div className="bg-white border border-[#c3c4c7] p-3 flex flex-wrap items-center justify-between gap-2 shadow-[0_1px_1px_rgba(0,0,0,0.04)]">
            <div className="text-[12px] text-[#50575e]">
              <strong className="text-[#1d2327]">{enabledSections.length}</strong> bagian tampil &middot;{' '}
              <strong className="text-[#1d2327]">{hiddenSections.length}</strong> disembunyikan
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#c3c4c7] bg-[#f6f7f7] hover:bg-[#f0f0f1] text-[#50575e] rounded-[3px] text-[12px] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Bawaan</span>
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 bg-[#2271b1] hover:bg-[#135e96] disabled:opacity-60 text-white font-medium rounded-[3px] cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Tata Letak'}
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {layout.map((item, idx) => {
              const meta = SECTION_META[item.id];
              const isExpanded = expandedId === item.id;

              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null && dragIndex !== idx) {
                      moveItem(dragIndex, idx);
                    }
                    setDragIndex(null);
                  }}
                  onDragEnd={() => setDragIndex(null)}
                  className={`bg-white border transition-colors shadow-[0_1px_1px_rgba(0,0,0,0.04)] ${
                    dragIndex === idx
                      ? 'border-[#2271b1] opacity-70'
                      : item.enabled
                        ? 'border-[#c3c4c7]'
                        : 'border-[#dcdcde] bg-[#f9f9fa]'
                  }`}
                >
                  {/* Card Header Row */}
                  <div className="p-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span
                        title="Seret untuk mengubah urutan"
                        className="text-[#8c8f94] hover:text-[#1d2327] cursor-grab active:cursor-grabbing shrink-0"
                      >
                        <GripVertical className="w-4 h-4" />
                      </span>

                      <select
                        aria-label={`Posisi ${meta.name}`}
                        value={idx}
                        onChange={(e) => moveItem(idx, Number(e.target.value))}
                        className="h-7 px-1.5 bg-[#f6f7f7] border border-[#c3c4c7] rounded-[2px] text-[12px] font-mono tabular-nums text-[#1d2327] cursor-pointer shrink-0"
                      >
                        {layout.map((_, posIdx) => (
                          <option key={posIdx} value={posIdx}>
                            #{posIdx + 1}
                          </option>
                        ))}
                      </select>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`font-semibold text-[13px] ${
                              item.enabled ? 'text-[#1d2327]' : 'text-[#787c82] line-through'
                            }`}
                          >
                            {meta.name}
                          </span>
                          {!item.enabled && (
                            <span className="px-1.5 py-0.5 text-[10px] font-medium bg-[#f0f0f1] text-[#50575e] border border-[#dcdcde] rounded-[2px]">
                              Disembunyikan
                            </span>
                          )}
                          {item.enabled && item.columns && (
                            <span className="px-1.5 py-0.5 text-[10px] font-medium bg-[#f0f6fc] text-[#2271b1] border border-[#c5d9ed] rounded-[2px]">
                              {item.columns} Kolom
                            </span>
                          )}
                          {item.enabled && item.variant && (
                            <span className="px-1.5 py-0.5 text-[10px] font-medium bg-[#f0f6fc] text-[#2271b1] border border-[#c5d9ed] rounded-[2px]">
                              {item.variant === 'split'
                                ? 'Kiri-Kanan'
                                : item.variant === 'centered'
                                  ? 'Terpusat'
                                  : item.variant === 'compact'
                                    ? 'Ringkas'
                                    : 'Banner Penuh'}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#50575e] truncate">
                          {meta.description}
                        </p>
                      </div>
                    </div>

                    {/* Controls */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateItem(item.id, { enabled: !item.enabled })}
                        title={item.enabled ? 'Sembunyikan dari beranda' : 'Tampilkan di beranda'}
                        className={`inline-flex items-center gap-1 px-2.5 h-9 sm:h-7 rounded-[3px] border text-[12px] font-medium cursor-pointer ${
                          item.enabled
                            ? 'bg-[#edfaef] border-[#00a32a]/40 text-[#007017] hover:bg-[#dcf5e0]'
                            : 'bg-white border-[#c3c4c7] text-[#50575e] hover:bg-[#f6f7f7]'
                        }`}
                      >
                        {item.enabled ? (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>Tampil</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Sembunyi</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveItem(idx, idx - 1)}
                        title="Pindah ke atas"
                        className="w-9 h-9 sm:w-7 sm:h-7 inline-flex items-center justify-center border border-[#c3c4c7] bg-white hover:bg-[#f6f7f7] disabled:opacity-35 rounded-[3px] cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === layout.length - 1}
                        onClick={() => moveItem(idx, idx + 1)}
                        title="Pindah ke bawah"
                        className="w-9 h-9 sm:w-7 sm:h-7 inline-flex items-center justify-center border border-[#c3c4c7] bg-white hover:bg-[#f6f7f7] disabled:opacity-35 rounded-[3px] cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : item.id)
                        }
                        title="Pengaturan detail bagian"
                        className="w-9 h-9 sm:w-7 sm:h-7 inline-flex items-center justify-center border border-[#c3c4c7] bg-[#f6f7f7] hover:bg-[#f0f0f1] rounded-[3px] cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Configuration Panel */}
                  {isExpanded && (
                    <div className="px-4 py-3 border-t border-[#f0f0f1] bg-[#f9f9fa] grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
                      {meta.hasSubtitle && (
                        <div>
                          <label className="block font-medium text-[#1d2327] mb-1">
                            Label Atas (Subjudul Seksi)
                          </label>
                          <input
                            type="text"
                            value={item.subtitle || ''}
                            onChange={(e) =>
                              updateItem(item.id, { subtitle: e.target.value })
                            }
                            className="w-full h-8 px-2.5 bg-white border border-[#8c8f94] rounded-[3px]"
                          />
                        </div>
                      )}

                      {meta.hasTitle && (
                        <div>
                          <label className="block font-medium text-[#1d2327] mb-1">
                            Judul Seksi
                          </label>
                          <input
                            type="text"
                            value={item.title || ''}
                            placeholder={
                              item.id === 'hero'
                                ? 'Kosongkan untuk pakai Judul Situs'
                                : undefined
                            }
                            onChange={(e) =>
                              updateItem(item.id, { title: e.target.value })
                            }
                            className="w-full h-8 px-2.5 bg-white border border-[#8c8f94] rounded-[3px]"
                          />
                        </div>
                      )}

                      {meta.hasDescription && (
                        <div className="sm:col-span-2">
                          <label className="block font-medium text-[#1d2327] mb-1">
                            Teks Deskripsi
                          </label>
                          <textarea
                            rows={3}
                            value={item.description || ''}
                            onChange={(e) =>
                              updateItem(item.id, { description: e.target.value })
                            }
                            className="w-full p-2.5 bg-white border border-[#8c8f94] rounded-[3px] leading-relaxed"
                          />
                        </div>
                      )}

                      {meta.hasCardTitle && (
                        <div className="sm:col-span-2">
                          <label className="block font-medium text-[#1d2327] mb-1">
                            {meta.cardTitleLabel || 'Label Kartu'}
                          </label>
                          <input
                            type="text"
                            value={item.card_title || ''}
                            placeholder="Kegiatan Gereja Terdekat"
                            onChange={(e) =>
                              updateItem(item.id, { card_title: e.target.value })
                            }
                            className="w-full h-8 px-2.5 bg-white border border-[#8c8f94] rounded-[3px]"
                          />
                        </div>
                      )}

                      {meta.variantOptions && (
                        <div className="sm:col-span-2">
                          <label className="block font-medium text-[#1d2327] mb-1">
                            Posisi &amp; Gaya Tata Letak
                          </label>
                          <select
                            value={item.variant || meta.variantOptions[0].value}
                            onChange={(e) =>
                              updateItem(item.id, {
                                variant: e.target.value as HomepageSectionConfig['variant'],
                              })
                            }
                            className="w-full h-8 px-2 bg-white border border-[#8c8f94] rounded-[3px]"
                          >
                            {meta.variantOptions.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {meta.columnOptions && (
                        <div>
                          <label className="block font-medium text-[#1d2327] mb-1">
                            Tata Letak Kolom (Desktop)
                          </label>
                          <select
                            value={item.columns || meta.columnOptions[meta.columnOptions.length - 1]}
                            onChange={(e) =>
                              updateItem(item.id, {
                                columns: Number(e.target.value) as 1 | 2 | 3 | 4,
                              })
                            }
                            className="w-full h-8 px-2 bg-white border border-[#8c8f94] rounded-[3px]"
                          >
                            {meta.columnOptions.map((c) => (
                              <option key={c} value={c}>
                                {c} Kolom Sejajar
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {meta.limitRange && (
                        <div>
                          <label className="block font-medium text-[#1d2327] mb-1">
                            {meta.limitRange.label}
                          </label>
                          <input
                            type="number"
                            min={meta.limitRange.min}
                            max={meta.limitRange.max}
                            value={item.limit ?? meta.limitRange.min}
                            onChange={(e) => {
                              const raw = Number(e.target.value) || meta.limitRange!.min;
                              const clamped = Math.max(
                                meta.limitRange!.min,
                                Math.min(meta.limitRange!.max, raw)
                              );
                              updateItem(item.id, { limit: clamped });
                            }}
                            className="w-full h-8 px-2.5 bg-white border border-[#8c8f94] rounded-[3px] tabular-nums"
                          />
                        </div>
                      )}

                      {item.id === 'hotlink' && (
                        <>
                          <div>
                            <label className="block font-medium text-[#1d2327] mb-1">
                              Label Atas (Badge)
                            </label>
                            <input
                              type="text"
                              value={hotlink.badge || ''}
                              onChange={(e) =>
                                setHotlink((prev) => ({ ...prev, badge: e.target.value }))
                              }
                              placeholder="ACARA SPESIAL · DESEMBER 2026"
                              className="w-full h-8 px-2.5 bg-white border border-[#8c8f94] rounded-[3px]"
                            />
                          </div>
                          <div>
                            <label className="block font-medium text-[#1d2327] mb-1">
                              Judul Acara
                            </label>
                            <input
                              type="text"
                              value={hotlink.title}
                              onChange={(e) =>
                                setHotlink((prev) => ({ ...prev, title: e.target.value }))
                              }
                              placeholder="Perayaan Natal Tahun 2026"
                              className="w-full h-8 px-2.5 bg-white border border-[#8c8f94] rounded-[3px]"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block font-medium text-[#1d2327] mb-1">
                              Keterangan Singkat
                            </label>
                            <textarea
                              rows={2}
                              value={hotlink.subtitle || ''}
                              onChange={(e) =>
                                setHotlink((prev) => ({ ...prev, subtitle: e.target.value }))
                              }
                              className="w-full p-2.5 bg-white border border-[#8c8f94] rounded-[3px] leading-relaxed"
                            />
                          </div>
                          <div>
                            <label className="block font-medium text-[#1d2327] mb-1">
                              Teks Tombol Lihat Acara
                            </label>
                            <input
                              type="text"
                              value={hotlink.event_label || ''}
                              onChange={(e) =>
                                setHotlink((prev) => ({ ...prev, event_label: e.target.value }))
                              }
                              placeholder="Lihat Acara Natal 2026"
                              className="w-full h-8 px-2.5 bg-white border border-[#8c8f94] rounded-[3px]"
                            />
                          </div>
                          <div>
                            <label className="block font-medium text-[#1d2327] mb-1">
                              Link Halaman Acara
                            </label>
                            <input
                              type="text"
                              value={hotlink.event_url || ''}
                              onChange={(e) =>
                                setHotlink((prev) => ({ ...prev, event_url: e.target.value }))
                              }
                              placeholder="/jadwal-ibadah#kegiatan-musiman"
                              className="w-full h-8 px-2.5 bg-white border border-[#8c8f94] rounded-[3px]"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block font-medium text-[#1d2327] mb-1">
                              Judul Bagian Download Acara
                            </label>
                            <input
                              type="text"
                              value={hotlink.download_label || ''}
                              onChange={(e) =>
                                setHotlink((prev) => ({
                                  ...prev,
                                  download_label: e.target.value,
                                }))
                              }
                              placeholder="Download Acara"
                              className="w-full h-8 px-2.5 bg-white border border-[#8c8f94] rounded-[3px]"
                            />
                          </div>
                          <div className="sm:col-span-2 space-y-2 pt-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <label className="font-medium text-[#1d2327]">
                                Daftar Link Download (1 Link per Acara)
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  setHotlink((prev) => ({
                                    ...prev,
                                    download_links: [
                                      ...(prev.download_links || []),
                                      {
                                        id: `hl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
                                        label: '',
                                        mobile_url: '',
                                        desktop_url: '',
                                        online_url: '',
                                      },
                                    ],
                                  }))
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#2271b1] bg-white hover:bg-[#f0f6fc] text-[#2271b1] rounded-[3px] text-[12px] font-medium cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Tambah Acara</span>
                              </button>
                            </div>

                            {(hotlink.download_links || []).length === 0 ? (
                              <p className="text-[12px] text-[#50575e] bg-white border border-dashed border-[#c3c4c7] p-2.5 rounded-[3px]">
                                Belum ada link khusus di sini. Klik <strong>Tambah Acara</strong> untuk mengisi link <strong>Versi Mobile</strong>, <strong>Versi Desktop</strong>, dan <strong>Tertib Acara Online</strong>, atau kelola per acara di{' '}
                                <Link to="/admin/jadwal/musiman" className="text-[#2271b1] hover:underline font-medium">
                                  Kegiatan Musiman
                                </Link>
                                .
                              </p>
                            ) : (
                              <div className="space-y-2.5">
                                {(hotlink.download_links || []).map((row, rowIdx) => (
                                  <div
                                    key={row.id}
                                    className="p-2.5 bg-white border border-[#c3c4c7] rounded-[3px] space-y-2"
                                  >
                                    <div className="flex items-center justify-between gap-2 text-[11px]">
                                      <span className="font-semibold text-[#50575e]">
                                        Acara #{rowIdx + 1}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setHotlink((prev) => ({
                                            ...prev,
                                            download_links: (prev.download_links || []).filter(
                                              (item) => item.id !== row.id
                                            ),
                                          }))
                                        }
                                        className="inline-flex items-center gap-1 text-[#b32d2e] hover:underline cursor-pointer"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                        <span>Hapus</span>
                                      </button>
                                    </div>
                                    <input
                                      type="text"
                                      value={row.label}
                                      onChange={(e) =>
                                        setHotlink((prev) => ({
                                          ...prev,
                                          download_links: (prev.download_links || []).map(
                                            (item) =>
                                              item.id === row.id
                                                ? { ...item, label: e.target.value }
                                                : item
                                          ),
                                        }))
                                      }
                                      placeholder="Nama acara (mis. Natal Sekolah Minggu)"
                                      className="w-full h-8 px-2.5 bg-white border border-[#8c8f94] rounded-[3px]"
                                    />
                                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                                      <input
                                        type="text"
                                        value={row.mobile_url || ''}
                                        onChange={(e) =>
                                          setHotlink((prev) => ({
                                            ...prev,
                                            download_links: (prev.download_links || []).map(
                                              (item) =>
                                                item.id === row.id
                                                  ? { ...item, mobile_url: e.target.value }
                                                  : item
                                            ),
                                          }))
                                        }
                                        placeholder="URL Download Versi Mobile (PDF / Drive)"
                                        className="sm:col-span-9 h-8 px-2.5 bg-white border border-[#8c8f94] rounded-[3px]"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setHotlinkMediaTarget({ id: row.id, field: 'mobile_url' })
                                        }
                                        className="sm:col-span-3 inline-flex items-center justify-center gap-1 h-8 px-2 border border-[#2271b1] bg-white hover:bg-[#f0f6fc] text-[#2271b1] rounded-[3px] text-[11px] font-medium cursor-pointer"
                                      >
                                        <Paperclip className="w-3 h-3" />
                                        <span>PDF Mobile</span>
                                      </button>
                                      <input
                                        type="text"
                                        value={row.desktop_url || row.url || ''}
                                        onChange={(e) =>
                                          setHotlink((prev) => ({
                                            ...prev,
                                            download_links: (prev.download_links || []).map(
                                              (item) =>
                                                item.id === row.id
                                                  ? { ...item, desktop_url: e.target.value, url: '' }
                                                  : item
                                            ),
                                          }))
                                        }
                                        placeholder="URL Download Versi Desktop (PDF / Drive)"
                                        className="sm:col-span-9 h-8 px-2.5 bg-white border border-[#8c8f94] rounded-[3px]"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setHotlinkMediaTarget({ id: row.id, field: 'desktop_url' })
                                        }
                                        className="sm:col-span-3 inline-flex items-center justify-center gap-1 h-8 px-2 border border-[#2271b1] bg-white hover:bg-[#f0f6fc] text-[#2271b1] rounded-[3px] text-[11px] font-medium cursor-pointer"
                                      >
                                        <Paperclip className="w-3 h-3" />
                                        <span>PDF Desktop</span>
                                      </button>
                                      <input
                                        type="text"
                                        value={row.online_url || ''}
                                        onChange={(e) =>
                                          setHotlink((prev) => ({
                                            ...prev,
                                            download_links: (prev.download_links || []).map(
                                              (item) =>
                                                item.id === row.id
                                                  ? { ...item, online_url: e.target.value }
                                                  : item
                                            ),
                                          }))
                                        }
                                        placeholder="URL Tertib Acara Versi Online (https://... atau /...)"
                                        className="sm:col-span-12 h-8 px-2.5 bg-white border border-[#8c8f94] rounded-[3px]"
                                      />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </>
                      )}

                      {item.id !== 'hotlink' &&
                        !meta.hasTitle &&
                        !meta.hasSubtitle &&
                        !meta.variantOptions &&
                        !meta.columnOptions &&
                        !meta.limitRange && (
                          <p className="sm:col-span-2 text-[#50575e]">
                            Gunakan tombol Tampil/Sembunyi dan pengatur posisi di atas untuk mengatur bagian ini.
                          </p>
                        )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* KOLOM KANAN: PRATINJAU STRUKTUR BERANDA */}
        <div className="lg:col-span-5 min-w-0 space-y-4">
          <div className="bg-white border border-[#c3c4c7] p-4 space-y-3 shadow-[0_1px_1px_rgba(0,0,0,0.04)] lg:sticky lg:top-12">
            <div className="flex items-center justify-between pb-2 border-b border-[#f0f0f1]">
              <div className="flex items-center gap-2 font-semibold text-[#1d2327]">
                <LayoutTemplate className="w-4 h-4 text-[#2271b1]" />
                <span>Pratinjau Susunan Beranda</span>
              </div>
              <span className="text-[11px] text-[#50575e]">
                Urutan atas ke bawah
              </span>
            </div>

            <div className="border border-slate-200 rounded-md bg-[#f8fafc] overflow-hidden">
              {/* Mock Navbar */}
              <div className="px-3 py-2 bg-white border-b border-slate-200 flex items-center justify-between text-[10px]">
                <span className="font-bold text-[#0f294a]">HKBP Ressort Hutaraja</span>
                <span className="text-slate-400">Header Menu</span>
              </div>

              {/* Active Sections Wireframe */}
              <div className="p-2.5 space-y-2 max-h-[520px] overflow-y-auto">
                {enabledSections.length === 0 ? (
                  <div className="p-6 text-center text-[12px] text-[#787c82] border border-dashed border-slate-300 rounded">
                    Semua bagian disembunyikan. Aktifkan minimal satu bagian agar beranda tidak kosong.
                  </div>
                ) : (
                  enabledSections.map((sec, idx) => {
                    const meta = SECTION_META[sec.id];
                    const cols = sec.columns || 1;
                    return (
                      <div
                        key={sec.id}
                        className={`rounded border p-2.5 text-[11px] ${
                          sec.id === 'hero'
                            ? 'bg-[#0f294a] text-white border-[#0a1c34]'
                            : sec.id === 'hotlink'
                              ? 'bg-[#12345d] text-white border-[#d97706]'
                              : sec.id === 'announcements'
                                ? 'bg-amber-50 border-amber-200 text-slate-800'
                                : 'bg-white border-slate-200 text-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="font-semibold">
                            {idx + 1}. {sec.id === 'hotlink' ? hotlink.title || meta.name : sec.title || meta.name}
                          </span>
                          <span
                            className={`text-[10px] ${
                              sec.id === 'hero' || sec.id === 'hotlink'
                                ? 'text-amber-300'
                                : 'text-slate-400'
                            }`}
                          >
                            {sec.id === 'hotlink'
                              ? 'hotlink + download'
                              : `${sec.limit ? `maks ${sec.limit}` : ''}${sec.limit && sec.columns ? ' · ' : ''}${sec.columns ? `${sec.columns} col` : ''}${sec.variant ? sec.variant : ''}`}
                          </span>
                        </div>

                        {sec.id === 'hero' && (
                          <div
                            className={`grid gap-1.5 ${
                              sec.variant === 'centered' ? 'grid-cols-1' : 'grid-cols-12'
                            }`}
                          >
                            <div
                              className={`${
                                sec.variant === 'centered'
                                  ? 'text-center py-1'
                                  : 'col-span-7'
                              } bg-white/10 rounded p-1.5 text-[10px] text-white/80`}
                            >
                              Identitas &amp; Ayat Renungan
                            </div>
                            {sec.variant !== 'centered' && (
                              <div className="col-span-5 bg-white text-slate-700 rounded p-1.5 text-[10px]">
                                Foto &amp; Jadwal Terdekat
                              </div>
                            )}
                          </div>
                        )}

                        {sec.columns && (
                          <div
                            className="grid gap-1.5 mt-1"
                            style={{
                              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                            }}
                          >
                            {Array.from({ length: cols }).map((_, i) => (
                              <div
                                key={i}
                                className="h-5 rounded bg-slate-100 border border-slate-200/80"
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Mock Footer */}
              <div className="px-3 py-2 bg-[#0f294a] text-white/75 text-[10px] text-center">
                Footer Situs
              </div>
            </div>

            {hiddenSections.length > 0 && (
              <div className="pt-2 border-t border-[#f0f0f1] text-[12px]">
                <p className="font-medium text-[#50575e] mb-1">
                  Bagian Disembunyikan ({hiddenSections.length}):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {hiddenSections.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => updateItem(sec.id, { enabled: true })}
                      className="px-2 py-0.5 bg-[#f6f7f7] hover:bg-[#edfaef] border border-[#c3c4c7] rounded-[2px] text-[11px] text-[#50575e] hover:text-[#007017] cursor-pointer"
                    >
                      + Tampilkan {SECTION_META[sec.id].name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </form>

      <MediaPickerModal
        open={Boolean(hotlinkMediaTarget)}
        onClose={() => setHotlinkMediaTarget(null)}
        accept="all"
        title={
          hotlinkMediaTarget?.field === 'mobile_url'
            ? 'Pilih PDF Acara (Versi Mobile)'
            : 'Pilih PDF Acara (Versi Desktop)'
        }
        onSelect={(items) => {
          const picked = items[0];
          if (picked && hotlinkMediaTarget) {
            const url = getMediaProxyUrl(picked.id, { download: true });
            setHotlink((prev) => ({
              ...prev,
              download_links: (prev.download_links || []).map((item) =>
                item.id === hotlinkMediaTarget.id
                  ? {
                      ...item,
                      [hotlinkMediaTarget.field]: url,
                      ...(hotlinkMediaTarget.field === 'desktop_url' ? { url: '' } : {}),
                    }
                  : item
              ),
            }));
          }
          setHotlinkMediaTarget(null);
        }}
      />
    </div>
  );
}
