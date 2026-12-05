import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, LayoutTemplate, RotateCcw, Search, Type } from 'lucide-react';
import { useAdmin } from '../../contexts/AdminContext';
import {
  fetchSiteOptions,
  normalizeChurchProfile,
  saveSiteOptions,
} from '../../lib/publicData';
import {
  normalizePortalTexts,
  PORTAL_TEXT_DEFINITIONS,
  PORTAL_TEXT_GROUPS,
  resolvePortalText,
  type PortalTextGroup,
} from '../../lib/portalTexts';
import type { PortalTextEntry, PortalTextsMap, SiteOptionsMap } from '../../types/cms';

type DraftMap = Record<string, { eyebrow: string; title: string; description: string }>;

function buildDraftMap(options: SiteOptionsMap): DraftMap {
  const map: DraftMap = {};
  for (const def of PORTAL_TEXT_DEFINITIONS) {
    map[def.key] = resolvePortalText(options, def.key);
  }
  return map;
}

export function PortalTextsAdminPage() {
  const { addNotice, setHelpTabs } = useAdmin();

  const [siteOptions, setSiteOptions] = useState<SiteOptionsMap | null>(null);
  const [drafts, setDrafts] = useState<DraftMap>({});
  const [activeGroup, setActiveGroup] = useState<'all' | PortalTextGroup>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setHelpTabs([
      {
        id: 'teks-judul-laman',
        title: 'Teks & Judul Laman',
        content: (
          <div className="space-y-2">
            <p>
              Gunakan halaman ini untuk mengubah seluruh label atas (eyebrow), judul utama halaman, judul sub-bagian, serta keterangan singkat pada halaman-halaman publik portal.
            </p>
            <p>
              Selain dari dasbor ini, Administrator dan Editor juga dapat mengeklik tombol <strong>Edit</strong> langsung di sebelah judul saat membuka halaman publik mana pun.
            </p>
            <p>
              Khusus judul dan subjudul bagian di Halaman Beranda, pengelolaannya tersedia di menu{' '}
              <strong>Tampilan &rarr; Tata Letak Beranda</strong>.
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
      setSiteOptions(opts);
      setDrafts(buildDraftMap(opts));
      setLoading(false);
    });
  }, []);

  const isEntryCustomized = (key: string): boolean => {
    const def = PORTAL_TEXT_DEFINITIONS.find((d) => d.key === key);
    const val = drafts[key];
    if (!def || !val) return false;
    const eqEyebrow = !def.hasEyebrow || val.eyebrow.trim() === (def.defaultEyebrow || '').trim();
    const eqTitle = !def.hasTitle || val.title.trim() === (def.defaultTitle || '').trim();
    const eqDesc =
      !def.hasDescription || val.description.trim() === (def.defaultDescription || '').trim();
    return !(eqEyebrow && eqTitle && eqDesc);
  };

  const customizedCount = useMemo(
    () => PORTAL_TEXT_DEFINITIONS.filter((d) => isEntryCustomized(d.key)).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [drafts]
  );

  const visibleDefinitions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PORTAL_TEXT_DEFINITIONS.filter((def) => {
      if (activeGroup !== 'all' && def.group !== activeGroup) return false;
      if (!q) return true;
      const cur = drafts[def.key];
      return [
        def.adminTitle,
        def.groupLabel,
        def.route,
        def.key,
        cur?.eyebrow || '',
        cur?.title || '',
        cur?.description || '',
      ].some((s) => s.toLowerCase().includes(q));
    });
  }, [activeGroup, search, drafts]);

  const updateField = (
    key: string,
    field: 'eyebrow' | 'title' | 'description',
    value: string
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [key]: {
        eyebrow: prev[key]?.eyebrow ?? '',
        title: prev[key]?.title ?? '',
        description: prev[key]?.description ?? '',
        [field]: value,
      },
    }));
  };

  const handleResetOne = (key: string) => {
    const def = PORTAL_TEXT_DEFINITIONS.find((d) => d.key === key);
    if (!def) return;
    setDrafts((prev) => ({
      ...prev,
      [key]: {
        eyebrow: def.defaultEyebrow || '',
        title: def.defaultTitle || '',
        description: def.defaultDescription || '',
      },
    }));
  };

  const handleResetAll = () => {
    const next: DraftMap = {};
    for (const def of PORTAL_TEXT_DEFINITIONS) {
      next[def.key] = {
        eyebrow: def.defaultEyebrow || '',
        title: def.defaultTitle || '',
        description: def.defaultDescription || '',
      };
    }
    setDrafts(next);
    addNotice({
      type: 'info',
      message: 'Seluruh teks dikembalikan ke bawaan. Klik Simpan Semua Perubahan untuk menerapkan.',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteOptions) return;

    setSaving(true);
    const nextPortalTexts: PortalTextsMap = {};

    for (const def of PORTAL_TEXT_DEFINITIONS) {
      const val = drafts[def.key];
      if (!val) continue;
      const entry: PortalTextEntry = {};
      const cleanEyebrow = val.eyebrow.trim();
      const cleanTitle = val.title.trim();
      const cleanDesc = val.description.trim();

      if (def.hasEyebrow && cleanEyebrow && cleanEyebrow !== (def.defaultEyebrow || '').trim()) {
        entry.eyebrow = cleanEyebrow;
      }
      if (def.hasTitle && cleanTitle && cleanTitle !== (def.defaultTitle || '').trim()) {
        entry.title = cleanTitle;
      }
      if (
        def.hasDescription &&
        cleanDesc &&
        cleanDesc !== (def.defaultDescription || '').trim()
      ) {
        entry.description = cleanDesc;
      }

      if (entry.eyebrow || entry.title || entry.description) {
        nextPortalTexts[def.key] = entry;
      }
    }

    const baseProfile = normalizeChurchProfile(siteOptions.church_profile);
    const profilHeaderDraft = drafts['profil.header'];
    const profilDef = PORTAL_TEXT_DEFINITIONS.find((d) => d.key === 'profil.header');
    const nextChurchProfile = {
      ...baseProfile,
      eyebrow:
        profilHeaderDraft?.eyebrow.trim() || profilDef?.defaultEyebrow || baseProfile.eyebrow,
      page_title:
        profilHeaderDraft?.title.trim() || profilDef?.defaultTitle || baseProfile.page_title,
      page_subtitle:
        profilHeaderDraft?.description.trim() ||
        profilDef?.defaultDescription ||
        baseProfile.page_subtitle,
    };

    const cleanNormalized = normalizePortalTexts(nextPortalTexts);
    const { error } = await saveSiteOptions({
      portal_texts: cleanNormalized,
      church_profile: nextChurchProfile,
    });
    setSaving(false);

    if (error) {
      addNotice({ type: 'error', message: `Gagal menyimpan teks laman: ${error}` });
      return;
    }

    setSiteOptions((prev) =>
      prev
        ? {
            ...prev,
            portal_texts: cleanNormalized,
            church_profile: nextChurchProfile,
          }
        : prev
    );

    addNotice({
      type: 'success',
      message: 'Seluruh teks dan judul halaman portal berhasil disimpan.',
      linkLabel: 'Lihat Portal Publik',
      linkTo: '/',
    });
  };

  if (loading) {
    return (
      <div className="pt-4 text-[13px] text-[#50575e]">
        Memuat pengaturan teks dan judul halaman...
      </div>
    );
  }

  return (
    <div className="pt-4 text-[13px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[23px] font-normal text-[#1d2327] leading-tight">
            Teks &amp; Judul Laman Portal
          </h1>
          <p className="text-[12px] text-[#50575e] mt-0.5">
            Kelola label atas (eyebrow), judul utama, dan keterangan singkat seluruh halaman serta seksi publik di portal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/appearance/homepage"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#c3c4c7] text-[#1d2327] hover:bg-[#f6f7f7] rounded-[3px] text-[12px] font-medium"
          >
            <LayoutTemplate className="w-3.5 h-3.5 text-[#2271b1]" />
            <span>Teks Bagian Beranda</span>
          </Link>
          <Link
            to="/"
            className="px-3 py-1.5 bg-white border border-[#2271b1] text-[#2271b1] hover:bg-[#f0f6fc] rounded-[3px] text-[12px] font-medium"
          >
            Buka Portal Publik
          </Link>
        </div>
      </div>

      {/* Info sinkronisasi */}
      <div className="bg-[#f0f6fc] border border-[#c3c4c7] px-3.5 py-2.5 text-[12px] text-[#1d2327] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Type className="w-4 h-4 text-[#2271b1] shrink-0" />
          <span>
            Anda juga dapat mengeklik tombol <strong>Edit</strong> langsung di sebelah label/judul saat membuka halaman publik mana pun dalam keadaan login.
          </span>
        </div>
        <span className="text-[#50575e] font-mono-num">
          {customizedCount} dari {PORTAL_TEXT_DEFINITIONS.length} bagian disesuaikan
        </span>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        {/* Toolbar Filter & Simpan */}
        <div className="bg-white border border-[#c3c4c7] p-3.5 shadow-[0_1px_1px_rgba(0,0,0,0.04)] space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#646970] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari judul halaman, subjudul, atau rute (/tentang-kami, /wijk...)"
                className="w-full h-8 pl-8 pr-3 border border-[#8c8f94] rounded-[3px] text-[13px] bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-[#8c8f94] text-[#50575e] hover:text-[#1d2327] hover:bg-[#f6f7f7] rounded-[3px] text-[12px] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Semua ke Bawaan</span>
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 bg-[#2271b1] hover:bg-[#135e96] text-white font-semibold rounded-[3px] text-[12px] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Semua Perubahan'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#f0f0f1]">
            <button
              type="button"
              onClick={() => setActiveGroup('all')}
              className={`px-2.5 py-1 rounded-[3px] text-[12px] font-medium border cursor-pointer ${
                activeGroup === 'all'
                  ? 'bg-[#2271b1] border-[#2271b1] text-white'
                  : 'bg-[#f6f7f7] border-[#dcdcde] text-[#1d2327] hover:bg-white'
              }`}
            >
              Semua ({PORTAL_TEXT_DEFINITIONS.length})
            </button>
            {PORTAL_TEXT_GROUPS.map((grp) => {
              const count = PORTAL_TEXT_DEFINITIONS.filter((d) => d.group === grp.key).length;
              const active = activeGroup === grp.key;
              return (
                <button
                  key={grp.key}
                  type="button"
                  onClick={() => setActiveGroup(grp.key)}
                  className={`px-2.5 py-1 rounded-[3px] text-[12px] font-medium border cursor-pointer ${
                    active
                      ? 'bg-[#2271b1] border-[#2271b1] text-white'
                      : 'bg-[#f6f7f7] border-[#dcdcde] text-[#1d2327] hover:bg-white'
                  }`}
                >
                  {grp.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Daftar Kartu Edit */}
        {visibleDefinitions.length === 0 ? (
          <div className="bg-white border border-[#c3c4c7] p-6 text-center text-[#50575e]">
            Tidak ada bagian teks yang cocok dengan filter pencarian.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {visibleDefinitions.map((def) => {
              const val = drafts[def.key] || { eyebrow: '', title: '', description: '' };
              const customized = isEntryCustomized(def.key);
              return (
                <section
                  key={def.key}
                  className="bg-white border border-[#c3c4c7] shadow-[0_1px_1px_rgba(0,0,0,0.04)] flex flex-col justify-between"
                >
                  <div className="px-3.5 py-2.5 border-b border-[#dcdcde] bg-[#f6f7f7] flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-[#2271b1]">
                          {def.groupLabel}
                        </span>
                        <span className="text-[#8c8f94]">&middot;</span>
                        <span className="text-[11px] font-mono-num text-[#646970]">
                          {def.route}
                        </span>
                        {customized && (
                          <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-amber-100 text-amber-900 rounded-[2px]">
                            Diubah
                          </span>
                        )}
                      </div>
                      <h2 className="font-semibold text-[13.5px] text-[#1d2327] mt-0.5">
                        {def.adminTitle}
                      </h2>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Link
                        to={def.route}
                        title={`Buka ${def.route}`}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-white border border-[#c3c4c7] rounded-[3px] text-[#2271b1] hover:bg-[#f0f6fc]"
                      >
                        <span>Lihat</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                      {customized && (
                        <button
                          type="button"
                          onClick={() => handleResetOne(def.key)}
                          title="Kembalikan bagian ini ke teks bawaan"
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-white border border-[#c3c4c7] rounded-[3px] text-[#50575e] hover:text-[#1d2327] cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reset</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="p-3.5 space-y-3">
                    {def.hasEyebrow && (
                      <div>
                        <label className="block text-[11.5px] font-semibold text-[#1d2327] mb-1">
                          Label Atas (Subjudul / Eyebrow)
                        </label>
                        <input
                          type="text"
                          value={val.eyebrow}
                          onChange={(e) => updateField(def.key, 'eyebrow', e.target.value)}
                          placeholder={def.defaultEyebrow}
                          className="w-full h-8 px-2.5 border border-[#8c8f94] rounded-[3px] text-[13px] text-[#1d2327]"
                        />
                      </div>
                    )}

                    {def.hasTitle && (
                      <div>
                        <label className="block text-[11.5px] font-semibold text-[#1d2327] mb-1">
                          Judul Utama / Seksi
                        </label>
                        <input
                          type="text"
                          value={val.title}
                          onChange={(e) => updateField(def.key, 'title', e.target.value)}
                          placeholder={def.defaultTitle}
                          className="w-full h-8 px-2.5 border border-[#8c8f94] rounded-[3px] text-[13px] font-medium text-[#1d2327]"
                        />
                      </div>
                    )}

                    {def.hasDescription && (
                      <div>
                        <label className="block text-[11.5px] font-semibold text-[#1d2327] mb-1">
                          Deskripsi / Keterangan Singkat
                        </label>
                        <textarea
                          rows={2}
                          value={val.description}
                          onChange={(e) => updateField(def.key, 'description', e.target.value)}
                          placeholder={def.defaultDescription}
                          className="w-full p-2 border border-[#8c8f94] rounded-[3px] text-[12.5px] text-[#1d2327] leading-relaxed"
                        />
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* Footer Save Bar */}
        <div className="bg-white border border-[#c3c4c7] px-4 py-3 flex flex-wrap items-center justify-between gap-2 shadow-[0_1px_1px_rgba(0,0,0,0.04)]">
          <span className="text-[12px] text-[#50575e]">
            Menampilkan <strong className="text-[#1d2327]">{visibleDefinitions.length}</strong> bagian teks.
          </span>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-1.5 bg-[#2271b1] hover:bg-[#135e96] text-white font-semibold rounded-[3px] text-[12px] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Menyimpan...' : 'Simpan Semua Perubahan'}
          </button>
        </div>
      </form>
    </div>
  );
}
