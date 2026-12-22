import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Copy,
  Download,
  Eye,
  EyeOff,
  ExternalLink,
  Globe,
  Monitor,
  Paperclip,
  Plus,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAdmin } from '../../contexts/AdminContext';
import { MediaPickerModal } from './MediaPickerModal';
import { getMediaProxyUrl } from '../../lib/mediaClient';
import { isSafeHttpOrRelativeUrl } from '../../lib/blocks';
import {
  buildSeasonalPresetGroup,
  fetchSiteOptions,
  getDirectDownloadLinkProps,
  normalizeSeasonalSchedules,
  saveSiteOptions,
  SEASONAL_PRESET_LIST,
  sortSeasonalEventItems,
  type SeasonalPresetKey,
} from '../../lib/publicData';
import type { SeasonalEventItem, SeasonalScheduleGroup } from '../../types/cms';

function getSafeDownloadUrl(url?: string): string {
  const safe = isSafeHttpOrRelativeUrl(url);
  if (!safe || safe.startsWith('//')) return '';
  return safe;
}

function formatReadableDate(dateStr: string): string {
  if (!dateStr) return 'Tanggal belum diisi';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function SeasonalScheduleManager() {
  const { addNotice } = useAdmin();

  const [groups, setGroups] = useState<SeasonalScheduleGroup[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Preset drawer toggle
  const [showPresetPicker, setShowPresetPicker] = useState(false);

  // Inline delete confirmation for agenda group
  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<string | null>(null);

  // Selected agenda metadata draft
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSeasonLabel, setDraftSeasonLabel] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftIsActive, setDraftIsActive] = useState(true);
  const [draftShowOnHome, setDraftShowOnHome] = useState(true);

  // Item add/edit form inside selected agenda
  const [editItemId, setEditItemId] = useState<string | null>(null);
  const [itemDate, setItemDate] = useState('');
  const [itemStartTime, setItemStartTime] = useState('10:00');
  const [itemEndTime, setItemEndTime] = useState('');
  const [itemEventName, setItemEventName] = useState('');
  const [itemLocation, setItemLocation] = useState('Gereja Induk HKBP Hutaraja');
  const [itemLeader, setItemLeader] = useState('');
  const [itemNotes, setItemNotes] = useState('');
  const [itemDownloadMobileUrl, setItemDownloadMobileUrl] = useState('');
  const [itemDownloadDesktopUrl, setItemDownloadDesktopUrl] = useState('');
  const [itemOnlineUrl, setItemOnlineUrl] = useState('');
  const [mediaPickerTarget, setMediaPickerTarget] = useState<'mobile' | 'desktop' | null>(null);

  const selectedGroup = groups.find((g) => g.id === selectedId) || null;

  const syncMetadataDrafts = (group: SeasonalScheduleGroup | null) => {
    if (!group) {
      setDraftTitle('');
      setDraftSeasonLabel('');
      setDraftDescription('');
      setDraftIsActive(true);
      setDraftShowOnHome(true);
      return;
    }
    setDraftTitle(group.title);
    setDraftSeasonLabel(group.season_label);
    setDraftDescription(group.description);
    setDraftIsActive(group.is_active);
    setDraftShowOnHome(group.show_on_home);
  };

  const resetItemForm = () => {
    setEditItemId(null);
    setItemDate('');
    setItemStartTime('10:00');
    setItemEndTime('');
    setItemEventName('');
    setItemLocation('Gereja Induk HKBP Hutaraja');
    setItemLeader('');
    setItemNotes('');
    setItemDownloadMobileUrl('');
    setItemDownloadDesktopUrl('');
    setItemOnlineUrl('');
  };

  const loadSchedules = async () => {
    setLoading(true);
    const opts = await fetchSiteOptions();
    const normalized = normalizeSeasonalSchedules(opts.seasonal_schedules);
    setGroups(normalized);
    if (normalized.length > 0) {
      const target = normalized.find((g) => g.id === selectedId) || normalized[0];
      setSelectedId(target.id);
      syncMetadataDrafts(target);
    } else {
      setSelectedId(null);
      syncMetadataDrafts(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadSchedules();
  }, []);

  const handleSelectGroup = (group: SeasonalScheduleGroup) => {
    setSelectedId(group.id);
    setConfirmDeleteGroupId(null);
    syncMetadataDrafts(group);
    resetItemForm();
  };

  const persistGroups = async (
    nextGroups: SeasonalScheduleGroup[],
    successMessage: string,
    nextSelectedId?: string | null
  ): Promise<boolean> => {
    setSaving(true);
    const reindexed = nextGroups.map((g, idx) => ({
      ...g,
      sort_order: idx + 1,
      items: sortSeasonalEventItems(g.items),
    }));
    const { error } = await saveSiteOptions({ seasonal_schedules: reindexed }, true);
    setSaving(false);

    if (error) {
      const isRls =
        error.toLowerCase().includes('row-level security') ||
        error.toLowerCase().includes('permission denied');
      addNotice({
        type: 'error',
        message: isRls
          ? 'Izin database diperlukan untuk peran non-Administrator. Jalankan migrasi 004_kegiatan_musiman.sql di Supabase SQL Editor atau login sebagai Administrator.'
          : `Gagal menyimpan ke Supabase: ${error}`,
      });
      return false;
    }

    setGroups(reindexed);
    if (nextSelectedId !== undefined) {
      setSelectedId(nextSelectedId);
      const found = reindexed.find((g) => g.id === nextSelectedId) || null;
      syncMetadataDrafts(found);
    } else if (selectedId) {
      const found = reindexed.find((g) => g.id === selectedId) || reindexed[0] || null;
      setSelectedId(found ? found.id : null);
      syncMetadataDrafts(found);
    }
    addNotice({ type: 'success', message: successMessage });
    return true;
  };

  const handleCreateFromPreset = async (presetKey: SeasonalPresetKey) => {
    const newGroup = buildSeasonalPresetGroup(presetKey, groups.length + 1);
    const next = [newGroup, ...groups];
    const ok = await persistGroups(
      next,
      `Agenda "${newGroup.title}" berhasil dibuat dan disimpan.`,
      newGroup.id
    );
    if (ok) {
      setShowPresetPicker(false);
      resetItemForm();
    }
  };

  const handleDuplicateGroup = async (group: SeasonalScheduleGroup) => {
    const uid = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const clone: SeasonalScheduleGroup = {
      ...group,
      id: `season-copy-${uid}`,
      title: `${group.title} (Salinan)`,
      is_active: false,
      show_on_home: false,
      updated_at: new Date().toISOString(),
      items: group.items.map((it, i) => ({
        ...it,
        id: `ev-${uid}-${i}`,
      })),
    };
    const ok = await persistGroups(
      [clone, ...groups],
      `Salinan agenda "${clone.title}" dibuat (status tersembunyi agar siap diedit).`,
      clone.id
    );
    if (ok) resetItemForm();
  };

  const handleToggleGroupFlag = async (
    group: SeasonalScheduleGroup,
    field: 'is_active' | 'show_on_home'
  ) => {
    const next = groups.map((g) =>
      g.id === group.id
        ? {
            ...g,
            [field]: !g[field],
            updated_at: new Date().toISOString(),
          }
        : g
    );
    const label =
      field === 'is_active'
        ? !group.is_active
          ? 'Agenda ditampilkan di situs publik.'
          : 'Agenda disembunyikan dari situs publik.'
        : !group.show_on_home
          ? 'Agenda disorot di halaman Beranda.'
          : 'Sorotan Beranda untuk agenda ini dinonaktifkan.';
    await persistGroups(next, label, group.id);
  };

  const handleMoveGroup = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= groups.length) return;
    const next = [...groups];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    await persistGroups(next, 'Urutan agenda musiman diperbarui.');
  };

  const handleDeleteGroup = async (groupId: string) => {
    const target = groups.find((g) => g.id === groupId);
    const next = groups.filter((g) => g.id !== groupId);
    const nextSelected = next[0]?.id || null;
    const ok = await persistGroups(
      next,
      `Agenda "${target?.title || ''}" dihapus.`,
      nextSelected
    );
    if (ok) {
      setConfirmDeleteGroupId(null);
      resetItemForm();
    }
  };

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup || !draftTitle.trim()) return;
    const next = groups.map((g) =>
      g.id === selectedGroup.id
        ? {
            ...g,
            title: draftTitle.trim(),
            season_label: draftSeasonLabel.trim(),
            description: draftDescription.trim(),
            is_active: draftIsActive,
            show_on_home: draftShowOnHome,
            updated_at: new Date().toISOString(),
          }
        : g
    );
    await persistGroups(next, 'Informasi agenda musiman berhasil disimpan.', selectedGroup.id);
  };

  const handleSaveEventItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup || !itemDate || !itemEventName.trim()) return;

    const rawMobile = itemDownloadMobileUrl.trim();
    const rawDesktop = itemDownloadDesktopUrl.trim();
    const rawOnline = itemOnlineUrl.trim();
    const safeMobile = getSafeDownloadUrl(rawMobile);
    const safeDesktop = getSafeDownloadUrl(rawDesktop);
    const safeOnline = getSafeDownloadUrl(rawOnline);
    if (
      (rawMobile && !safeMobile) ||
      (rawDesktop && !safeDesktop) ||
      (rawOnline && !safeOnline)
    ) {
      addNotice({
        type: 'error',
        message: 'Semua link acara harus diawali https://, http://, atau jalur internal /...',
      });
      return;
    }

    const cleanItem: SeasonalEventItem = {
      id:
        editItemId ||
        `ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      date: itemDate,
      start_time: itemStartTime || '10:00',
      end_time: itemEndTime.trim(),
      event_name: itemEventName.trim(),
      location: itemLocation.trim(),
      leader_or_pic: itemLeader.trim(),
      notes: itemNotes.trim(),
      download_url: '',
      download_mobile_url: safeMobile,
      download_desktop_url: safeDesktop,
      online_url: safeOnline,
    };

    const next = groups.map((g) => {
      if (g.id !== selectedGroup.id) return g;
      const updatedItems = editItemId
        ? g.items.map((it) => (it.id === editItemId ? cleanItem : it))
        : [...g.items, cleanItem];
      return {
        ...g,
        updated_at: new Date().toISOString(),
        items: sortSeasonalEventItems(updatedItems),
      };
    });

    const ok = await persistGroups(
      next,
      editItemId
        ? `Acara "${cleanItem.event_name}" diperbarui.`
        : `Acara "${cleanItem.event_name}" ditambahkan ke daftar.`,
      selectedGroup.id
    );
    if (ok) resetItemForm();
  };

  const handleDeleteEventItem = async (itemId: string) => {
    if (!selectedGroup) return;
    const next = groups.map((g) => {
      if (g.id !== selectedGroup.id) return g;
      return {
        ...g,
        updated_at: new Date().toISOString(),
        items: g.items.filter((it) => it.id !== itemId),
      };
    });
    const ok = await persistGroups(next, 'Kegiatan dihapus dari daftar.', selectedGroup.id);
    if (ok && editItemId === itemId) resetItemForm();
  };

  if (loading) {
    return (
      <div className="bg-white border border-[#c3c4c7] p-6 text-[#50575e]">
        Memuat daftar agenda kegiatan musiman...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Info Bar & Public Link */}
      <div className="bg-white border border-[#c3c4c7] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-[12px] text-[#50575e] max-w-2xl">
          Buat dan kelola daftar jadwal kegiatan musiman gereja (misalnya{' '}
          <strong className="text-[#1d2327]">Perayaan Natal Desember</strong>,{' '}
          <strong className="text-[#1d2327]">Pekan Paskah</strong>,{' '}
          <strong className="text-[#1d2327]">Pesta Huria</strong>, atau agenda khusus lainnya).
          Agenda yang berstatus <strong>Aktif</strong> akan otomatis tampil di situs publik.
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/jadwal-ibadah#kegiatan-musiman"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#2271b1] text-[#2271b1] hover:bg-[#f0f6fc] rounded-[3px] text-[12px] font-medium"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Lihat di Jadwal Publik</span>
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={() => setShowPresetPicker((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#2271b1] hover:bg-[#135e96] disabled:opacity-60 text-white font-medium rounded-[3px] text-[12px] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Buat Agenda Musiman Baru</span>
          </button>
        </div>
      </div>

      {/* Preset Starter Picker */}
      {showPresetPicker && (
        <div className="bg-[#f0f6fc] border border-[#2271b1]/40 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-[#1d2327]">
              <Sparkles className="w-4 h-4 text-[#2271b1]" />
              <span>Pilih Template Cepat atau Mulai Agenda Kosong</span>
            </div>
            <button
              type="button"
              onClick={() => setShowPresetPicker(false)}
              className="text-[12px] text-[#50575e] hover:text-[#1d2327] cursor-pointer"
            >
              Tutup
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {SEASONAL_PRESET_LIST.map((preset) => (
              <button
                key={preset.key}
                type="button"
                disabled={saving}
                onClick={() => void handleCreateFromPreset(preset.key)}
                className="text-left bg-white border border-[#c3c4c7] hover:border-[#2271b1] p-3 rounded-[3px] transition-colors flex flex-col justify-between gap-2 cursor-pointer disabled:opacity-60"
              >
                <div>
                  <p className="font-semibold text-[#1d2327] text-[13px] mb-1">
                    {preset.label}
                  </p>
                  <p className="text-[11px] text-[#50575e] leading-relaxed">
                    {preset.description}
                  </p>
                </div>
                <span className="text-[12px] font-medium text-[#2271b1]">
                  Gunakan Template &rarr;
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Split Workspace */}
      {groups.length === 0 ? (
        <div className="bg-white border border-[#c3c4c7] p-8 text-center space-y-3">
          <Calendar className="w-8 h-8 text-[#8c8f94] mx-auto" />
          <div className="max-w-md mx-auto space-y-1">
            <h2 className="text-[15px] font-semibold text-[#1d2327]">
              Belum Ada Agenda Kegiatan Musiman
            </h2>
            <p className="text-[13px] text-[#50575e]">
              Mulai buat daftar jadwal perayaan Natal bulan ini atau kegiatan musiman lainnya. Anda dapat memakai template siap pakai agar lebih cepat.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleCreateFromPreset('natal')}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2271b1] hover:bg-[#135e96] text-white font-medium rounded-[3px] cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Buat Daftar Perayaan Natal</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleCreateFromPreset('blank')}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-[#8c8f94] hover:bg-[#f6f7f7] text-[#1d2327] font-medium rounded-[3px] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Agenda Kosong</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* KOLOM KIRI: DAFTAR AGENDA MUSIMAN */}
          <div className="lg:col-span-4 space-y-2.5 min-w-0">
            <div className="bg-white border border-[#c3c4c7] p-3">
              <h2 className="font-semibold text-[13px] text-[#1d2327]">
                Daftar Agenda Musiman ({groups.length})
              </h2>
              <p className="text-[11px] text-[#50575e] mt-0.5">
                Pilih agenda untuk mengelola daftar tanggal dan acaranya.
              </p>
            </div>

            <div className="space-y-2">
              {groups.map((group, idx) => {
                const isSelected = group.id === selectedId;
                return (
                  <div
                    key={group.id}
                    className={`bg-white border transition-colors ${
                      isSelected
                        ? 'border-[#2271b1] ring-1 ring-[#2271b1]/25'
                        : 'border-[#c3c4c7] hover:border-[#8c8f94]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectGroup(group)}
                      className="w-full text-left p-3 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-[#1d2327] text-[13px] leading-snug">
                            {group.title}
                          </p>
                          <p className="text-[11px] text-[#50575e] mt-1 tabular-nums">
                            {group.season_label ? `${group.season_label} · ` : ''}
                            {group.items.length} kegiatan
                          </p>
                        </div>
                        <span
                          className={`shrink-0 text-[11px] font-medium px-2 py-0.5 rounded-[2px] border ${
                            group.is_active
                              ? 'bg-[#edfaef] border-[#00a32a]/35 text-[#007017]'
                              : 'bg-[#f6f7f7] border-[#dcdcde] text-[#50575e]'
                          }`}
                        >
                          {group.is_active ? 'Aktif' : 'Tersembunyi'}
                        </span>
                      </div>
                      {group.is_active && group.show_on_home && (
                        <p className="text-[11px] text-[#2271b1] mt-1">
                          Disorot di Beranda
                        </p>
                      )}
                    </button>

                    <div className="px-3 py-2 border-t border-[#f0f0f1] bg-[#f9f9fa] flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleToggleGroupFlag(group, 'is_active')}
                          title={
                            group.is_active
                              ? 'Sembunyikan dari halaman publik'
                              : 'Tampilkan di halaman publik'
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-[#c3c4c7] hover:bg-[#f0f0f1] rounded-[2px] text-[#1d2327] cursor-pointer"
                        >
                          {group.is_active ? (
                            <>
                              <EyeOff className="w-3 h-3" />
                              <span>Sembunyikan</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3 h-3" />
                              <span>Tampilkan</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={saving || idx === 0}
                          onClick={() => void handleMoveGroup(idx, -1)}
                          title="Naikkan urutan"
                          className="p-1 bg-white border border-[#c3c4c7] hover:bg-[#f0f0f1] disabled:opacity-35 rounded-[2px] cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={saving || idx === groups.length - 1}
                          onClick={() => void handleMoveGroup(idx, 1)}
                          title="Turunkan urutan"
                          className="p-1 bg-white border border-[#c3c4c7] hover:bg-[#f0f0f1] disabled:opacity-35 rounded-[2px] cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleDuplicateGroup(group)}
                          title="Duplikasi agenda ini"
                          className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-[#c3c4c7] hover:bg-[#f0f0f1] rounded-[2px] text-[#50575e] cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Salin</span>
                        </button>
                        {confirmDeleteGroupId === group.id ? (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleDeleteGroup(group.id)}
                              className="px-2 py-1 bg-[#d63638] text-white rounded-[2px] font-medium cursor-pointer"
                            >
                              Ya, Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteGroupId(null)}
                              className="px-2 py-1 bg-white border border-[#c3c4c7] text-[#50575e] rounded-[2px] cursor-pointer"
                            >
                              Batal
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteGroupId(group.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-[#d63638]/40 text-[#d63638] hover:bg-[#fcf0f1] rounded-[2px] cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* KOLOM KANAN: EDITOR AGENDA & ITEM KEGIATAN */}
          {selectedGroup && (
            <div className="lg:col-span-8 min-w-0 space-y-5">
              {/* Metadata Agenda */}
              <form
                onSubmit={handleSaveMetadata}
                className="bg-white border border-[#c3c4c7] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#f0f0f1]">
                  <h2 className="font-semibold text-[14px] text-[#1d2327]">
                    Pengaturan Agenda Terpilih
                  </h2>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#2271b1] hover:bg-[#135e96] disabled:opacity-60 text-white font-medium rounded-[3px] text-[12px] cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? 'Menyimpan...' : 'Simpan Info Agenda'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[#50575e] mb-1">
                      Judul Agenda / Perayaan *
                    </label>
                    <input
                      type="text"
                      required
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      placeholder="Mis. Jadwal Perayaan Natal & Tahun Baru 2026"
                      className="w-full h-9 px-2.5 border border-[#8c8f94] rounded-[2px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#50575e] mb-1">
                      Periode / Musim
                    </label>
                    <input
                      type="text"
                      value={draftSeasonLabel}
                      onChange={(e) => setDraftSeasonLabel(e.target.value)}
                      placeholder="Mis. Desember 2026"
                      className="w-full h-9 px-2.5 border border-[#8c8f94] rounded-[2px]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[#50575e] mb-1">
                    Deskripsi Singkat Agenda
                  </label>
                  <textarea
                    rows={2}
                    value={draftDescription}
                    onChange={(e) => setDraftDescription(e.target.value)}
                    placeholder="Keterangan singkat rangkaian acara atau imbauan kepada jemaat..."
                    className="w-full p-2.5 border border-[#8c8f94] rounded-[2px]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-5 pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-[#1d2327]">
                    <input
                      type="checkbox"
                      checked={draftIsActive}
                      onChange={(e) => setDraftIsActive(e.target.checked)}
                    />
                    <span>Tampilkan di halaman Jadwal Publik</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer text-[#1d2327]">
                    <input
                      type="checkbox"
                      checked={draftShowOnHome}
                      onChange={(e) => setDraftShowOnHome(e.target.checked)}
                    />
                    <span>Sorot daftar acara di halaman Beranda</span>
                  </label>
                </div>
              </form>

              {/* Form Tambah / Edit Acara */}
              <form
                onSubmit={handleSaveEventItem}
                className="bg-white border border-[#c3c4c7] p-4 space-y-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-[#f0f0f1]">
                  <h3 className="font-semibold text-[14px] text-[#1d2327]">
                    {editItemId
                      ? 'Edit Item Kegiatan'
                      : 'Tambah Kegiatan ke Daftar Agenda'}
                  </h3>
                  {editItemId && (
                    <button
                      type="button"
                      onClick={resetItemForm}
                      className="text-[12px] text-[#50575e] hover:text-[#1d2327] cursor-pointer"
                    >
                      Batal Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-4">
                    <label className="block text-[#50575e] mb-1">Tanggal *</label>
                    <input
                      type="date"
                      required
                      value={itemDate}
                      onChange={(e) => setItemDate(e.target.value)}
                      className="w-full h-9 px-2.5 border border-[#8c8f94] rounded-[2px]"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[#50575e] mb-1">Jam Mulai (WIB) *</label>
                    <input
                      type="time"
                      required
                      value={itemStartTime}
                      onChange={(e) => setItemStartTime(e.target.value)}
                      className="w-full h-9 px-2.5 border border-[#8c8f94] rounded-[2px]"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[#50575e] mb-1">
                      Jam Selesai (Opsional)
                    </label>
                    <input
                      type="time"
                      value={itemEndTime}
                      onChange={(e) => setItemEndTime(e.target.value)}
                      className="w-full h-9 px-2.5 border border-[#8c8f94] rounded-[2px]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#50575e] mb-1">
                      Nama Kegiatan / Acara *
                    </label>
                    <input
                      type="text"
                      required
                      value={itemEventName}
                      onChange={(e) => setItemEventName(e.target.value)}
                      placeholder="Mis. Ibadah Malam Kudus (24 Desember)"
                      className="w-full h-9 px-2.5 border border-[#8c8f94] rounded-[2px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#50575e] mb-1">
                      Tempat / Lokasi
                    </label>
                    <input
                      type="text"
                      value={itemLocation}
                      onChange={(e) => setItemLocation(e.target.value)}
                      placeholder="Mis. Gereja Induk HKBP Hutaraja"
                      className="w-full h-9 px-2.5 border border-[#8c8f94] rounded-[2px]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#50575e] mb-1">
                      Pelayan / Pengkhotbah / Panitia
                    </label>
                    <input
                      type="text"
                      value={itemLeader}
                      onChange={(e) => setItemLeader(e.target.value)}
                      placeholder="Mis. Pdt. Ressort & Seksi NHKBP"
                      className="w-full h-9 px-2.5 border border-[#8c8f94] rounded-[2px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#50575e] mb-1">
                      Keterangan / Catatan (Opsional)
                    </label>
                    <input
                      type="text"
                      value={itemNotes}
                      onChange={(e) => setItemNotes(e.target.value)}
                      placeholder="Mis. Penyalaan lilin & Perjamuan Kudus"
                      className="w-full h-9 px-2.5 border border-[#8c8f94] rounded-[2px]"
                    />
                  </div>
                </div>

                <div className="p-3 bg-[#f9f9fa] border border-[#dcdcde] rounded-[2px] space-y-3">
                  <p className="text-[12px] font-semibold text-[#1d2327]">
                    Link Acara per Kegiatan (Opsional · Otomatis Tampil di Beranda &amp; Jadwal Publik)
                  </p>

                  <div>
                    <label className="block text-[#50575e] mb-1">
                      1. Download Acara — Versi Mobile (PDF / Google Drive)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={itemDownloadMobileUrl}
                        onChange={(e) => setItemDownloadMobileUrl(e.target.value)}
                        placeholder="URL PDF Versi Mobile"
                        className="flex-1 h-9 px-2.5 bg-white border border-[#8c8f94] rounded-[2px]"
                      />
                      <button
                        type="button"
                        onClick={() => setMediaPickerTarget('mobile')}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-3 border border-[#2271b1] bg-white hover:bg-[#f0f6fc] text-[#2271b1] rounded-[2px] text-[12px] font-medium whitespace-nowrap cursor-pointer"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>Pilih PDF</span>
                      </button>
                      {itemDownloadMobileUrl && (
                        <button
                          type="button"
                          onClick={() => setItemDownloadMobileUrl('')}
                          className="h-9 px-2 text-[12px] text-[#d63638] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[#50575e] mb-1">
                      2. Download Acara — Versi Desktop (PDF / Google Drive)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={itemDownloadDesktopUrl}
                        onChange={(e) => setItemDownloadDesktopUrl(e.target.value)}
                        placeholder="URL PDF Versi Desktop"
                        className="flex-1 h-9 px-2.5 bg-white border border-[#8c8f94] rounded-[2px]"
                      />
                      <button
                        type="button"
                        onClick={() => setMediaPickerTarget('desktop')}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-3 border border-[#2271b1] bg-white hover:bg-[#f0f6fc] text-[#2271b1] rounded-[2px] text-[12px] font-medium whitespace-nowrap cursor-pointer"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>Pilih PDF</span>
                      </button>
                      {itemDownloadDesktopUrl && (
                        <button
                          type="button"
                          onClick={() => setItemDownloadDesktopUrl('')}
                          className="h-9 px-2 text-[12px] text-[#d63638] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[#50575e] mb-1">
                      3. Link Tertib Acara Versi Online (URL Web / Halaman Internal)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={itemOnlineUrl}
                        onChange={(e) => setItemOnlineUrl(e.target.value)}
                        placeholder="Mis. https://... atau /tertib-acara-natal"
                        className="flex-1 h-9 px-2.5 bg-white border border-[#8c8f94] rounded-[2px]"
                      />
                      {itemOnlineUrl && (
                        <button
                          type="button"
                          onClick={() => setItemOnlineUrl('')}
                          className="h-9 px-2 text-[12px] text-[#d63638] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#2271b1] hover:bg-[#135e96] disabled:opacity-60 text-white font-medium rounded-[3px] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{editItemId ? 'Perbarui Kegiatan' : 'Tambah ke Daftar'}</span>
                  </button>
                  {editItemId && (
                    <button
                      type="button"
                      onClick={resetItemForm}
                      className="px-3 py-1.5 text-[#50575e] hover:text-[#1d2327] cursor-pointer"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>

              {/* Tabel / Daftar Item Kegiatan */}
              <div className="bg-white border border-[#c3c4c7] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2 bg-[#f9f9fa]">
                  <h3 className="font-semibold text-[13px] text-[#1d2327]">
                    Daftar Pelaksanaan ({selectedGroup.items.length} kegiatan)
                  </h3>
                  <span className="text-[11px] text-[#50575e]">
                    Otomatis diurutkan berdasarkan tanggal &amp; jam
                  </span>
                </div>

                {selectedGroup.items.length === 0 ? (
                  <div className="p-6 text-center text-[#50575e]">
                    Belum ada kegiatan dalam agenda ini. Gunakan formulir di atas untuk menambahkan kegiatan pertama.
                  </div>
                ) : (
                  <>
                    {/* Mobile stacked cards */}
                    <div className="divide-y divide-[#f0f0f1] md:hidden">
                      {selectedGroup.items.map((item) => (
                        <div key={item.id} className="p-3.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#1d2327] tabular-nums">
                              {formatReadableDate(item.date)}
                            </span>
                            <span className="text-[12px] font-medium text-[#2271b1] tabular-nums">
                              {item.start_time.slice(0, 5)}
                              {item.end_time ? `–${item.end_time.slice(0, 5)}` : ''} WIB
                            </span>
                          </div>
                          <p className="font-semibold text-[14px] text-[#1d2327]">
                            {item.event_name}
                          </p>
                          {(item.location || item.leader_or_pic) && (
                            <p className="text-[12px] text-[#50575e]">
                              {item.location}
                              {item.location && item.leader_or_pic ? ' · ' : ''}
                              {item.leader_or_pic}
                            </p>
                          )}
                          {item.notes && (
                            <p className="text-[12px] text-[#646970]">{item.notes}</p>
                          )}
                          {(getSafeDownloadUrl(item.download_mobile_url) ||
                            getSafeDownloadUrl(item.download_desktop_url || item.download_url) ||
                            getSafeDownloadUrl(item.online_url)) && (
                            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
                              {(() => {
                                const mProps = getDirectDownloadLinkProps(item.download_mobile_url);
                                if (!mProps) return null;
                                return (
                                  <a
                                    href={mProps.href}
                                    target={mProps.target}
                                    rel={mProps.rel}
                                    download={mProps.download}
                                    className="inline-flex items-center gap-1 text-[#2271b1] hover:underline font-medium"
                                  >
                                    <Smartphone className="w-3 h-3" />
                                    <span>Versi Mobile</span>
                                  </a>
                                );
                              })()}
                              {(() => {
                                const dProps = getDirectDownloadLinkProps(
                                  item.download_desktop_url || item.download_url
                                );
                                if (!dProps) return null;
                                return (
                                  <a
                                    href={dProps.href}
                                    target={dProps.target}
                                    rel={dProps.rel}
                                    download={dProps.download}
                                    className="inline-flex items-center gap-1 text-[#2271b1] hover:underline font-medium"
                                  >
                                    <Monitor className="w-3 h-3" />
                                    <span>Versi Desktop</span>
                                  </a>
                                );
                              })()}
                              {getSafeDownloadUrl(item.online_url) && (
                                <a
                                  href={getSafeDownloadUrl(item.online_url)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[#9a6700] hover:underline font-medium"
                                >
                                  <Globe className="w-3 h-3" />
                                  <span>Tertib Online</span>
                                </a>
                              )}
                            </div>
                          )}
                          <div className="flex items-center gap-3 pt-1 text-[12px]">
                            <button
                              type="button"
                              onClick={() => {
                                setEditItemId(item.id);
                                setItemDate(item.date);
                                setItemStartTime(item.start_time.slice(0, 5));
                                setItemEndTime(item.end_time?.slice(0, 5) || '');
                                setItemEventName(item.event_name);
                                setItemLocation(item.location);
                                setItemLeader(item.leader_or_pic);
                                setItemNotes(item.notes || '');
                                setItemDownloadMobileUrl(item.download_mobile_url || '');
                                setItemDownloadDesktopUrl(
                                  item.download_desktop_url || item.download_url || ''
                                );
                                setItemOnlineUrl(item.online_url || '');
                              }}
                              className="text-[#2271b1] hover:underline cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleDeleteEventItem(item.id)}
                              className="text-[#d63638] hover:underline cursor-pointer"
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full min-w-[600px] border-collapse">
                        <thead>
                          <tr className="border-b border-[#c3c4c7] text-left bg-white">
                            <th className="p-2.5 font-semibold">Tanggal &amp; Jam</th>
                            <th className="p-2.5 font-semibold">Nama Kegiatan</th>
                            <th className="p-2.5 font-semibold">Lokasi &amp; Pelayan</th>
                            <th className="p-2.5 font-semibold">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f0f0f1]">
                          {selectedGroup.items.map((item) => (
                            <tr key={item.id} className="hover:bg-[#f6f7f7]">
                              <td className="p-2.5 tabular-nums whitespace-nowrap align-top">
                                <div className="font-semibold text-[#1d2327]">
                                  {formatReadableDate(item.date)}
                                </div>
                                <div className="text-[12px] text-[#50575e]">
                                  {item.start_time.slice(0, 5)}
                                  {item.end_time ? `–${item.end_time.slice(0, 5)}` : ''} WIB
                                </div>
                              </td>
                              <td className="p-2.5 align-top">
                                <div className="font-semibold text-[#1d2327]">
                                  {item.event_name}
                                </div>
                                {item.notes && (
                                  <div className="text-[12px] text-[#50575e] mt-0.5">
                                    {item.notes}
                                  </div>
                                )}
                                {(getSafeDownloadUrl(item.download_mobile_url) ||
                                  getSafeDownloadUrl(item.download_desktop_url || item.download_url) ||
                                  getSafeDownloadUrl(item.online_url)) && (
                                  <div className="flex flex-wrap items-center gap-2.5 mt-1 text-[11px]">
                                    {(() => {
                                      const mProps = getDirectDownloadLinkProps(item.download_mobile_url);
                                      if (!mProps) return null;
                                      return (
                                        <a
                                          href={mProps.href}
                                          target={mProps.target}
                                          rel={mProps.rel}
                                          download={mProps.download}
                                          className="inline-flex items-center gap-1 font-medium text-[#2271b1] hover:underline"
                                        >
                                          <Download className="w-3 h-3" />
                                          <span>Mobile</span>
                                        </a>
                                      );
                                    })()}
                                    {(() => {
                                      const dProps = getDirectDownloadLinkProps(
                                        item.download_desktop_url || item.download_url
                                      );
                                      if (!dProps) return null;
                                      return (
                                        <a
                                          href={dProps.href}
                                          target={dProps.target}
                                          rel={dProps.rel}
                                          download={dProps.download}
                                          className="inline-flex items-center gap-1 font-medium text-[#2271b1] hover:underline"
                                        >
                                          <Download className="w-3 h-3" />
                                          <span>Desktop</span>
                                        </a>
                                      );
                                    })()}
                                    {getSafeDownloadUrl(item.online_url) && (
                                      <a
                                        href={getSafeDownloadUrl(item.online_url)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 font-medium text-[#9a6700] hover:underline"
                                      >
                                        <Globe className="w-3 h-3" />
                                        <span>Online</span>
                                      </a>
                                    )}
                                  </div>
                                )}
                              </td>
                              <td className="p-2.5 text-[12px] text-[#3c434a] align-top">
                                <div>{item.location || '-'}</div>
                                {item.leader_or_pic && (
                                  <div className="text-[#50575e] mt-0.5">
                                    Pelayan/Panitia: {item.leader_or_pic}
                                  </div>
                                )}
                              </td>
                              <td className="p-2.5 whitespace-nowrap space-x-2 align-top">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditItemId(item.id);
                                    setItemDate(item.date);
                                    setItemStartTime(item.start_time.slice(0, 5));
                                    setItemEndTime(item.end_time?.slice(0, 5) || '');
                                    setItemEventName(item.event_name);
                                    setItemLocation(item.location);
                                    setItemLeader(item.leader_or_pic);
                                    setItemNotes(item.notes || '');
                                    setItemDownloadMobileUrl(item.download_mobile_url || '');
                                    setItemDownloadDesktopUrl(
                                      item.download_desktop_url || item.download_url || ''
                                    );
                                    setItemOnlineUrl(item.online_url || '');
                                  }}
                                  className="text-[#2271b1] hover:underline cursor-pointer"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => void handleDeleteEventItem(item.id)}
                                  className="text-[#d63638] hover:underline cursor-pointer"
                                >
                                  Hapus
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <MediaPickerModal
        open={Boolean(mediaPickerTarget)}
        onClose={() => setMediaPickerTarget(null)}
        accept="all"
        title={
          mediaPickerTarget === 'mobile'
            ? 'Pilih PDF Acara (Versi Mobile)'
            : 'Pilih PDF Acara (Versi Desktop)'
        }
        onSelect={(items) => {
          const picked = items[0];
          if (picked && mediaPickerTarget) {
            const url = getMediaProxyUrl(picked.id, { download: true });
            if (mediaPickerTarget === 'mobile') {
              setItemDownloadMobileUrl(url);
            } else {
              setItemDownloadDesktopUrl(url);
            }
          }
          setMediaPickerTarget(null);
        }}
      />
    </div>
  );
}
