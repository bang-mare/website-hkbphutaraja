import React, { createContext, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, RotateCcw, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePublicSite } from '../layouts/PublicLayout';
import { hasCapability } from '../lib/roles';
import { normalizeChurchProfile, saveSiteOptions } from '../lib/publicData';
import {
  normalizePortalTexts,
  PORTAL_TEXT_MAP,
  resolvePortalText,
} from '../lib/portalTexts';
import type { PortalTextEntry, SiteOptionsMap } from '../types/cms';

interface PortalTextEditContextValue {
  canEditPortal: boolean;
  openTextEditor: (key: string) => void;
}

const PortalTextEditContext = createContext<PortalTextEditContextValue>({
  canEditPortal: false,
  openTextEditor: () => {},
});

export function usePortalTextEdit() {
  return useContext(PortalTextEditContext);
}

export function usePortalText(
  key: string,
  fallbackOverrides?: Partial<PortalTextEntry>
) {
  const { options } = usePublicSite();
  return resolvePortalText(options, key, fallbackOverrides);
}

export function PortalTextEditProvider({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();
  const { options, updateSiteOptions } = usePublicSite();

  const canEditPortal =
    hasCapability(profile?.role, 'manage_settings') ||
    hasCapability(profile?.role, 'manage_appearance');

  const primaryColor = options.theme_primary_color || '#0f294a';

  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draftEyebrow, setDraftEyebrow] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!saveSuccess) return;
    const timer = window.setTimeout(() => setSaveSuccess(null), 3500);
    return () => window.clearTimeout(timer);
  }, [saveSuccess]);

  useEffect(() => {
    if (!editingKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditingKey(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingKey]);

  const activeDef = editingKey ? PORTAL_TEXT_MAP.get(editingKey) || null : null;

  const openTextEditor = (key: string) => {
    const def = PORTAL_TEXT_MAP.get(key);
    if (!def || !canEditPortal) return;
    const resolved = resolvePortalText(options, key);
    setDraftEyebrow(resolved.eyebrow);
    setDraftTitle(resolved.title);
    setDraftDescription(resolved.description);
    setSaveError(null);
    setEditingKey(key);
  };

  const persistEntry = async (key: string, nextEntry: PortalTextEntry | null) => {
    setSaving(true);
    setSaveError(null);

    const existing = normalizePortalTexts(options.portal_texts);
    const updatedMap = { ...existing };

    if (!nextEntry) {
      delete updatedMap[key];
    } else {
      const cleaned: PortalTextEntry = {};
      if (nextEntry.eyebrow?.trim()) cleaned.eyebrow = nextEntry.eyebrow.trim();
      if (nextEntry.title?.trim()) cleaned.title = nextEntry.title.trim();
      if (nextEntry.description?.trim()) cleaned.description = nextEntry.description.trim();

      if (cleaned.eyebrow || cleaned.title || cleaned.description) {
        updatedMap[key] = cleaned;
      } else {
        delete updatedMap[key];
      }
    }

    const optionUpdates: Partial<SiteOptionsMap> = {
      portal_texts: updatedMap,
    };

    // Sinkronkan juga church_profile ketika menyunting header halaman Profil
    let nextChurchProfile = options.church_profile;
    if (key === 'profil.header') {
      const baseProfile = normalizeChurchProfile(options.church_profile);
      const def = PORTAL_TEXT_MAP.get('profil.header');
      nextChurchProfile = {
        ...baseProfile,
        eyebrow: nextEntry?.eyebrow?.trim() || def?.defaultEyebrow || baseProfile.eyebrow,
        page_title: nextEntry?.title?.trim() || def?.defaultTitle || baseProfile.page_title,
        page_subtitle:
          nextEntry?.description?.trim() ||
          def?.defaultDescription ||
          baseProfile.page_subtitle,
      };
      optionUpdates.church_profile = nextChurchProfile;
    }

    const { error } = await saveSiteOptions(optionUpdates);
    setSaving(false);

    if (error) {
      setSaveError(error);
      return;
    }

    updateSiteOptions({
      ...options,
      portal_texts: updatedMap,
      church_profile: nextChurchProfile,
    });
    setEditingKey(null);
    setSaveSuccess(
      nextEntry
        ? 'Perubahan teks bagian halaman berhasil disimpan.'
        : 'Teks dikembalikan ke pengaturan bawaan.'
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingKey || !activeDef) return;
    await persistEntry(editingKey, {
      eyebrow: activeDef.hasEyebrow ? draftEyebrow : undefined,
      title: activeDef.hasTitle ? draftTitle : undefined,
      description: activeDef.hasDescription ? draftDescription : undefined,
    });
  };

  const handleReset = async () => {
    if (!editingKey) return;
    await persistEntry(editingKey, null);
  };

  return (
    <PortalTextEditContext.Provider value={{ canEditPortal, openTextEditor }}>
      {saveSuccess && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 max-w-md rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 font-medium shadow-lg flex items-center justify-between gap-3"
        >
          <span>{saveSuccess}</span>
          <button
            type="button"
            onClick={() => setSaveSuccess(null)}
            aria-label="Tutup pemberitahuan"
            className="text-emerald-700 hover:text-emerald-950 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {children}

      {editingKey && activeDef && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          onClick={() => setEditingKey(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="portal-text-edit-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-xl shadow-2xl w-full max-w-lg flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-[#f8fafc]">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.08em] font-semibold text-slate-500">
                  {activeDef.groupLabel}
                </p>
                <h2
                  id="portal-text-edit-modal-title"
                  className="font-display text-lg font-bold text-[#0f172a] truncate"
                >
                  {activeDef.adminTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingKey(null)}
                aria-label="Tutup dialog"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 hover:bg-slate-200/70 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-sm overflow-y-auto max-h-[80dvh]">
              {activeDef.hasEyebrow && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Label Atas (Subjudul / Eyebrow)
                  </label>
                  <input
                    type="text"
                    value={draftEyebrow}
                    onChange={(e) => setDraftEyebrow(e.target.value)}
                    placeholder={activeDef.defaultEyebrow}
                    className="w-full min-h-[42px] px-3 py-2 border border-slate-300 rounded-lg text-[#0f172a]"
                  />
                </div>
              )}

              {activeDef.hasTitle && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Judul Bagian / Laman
                  </label>
                  <input
                    type="text"
                    required
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder={activeDef.defaultTitle}
                    className="w-full min-h-[42px] px-3 py-2 border border-slate-300 rounded-lg text-[#0f172a]"
                  />
                </div>
              )}

              {activeDef.hasDescription && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Deskripsi / Keterangan Singkat
                  </label>
                  <textarea
                    rows={3}
                    value={draftDescription}
                    onChange={(e) => setDraftDescription(e.target.value)}
                    placeholder={activeDef.defaultDescription}
                    className="w-full p-3 border border-slate-300 rounded-lg text-[#0f172a] leading-relaxed"
                  />
                </div>
              )}

              <p className="text-xs text-slate-500 leading-relaxed">
                Seluruh judul dan label halaman portal juga dapat dikelola terpusat melalui{' '}
                <Link
                  to="/admin/appearance/texts"
                  onClick={() => setEditingKey(null)}
                  className="font-semibold underline"
                  style={{ color: primaryColor }}
                >
                  Dasbor &rarr; Tampilan &rarr; Teks &amp; Judul Laman
                </Link>
                .
              </p>

              {saveError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                  {saveError}
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Bawaan</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingKey(null)}
                    className="min-h-[42px] px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    style={{ backgroundColor: primaryColor }}
                    className="min-h-[42px] px-5 py-2 rounded-lg font-semibold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
                  >
                    {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalTextEditContext.Provider>
  );
}

export function PortalEditButton({
  textKey,
  tone = 'light',
  label,
}: {
  textKey: string;
  tone?: 'light' | 'dark';
  label?: string;
}) {
  const { canEditPortal, openTextEditor } = usePortalTextEdit();
  const def = PORTAL_TEXT_MAP.get(textKey);

  if (!canEditPortal || !def) return null;

  const ariaLabel = label || `Edit ${def.adminTitle}`;

  return (
    <button
      type="button"
      onClick={() => openTextEditor(textKey)}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={
        tone === 'dark'
          ? 'inline-flex items-center gap-1 px-2 py-0.5 min-h-[24px] rounded-md border border-amber-300/60 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25 hover:border-amber-200 text-[11px] font-semibold transition-colors shrink-0 cursor-pointer whitespace-nowrap'
          : 'inline-flex items-center gap-1 px-2 py-0.5 min-h-[24px] rounded-md border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 hover:border-amber-400 text-[11px] font-semibold transition-colors shrink-0 cursor-pointer whitespace-nowrap'
      }
    >
      <Pencil className="w-3 h-3" aria-hidden="true" />
      <span>Edit</span>
    </button>
  );
}
