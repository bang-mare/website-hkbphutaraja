import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Flame,
  Globe,
  Images,
  MapPin,
  Megaphone,
  Monitor,
  Paperclip,
  Pencil,
  Plus,
  Smartphone,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { usePublicSite } from '../../layouts/PublicLayout';
import { useAuth } from '../../contexts/AuthContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { hasCapability } from '../../lib/roles';
import { isSafeHttpOrRelativeUrl } from '../../lib/blocks';
import { getMediaProxyUrl } from '../../lib/mediaClient';
import {
  fetchPublicIbadahMinggu,
  fetchPublicPhdLingkungan,
  fetchPublishedPosts,
  getDirectDownloadLinkProps,
  mergeHotlinkAndSeasonalEvents,
  normalizeFeaturedHotlink,
  normalizeHomepageLayout,
  normalizeOgImageUrl,
  normalizeSeasonalSchedules,
  resolvePostExcerpt,
  resolvePostFeaturedImage,
  saveSiteOptions,
} from '../../lib/publicData';
import { PostThumbnail } from '../../components/PostThumbnail';
import { PublicJemaatStatsSection } from '../../components/PublicJemaatStatsSection';
import { MediaPickerModal } from '../../components/admin/MediaPickerModal';
import { createEmptyPublicStats, fetchPublicJemaatStats } from '../../lib/jemaatData';
import type {
  FeaturedHotlinkConfig,
  HomepageSectionConfig,
  HotlinkDownloadItem,
  IbadahMinggu,
  PhdLingkungan,
  PostRecord,
  PublicJemaatStats,
} from '../../types/cms';

function getSafeHotlinkUrl(url?: string): string {
  const safe = isSafeHttpOrRelativeUrl(url);
  if (!safe || safe.startsWith('//')) return '';
  return safe;
}

function getGridClass(columns?: 1 | 2 | 3 | 4, defaultCols: 1 | 2 | 3 | 4 = 3): string {
  const cols = columns || defaultCols;
  switch (cols) {
    case 1:
      return 'grid-cols-1';
    case 2:
      return 'grid-cols-1 md:grid-cols-2';
    case 4:
      return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
    case 3:
    default:
      return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
  }
}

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

function getDateTileParts(dateStr: string): {
  dayNum: string;
  monthShort: string;
  weekdayShort: string;
} {
  if (!dateStr) return { dayNum: '--', monthShort: '---', weekdayShort: '-' };
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { dayNum: '--', monthShort: '---', weekdayShort: dateStr };
  }
  return {
    dayNum: String(parsed.getDate()).padStart(2, '0'),
    monthShort: BULAN_SINGKAT[parsed.getMonth()] || '---',
    weekdayShort: new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(parsed),
  };
}

type HomeEditTarget =
  | 'hero'
  | 'hero_card_title'
  | 'hotlink'
  | 'jemaat_stats'
  | 'schedule'
  | 'seasonal_schedule'
  | 'warta'
  | 'news'
  | 'wijk';

export function PublicHomePage() {
  const { options, wijkList, updateSiteOptions } = usePublicSite();
  const { profile } = useAuth();
  const canEditHomepage =
    hasCapability(profile?.role, 'manage_settings') ||
    hasCapability(profile?.role, 'manage_appearance');

  usePageSeo({
    title: `${options.site_title} — Distrik VI Dairi`,
    description: options.site_tagline,
    siteTitle: options.site_title,
    image: normalizeOgImageUrl(
      options.theme_hero_image_url ||
        '/src/assets/images/church_hero_sanctuary_1795501235668.jpg'
    ),
  });

  const layoutSections = useMemo(
    () => normalizeHomepageLayout(options.homepage_layout),
    [options.homepage_layout]
  );

  const hotlinkConfig = useMemo(
    () => normalizeFeaturedHotlink(options.featured_hotlink),
    [options.featured_hotlink]
  );

  const scheduleLimit = useMemo(() => {
    const cfg = layoutSections.find((s) => s.id === 'schedule');
    return Math.max(1, cfg?.limit ?? 3);
  }, [layoutSections]);

  const wartaLimit = useMemo(() => {
    const cfg = layoutSections.find((s) => s.id === 'warta');
    return Math.max(1, cfg?.limit ?? 3);
  }, [layoutSections]);

  const newsLimit = useMemo(() => {
    const cfg = layoutSections.find((s) => s.id === 'news');
    return Math.max(1, cfg?.limit ?? 4);
  }, [layoutSections]);

  const [ibadahList, setIbadahList] = useState<IbadahMinggu[]>([]);
  const [phdList, setPhdList] = useState<PhdLingkungan[]>([]);
  const [wartaList, setWartaList] = useState<PostRecord[]>([]);
  const [beritaList, setBeritaList] = useState<PostRecord[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [jemaatStats, setJemaatStats] = useState<PublicJemaatStats>(() =>
    createEmptyPublicStats(wijkList)
  );
  const [loadingJemaatStats, setLoadingJemaatStats] = useState(false);
  const [heroImgError, setHeroImgError] = useState(false);

  const [editingTarget, setEditingTarget] = useState<HomeEditTarget | null>(null);
  const [draftSubtitle, setDraftSubtitle] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftCardTitle, setDraftCardTitle] = useState('');
  const [draftHotlinkEnabled, setDraftHotlinkEnabled] = useState(true);
  const [draftHotlinkBadge, setDraftHotlinkBadge] = useState('');
  const [draftHotlinkTitle, setDraftHotlinkTitle] = useState('');
  const [draftHotlinkSubtitle, setDraftHotlinkSubtitle] = useState('');
  const [draftHotlinkEventLabel, setDraftHotlinkEventLabel] = useState('');
  const [draftHotlinkEventUrl, setDraftHotlinkEventUrl] = useState('');
  const [draftHotlinkDownloadLabel, setDraftHotlinkDownloadLabel] = useState('');
  const [draftHotlinkDownloadLinks, setDraftHotlinkDownloadLinks] = useState<HotlinkDownloadItem[]>([]);
  const [hotlinkMediaTarget, setHotlinkMediaTarget] = useState<{
    id: string;
    field: 'mobile_url' | 'desktop_url';
  } | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSuccess, setEditSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!editSuccess) return;
    const timer = window.setTimeout(() => setEditSuccess(null), 3500);
    return () => window.clearTimeout(timer);
  }, [editSuccess]);

  useEffect(() => {
    if (!editingTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditingTarget(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingTarget]);

  const openHomeEditor = (target: HomeEditTarget) => {
    setEditError(null);
    if (target === 'hero') {
      const sec = layoutSections.find((s) => s.id === 'hero');
      setDraftSubtitle(
        sec?.subtitle?.trim() || 'Distrik VI Dairi · Huria Kristen Batak Protestan'
      );
      setDraftTitle(sec?.title?.trim() || '');
      setDraftDescription(
        sec?.description?.trim() ||
          'Melayani persekutuan (Koinonia), kesaksian (Marturia), dan pelayanan kasih (Diakonia) bagi seluruh ruas ni huria yang tersebar di enam lingkungan (Wijk) pelayanan.'
      );
    } else if (target === 'hero_card_title') {
      const heroSec = layoutSections.find((s) => s.id === 'hero');
      setDraftCardTitle(heroSec?.card_title?.trim() || 'Kegiatan Gereja Terdekat');
    } else if (target === 'hotlink') {
      setDraftHotlinkEnabled(hotlinkConfig.enabled);
      setDraftHotlinkBadge(hotlinkConfig.badge || '');
      setDraftHotlinkTitle(hotlinkConfig.title || '');
      setDraftHotlinkSubtitle(hotlinkConfig.subtitle || '');
      setDraftHotlinkEventLabel(hotlinkConfig.event_label || '');
      setDraftHotlinkEventUrl(hotlinkConfig.event_url || '');
      setDraftHotlinkDownloadLabel(hotlinkConfig.download_label || '');
      setDraftHotlinkDownloadLinks(
        (hotlinkConfig.download_links || []).map((item) => ({ ...item }))
      );
    } else {
      const sec = layoutSections.find((s) => s.id === target);
      setDraftSubtitle(sec?.subtitle || '');
      setDraftTitle(sec?.title || '');
    }
    setEditingTarget(target);
  };

  const handleSaveHomeEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTarget) return;
    setSavingEdit(true);
    setEditError(null);

    if (editingTarget === 'hotlink') {
      const cleanEventUrl = draftHotlinkEventUrl.trim();
      if (cleanEventUrl && !getSafeHotlinkUrl(cleanEventUrl)) {
        setSavingEdit(false);
        setEditError('URL tautan acara harus diawali https://, http://, atau jalur internal /...');
        return;
      }

      const cleanedLinks: HotlinkDownloadItem[] = [];
      for (const row of draftHotlinkDownloadLinks) {
        const label = row.label.trim();
        const rawMobile = (row.mobile_url || '').trim();
        const rawDesktop = (row.desktop_url || row.url || '').trim();
        const rawOnline = (row.online_url || '').trim();
        if (!label && !rawMobile && !rawDesktop && !rawOnline) continue;

        const safeMobile = getSafeHotlinkUrl(rawMobile);
        const safeDesktop = getSafeHotlinkUrl(rawDesktop);
        const safeOnline = getSafeHotlinkUrl(rawOnline);

        if (
          (rawMobile && !safeMobile) ||
          (rawDesktop && !safeDesktop) ||
          (rawOnline && !safeOnline)
        ) {
          setSavingEdit(false);
          setEditError(
            `Semua link pada "${label || 'acara'}" harus diawali https://, http://, atau jalur internal /...`
          );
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

      const nextHotlink: FeaturedHotlinkConfig = {
        enabled: draftHotlinkEnabled,
        badge: draftHotlinkBadge.trim(),
        title: draftHotlinkTitle.trim() || 'Perayaan Natal Tahun 2026',
        subtitle: draftHotlinkSubtitle.trim(),
        event_label: draftHotlinkEventLabel.trim() || 'Lihat Acara Natal 2026',
        event_url: cleanEventUrl,
        download_label: draftHotlinkDownloadLabel.trim() || 'Download Acara',
        download_url: '',
        download_links: cleanedLinks,
      };
      const updatedLayout = normalizeHomepageLayout(
        layoutSections.map((sec) =>
          sec.id === 'hotlink'
            ? {
                ...sec,
                enabled: draftHotlinkEnabled,
                title: nextHotlink.title,
                subtitle: nextHotlink.badge || sec.subtitle,
                description: nextHotlink.subtitle || sec.description,
              }
            : sec
        )
      );

      const { error } = await saveSiteOptions({
        featured_hotlink: nextHotlink,
        homepage_layout: updatedLayout,
      });
      setSavingEdit(false);

      if (error) {
        setEditError(error);
        return;
      }

      updateSiteOptions({
        ...options,
        featured_hotlink: nextHotlink,
        homepage_layout: updatedLayout,
      });
      setEditingTarget(null);
      setEditSuccess('Hotlink acara berhasil diperbarui.');
      return;
    }

    const updatedLayout = layoutSections.map((sec) => {
      if (editingTarget === 'hero' && sec.id === 'hero') {
        return {
          ...sec,
          subtitle: draftSubtitle.trim(),
          title: draftTitle.trim(),
          description: draftDescription.trim(),
        };
      }
      if (editingTarget === 'hero_card_title' && sec.id === 'hero') {
        return {
          ...sec,
          card_title: draftCardTitle.trim() || 'Kegiatan Gereja Terdekat',
        };
      }
      if (sec.id === editingTarget) {
        return {
          ...sec,
          subtitle: draftSubtitle.trim() || sec.subtitle,
          title: draftTitle.trim() || sec.title,
        };
      }
      return sec;
    });

    const normalized = normalizeHomepageLayout(updatedLayout);
    const { error } = await saveSiteOptions({ homepage_layout: normalized });
    setSavingEdit(false);

    if (error) {
      setEditError(error);
      return;
    }

    updateSiteOptions({
      ...options,
      homepage_layout: normalized,
    });
    setEditingTarget(null);
    setEditSuccess('Perubahan teks bagian beranda berhasil disimpan.');
  };

  const renderInlineEditButton = (
    target: HomeEditTarget,
    label: string,
    tone: 'light' | 'dark' = 'light'
  ) => {
    if (!canEditHomepage) return null;
    return (
      <button
        type="button"
        onClick={() => openHomeEditor(target)}
        aria-label={label}
        title={label}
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
  };

  const showJemaatStats = useMemo(
    () => layoutSections.some((s) => s.id === 'jemaat_stats' && s.enabled),
    [layoutSections]
  );

  const { todayWibStr, nowWibTimeStr } = useMemo(() => {
    const now = new Date();
    try {
      const dateStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(now);
      const timeStr = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(now);
      return { todayWibStr: dateStr, nowWibTimeStr: timeStr };
    } catch {
      return {
        todayWibStr: now.toISOString().slice(0, 10),
        nowWibTimeStr: now.toISOString().slice(11, 16),
      };
    }
  }, []);

  const isEventFinished = useMemo(
    () => (date?: string, endTime?: string) => {
      if (!date) return false;
      if (date < todayWibStr) return true;
      if (date === todayWibStr && endTime && endTime.trim().length >= 5) {
        return nowWibTimeStr > endTime.trim().slice(0, 5);
      }
      return false;
    },
    [todayWibStr, nowWibTimeStr]
  );

  const activeSeasonalGroups = useMemo(
    () => normalizeSeasonalSchedules(options.seasonal_schedules).filter((g) => g.is_active),
    [options.seasonal_schedules]
  );

  const featuredSeasonalGroups = useMemo(
    () =>
      activeSeasonalGroups
        .filter((g) => g.show_on_home)
        .map((g) => ({
          ...g,
          items: g.items.filter((ev) => !isEventFinished(ev.date, ev.end_time)),
        }))
        .filter((g) => g.items.length > 0),
    [activeSeasonalGroups, isEventFinished]
  );

  const mergedEventResources = useMemo(
    () => mergeHotlinkAndSeasonalEvents(hotlinkConfig, activeSeasonalGroups),
    [hotlinkConfig, activeSeasonalGroups]
  );

  useEffect(() => {
    let active = true;
    setLoadingPosts(true);
    Promise.all([
      fetchPublicIbadahMinggu(Math.max(12, scheduleLimit)),
      fetchPublicPhdLingkungan(),
      fetchPublishedPosts('warta', wartaLimit),
      fetchPublishedPosts('post', Math.max(6, newsLimit)),
    ])
      .then(([ibadah, phd, warta, berita]) => {
        if (!active) return;
        setIbadahList(ibadah);
        setPhdList(phd);
        setWartaList(warta);
        setBeritaList(berita);
      })
      .finally(() => {
        if (active) setLoadingPosts(false);
      });
    return () => {
      active = false;
    };
  }, [scheduleLimit, wartaLimit, newsLimit]);

  useEffect(() => {
    if (!showJemaatStats) return;
    let active = true;
    setLoadingJemaatStats(true);
    fetchPublicJemaatStats(wijkList).then(({ stats }) => {
      if (!active) return;
      setJemaatStats(stats);
      setLoadingJemaatStats(false);
    });
    return () => {
      active = false;
    };
  }, [showJemaatStats, wijkList]);

  const rawPrimary = options.theme_primary_color || '#0f294a';
  const rawAccent = options.theme_accent_color || '#d97706';
  const parseHex = (hex: string): [number, number, number] | null => {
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
  };
  const mixHex = (hexA: string, hexB: string, ratioB: number): string => {
    const a = parseHex(hexA) || [15, 41, 74];
    const b = parseHex(hexB) || [217, 119, 6];
    const t = Math.max(0, Math.min(1, ratioB));
    const r = Math.round(a[0] * (1 - t) + b[0] * t);
    const g = Math.round(a[1] * (1 - t) + b[1] * t);
    const bl = Math.round(a[2] * (1 - t) + b[2] * t);
    return `#${[r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  };
  const primaryColor = parseHex(rawPrimary) ? rawPrimary : '#0f294a';
  const accentColor = parseHex(rawAccent) ? rawAccent : '#d97706';
  const wijkHeaderDark = mixHex(primaryColor, '#050d1a', 0.35);
  const wijkGoldTint = mixHex(accentColor, '#fde68a', 0.45);
  const wijkZebraTint = mixHex(primaryColor, '#ffffff', 0.965);
  const wijkBorderTint = mixHex(primaryColor, '#ffffff', 0.76);
  const primarySoftBg = mixHex(primaryColor, '#ffffff', 0.9);
  const accentSoftBg = mixHex(accentColor, '#ffffff', 0.89);
  const highlightRowBg = mixHex(accentColor, '#ffffff', 0.93);
  const heroImage =
    options.theme_hero_image_url ||
    '/src/assets/images/church_hero_sanctuary_1795501235668.jpg';

  const pengumumanPosts = beritaList.filter((p) =>
    p.terms?.some((t) => t.slug === 'pengumuman')
  );

  const upcomingChurchEvents = useMemo(() => {
    const items: Array<{
      id: string;
      date: string;
      time: string;
      kind: string;
      title: string;
      detail: string;
      isSeasonal?: boolean;
    }> = [];

    ibadahList.forEach((item) => {
      if (!isEventFinished(item.service_date)) {
        items.push({
          id: `ibadah-${item.id}`,
          date: item.service_date,
          time: item.service_time.slice(0, 5),
          kind: 'Ibadah Minggu',
          title: item.title,
          detail: item.preacher
            ? `Pengkhotbah: ${item.preacher}`
            : item.liturgical_week || item.theme || '',
        });
      }
    });

    activeSeasonalGroups.forEach((group) => {
      group.items.forEach((ev) => {
        if (ev.date && !isEventFinished(ev.date, ev.end_time)) {
          items.push({
            id: `musiman-${group.id}-${ev.id}`,
            date: ev.date,
            time: ev.start_time.slice(0, 5),
            kind: group.season_label || 'Kegiatan Musiman',
            title: ev.event_name,
            detail:
              [ev.location, ev.leader_or_pic].filter(Boolean).join(' · ') ||
              ev.notes ||
              '',
            isSeasonal: true,
          });
        }
      });
    });

    phdList.forEach((phd) => {
      if (phd.next_date && !isEventFinished(phd.next_date)) {
        items.push({
          id: `phd-${phd.id}`,
          date: phd.next_date,
          time: phd.service_time.slice(0, 5),
          kind: 'PHD Lingkungan',
          title: phd.wijk?.name ? `PHD Wijk ${phd.wijk.name}` : 'PHD Lingkungan',
          detail: phd.host_family
            ? `Tuan Rumah: ${phd.host_family}`
            : phd.topic || '',
        });
      }
    });

    return items.sort((a, b) => {
      const d = a.date.localeCompare(b.date);
      return d !== 0 ? d : a.time.localeCompare(b.time);
    });
  }, [ibadahList, activeSeasonalGroups, phdList, isEventFinished]);

  const displayedUpcomingEvents = upcomingChurchEvents.slice(0, 1);
  const nextService = ibadahList
    .filter((i) => !isEventFinished(i.service_date))
    .sort((a, b) => a.service_date.localeCompare(b.service_date))[0];

  const renderSection = (section: HomepageSectionConfig) => {
    if (!section.enabled) return null;

    switch (section.id) {
      case 'hero': {
        const isCentered = section.variant === 'centered';
        const heroEyebrow =
          section.subtitle?.trim() || 'Distrik VI Dairi · Huria Kristen Batak Protestan';
        const heroHeading = section.title?.trim() || options.site_title;
        const heroDescription =
          section.description?.trim() ||
          'Melayani persekutuan (Koinonia), kesaksian (Marturia), dan pelayanan kasih (Diakonia) bagi seluruh ruas ni huria yang tersebar di enam lingkungan (Wijk) pelayanan.';

        return (
          <section
            key="hero"
            className="hero-sacred py-10 sm:py-12 lg:py-16"
            style={
              primaryColor.toLowerCase() !== '#0f294a'
                ? {
                    background: `linear-gradient(135deg, #0a1c34 0%, ${primaryColor} 58%, #1e3a8a 100%)`,
                  }
                : undefined
            }
          >
            {isCentered ? (
              <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center flex flex-col items-center">
                <div className="hidden sm:flex flex-wrap items-center justify-center gap-2 mb-2">
                  <p className="text-xs uppercase tracking-[0.14em] font-semibold text-[#fbbf24]">
                    {heroEyebrow}
                  </p>
                  {renderInlineEditButton('hero', 'Edit teks utama Hero', 'dark')}
                </div>
                <h1 className="font-display heading-hero font-bold text-white tracking-tight mb-3 [text-wrap:balance]">
                  {heroHeading}
                </h1>
                <p className="text-base text-white/85 leading-relaxed max-w-2xl mb-4">
                  {heroDescription}
                </p>
                <div
                  className="w-16 h-[2px] mb-5"
                  style={{ backgroundColor: accentColor === '#d97706' ? '#f59e0b' : accentColor }}
                />
                <div className="rounded-xl p-4 sm:p-5 bg-white/[0.08] border border-white/[0.16] mb-6 w-full max-w-2xl text-left">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-[0.1em] font-semibold text-[#fbbf24] mb-1.5">
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span>Ayat Renungan &middot; {options.daily_verse.reference}</span>
                  </div>
                  <p className="font-display italic text-white text-base sm:text-lg leading-relaxed">
                    &ldquo;{options.daily_verse.text}&rdquo;
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full sm:w-auto">
                  <Link
                    to="/jadwal-ibadah"
                    style={{
                      backgroundColor: accentColor,
                      borderColor: accentColor,
                    }}
                    className="btn-gold inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-[15px] rounded-lg whitespace-nowrap"
                  >
                    <span>Lihat Jadwal Ibadah</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/warta"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 border border-white/40 text-white hover:bg-white/10 text-[15px] font-semibold rounded-lg transition-colors whitespace-nowrap"
                  >
                    Warta Jemaat Mingguan
                  </Link>
                </div>
              </div>
            ) : (
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Kolom Kiri: Identitas, Visi & Ayat Renungan */}
                <div className="lg:col-span-7 flex flex-col justify-center min-w-0">
                  <div className="hidden sm:flex flex-wrap items-center gap-2 mb-2">
                    <p className="text-xs uppercase tracking-[0.14em] font-semibold text-[#fbbf24]">
                      {heroEyebrow}
                    </p>
                    {renderInlineEditButton('hero', 'Edit teks utama Hero', 'dark')}
                  </div>
                  <h1 className="font-display heading-hero font-bold text-white tracking-tight mb-3 [text-wrap:balance]">
                    {heroHeading}
                  </h1>
                  <p className="text-base text-white/85 leading-relaxed max-w-2xl mb-4">
                    {heroDescription}
                  </p>
                  <div
                    className="w-16 h-[2px] mb-5"
                    style={{ backgroundColor: accentColor === '#d97706' ? '#f59e0b' : accentColor }}
                  />

                  {/* Ayat Renungan Glass Card */}
                  <div className="rounded-xl p-4 sm:p-5 bg-white/[0.08] border border-white/[0.16] mb-6">
                    <div className="flex items-center gap-2 text-xs uppercase tracking-[0.1em] font-semibold text-[#fbbf24] mb-1.5">
                      <BookOpen className="w-4 h-4 shrink-0" />
                      <span>Ayat Renungan &middot; {options.daily_verse.reference}</span>
                    </div>
                    <p className="font-display italic text-white text-base sm:text-lg leading-relaxed">
                      &ldquo;{options.daily_verse.text}&rdquo;
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                    <Link
                      to="/jadwal-ibadah"
                      style={{
                        backgroundColor: accentColor,
                        borderColor: accentColor,
                      }}
                      className="btn-gold inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-[15px] rounded-lg whitespace-nowrap"
                    >
                      <span>Lihat Jadwal Ibadah</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      to="/warta"
                      className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 border border-white/40 text-white hover:bg-white/10 text-[15px] font-semibold rounded-lg transition-colors whitespace-nowrap"
                    >
                      Warta Jemaat Mingguan
                    </Link>
                  </div>
                </div>

                {/* Kolom Kanan: Kartu Ibadah Minggu Terdekat & Foto Gereja */}
                <div className="lg:col-span-5 min-w-0">
                  <div className="bg-white text-[#0f172a] rounded-xl p-4 sm:p-6 shadow-sm space-y-4">
                    {!heroImgError && heroImage && (
                      <div className="aspect-[16/9] rounded-lg overflow-hidden border border-[#e2e8f0] bg-slate-100">
                        <img
                          src={heroImage}
                          alt={`Ruang Ibadah ${options.site_title}`}
                          referrerPolicy="no-referrer"
                          onError={() => setHeroImgError(true)}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <p className="text-[11px] uppercase tracking-[0.08em] font-semibold text-slate-600">
                          {section.card_title?.trim() || 'Kegiatan Gereja Terdekat'}
                        </p>
                        {renderInlineEditButton(
                          'hero_card_title',
                          'Edit label Kegiatan Gereja Terdekat'
                        )}
                      </div>

                      {displayedUpcomingEvents.length > 0 ? (
                        <ul className="divide-y divide-slate-100">
                          {displayedUpcomingEvents.map((ev) => {
                            const parsed = new Date(`${ev.date}T00:00:00`);
                            const formattedDate = Number.isNaN(parsed.getTime())
                              ? ev.date
                              : new Intl.DateTimeFormat('id-ID', {
                                  weekday: 'long',
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                }).format(parsed);
                            return (
                              <li key={ev.id} className="py-2.5 first:pt-0 last:pb-0 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono-num">
                                  <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                                  <span className="font-semibold" style={{ color: accentColor }}>
                                    {formattedDate} &middot; {ev.time} WIB
                                  </span>
                                  <span aria-hidden="true" className="text-slate-400">&middot;</span>
                                  <span className="font-sans font-medium text-slate-600">
                                    {ev.kind}
                                  </span>
                                </div>
                                <h2 className="font-display text-[17px] font-bold text-[#0f172a] leading-snug">
                                  {ev.title}
                                </h2>
                                {ev.detail && (
                                  <p className="text-xs text-slate-600 line-clamp-1">
                                    {ev.detail}
                                  </p>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      ) : nextService ? (
                        <div className="space-y-1.5">
                          <div
                            className="flex items-center gap-2 text-xs font-semibold font-mono-num"
                            style={{ color: accentColor }}
                          >
                            <Calendar className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {new Intl.DateTimeFormat('id-ID', {
                                weekday: 'long',
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric',
                              }).format(new Date(`${nextService.service_date}T00:00:00`))}{' '}
                              &middot; {nextService.service_time.slice(0, 5)} WIB
                            </span>
                          </div>
                          <h2 className="font-display text-lg font-bold text-[#0f172a]">
                            {nextService.title}
                          </h2>
                          {nextService.liturgical_week && (
                            <p className="text-xs font-medium text-slate-600">
                              {nextService.liturgical_week}
                            </p>
                          )}
                          <p className="text-[15px] text-slate-700 leading-relaxed">
                            {nextService.preacher ? `Pengkhotbah: ${nextService.preacher}. ` : ''}
                            {nextService.theme ||
                              'Mari bersekutu memuji Tuhan bersama seluruh keluarga jemaat.'}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-3 py-2 border-b border-slate-100">
                            <div>
                              <p className="font-semibold text-[15px] text-[#0f172a]">
                                Ibadah Pagi &amp; Sekolah Minggu
                              </p>
                              <p className="text-xs text-slate-600">Setiap Hari Minggu</p>
                            </div>
                            <span
                              className="font-mono-num text-xs font-semibold shrink-0"
                              style={{ color: accentColor }}
                            >
                              08.00 WIB
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-3 py-1">
                            <div>
                              <p className="font-semibold text-[15px] text-[#0f172a]">
                                Ibadah Minggu Siang (Utama)
                              </p>
                              <p className="text-xs text-slate-600">Gereja Induk Hutaraja</p>
                            </div>
                            <span
                              className="font-mono-num text-xs font-semibold shrink-0"
                              style={{ color: accentColor }}
                            >
                              10.30 WIB
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {featuredSeasonalGroups.length > 0 &&
                      !displayedUpcomingEvents.some((ev) => ev.isSeasonal) && (
                        <div className="pt-3 border-t border-slate-200 space-y-1">
                          <p className="text-[11px] uppercase tracking-[0.08em] font-semibold" style={{ color: accentColor }}>
                            Kegiatan Musiman Aktif
                          </p>
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#0f172a] truncate">
                              {featuredSeasonalGroups[0].title}
                            </span>
                            <Link
                              to="/jadwal-ibadah#kegiatan-musiman"
                              className="font-semibold hover:underline shrink-0"
                              style={{ color: primaryColor }}
                            >
                              Daftar ({featuredSeasonalGroups[0].items.length}) &rarr;
                            </Link>
                          </div>
                        </div>
                      )}

                    <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-600">Jadwal ibadah, musiman &amp; PHD</span>
                      <Link
                        to="/jadwal-ibadah"
                        className="inline-flex items-center min-h-[44px] sm:min-h-0 font-semibold hover:underline"
                        style={{ color: primaryColor }}
                      >
                        Buka Jadwal &rarr;
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        );
      }

      case 'hotlink': {
        if (!hotlinkConfig.enabled && !canEditHomepage) return null;

        const safeEventUrl = getSafeHotlinkUrl(hotlinkConfig.event_url);
        const isInternalEvent =
          safeEventUrl.startsWith('/') && !safeEventUrl.startsWith('/api/');
        const eventLabel = hotlinkConfig.event_label?.trim() || 'Lihat Acara Natal 2026';
        const downloadLabel = hotlinkConfig.download_label?.trim() || 'Download Acara';
        const badgeText = hotlinkConfig.badge?.trim() || 'ACARA SPESIAL · DESEMBER 2026';

        const combinedEventLinks = mergedEventResources.combinedEvents.filter(
          (ev) => !isEventFinished(ev.date, ev.endTime)
        );
        const hasEventLinks = combinedEventLinks.length > 0;

        return (
          <section
            key="hotlink"
            aria-label={hotlinkConfig.title}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6"
          >
            <div className="relative pt-2.5 sm:pt-3">
              {/* Floating HOT Sticker overlapping top edge */}
              {hotlinkConfig.enabled && (
                <div
                  aria-label="Acara unggulan terbaru"
                  className="hotlink-sticker pointer-events-none select-none absolute top-0 right-4 sm:right-6 z-20 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.12em] text-white border-2 border-white shadow-md"
                  style={{
                    background: `linear-gradient(135deg, ${accentColor} 0%, ${mixHex(accentColor, '#f59e0b', 0.45)} 100%)`,
                  }}
                >
                  <Flame className="hotlink-flame w-3.5 h-3.5 shrink-0 fill-amber-100 text-white" aria-hidden="true" />
                  <span>HOT · 2026</span>
                </div>
              )}

              <div
                className={`hotlink-shimmer relative overflow-hidden rounded-2xl border border-white/15 ${
                  hotlinkConfig.enabled ? 'hotlink-banner-glow' : 'opacity-70 border-dashed shadow-lg'
                }`}
                style={{
                  background: `linear-gradient(125deg, ${wijkHeaderDark} 0%, ${primaryColor} 62%, ${mixHex(primaryColor, accentColor, 0.22)} 100%)`,
                  borderTopWidth: '4px',
                  borderTopColor: accentColor,
                }}
              >
                {/* Decorative subtle navy-gold radial glow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full opacity-15 blur-3xl"
                  style={{ backgroundColor: accentColor }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-24 left-12 w-60 h-60 rounded-full opacity-20 blur-3xl"
                  style={{ backgroundColor: mixHex(primaryColor, '#3b82f6', 0.45) }}
                />

                <div className="relative z-10 p-5 sm:p-7 lg:p-8 space-y-5">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
                    <div className="min-w-0 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2.5 mb-2">
                        <span
                          className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-[0.14em]"
                          style={{ color: wijkGoldTint }}
                        >
                          <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
                            <span
                              className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                              style={{ backgroundColor: wijkGoldTint }}
                            />
                            <span
                              className="relative inline-flex rounded-full h-2.5 w-2.5"
                              style={{ backgroundColor: accentColor }}
                            />
                          </span>
                          <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{badgeText}</span>
                        </span>
                        {!hotlinkConfig.enabled && canEditHomepage && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-black/35 border border-white/25 text-[11px] font-semibold text-white">
                            Nonaktif (Hanya Admin)
                          </span>
                        )}
                        {renderInlineEditButton('hotlink', 'Edit Hotlink Acara Natal 2026', 'dark')}
                      </div>

                      <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight tracking-tight">
                        {hotlinkConfig.title}
                      </h2>

                      {hotlinkConfig.subtitle && (
                        <p className="mt-2 text-sm sm:text-[15px] text-slate-100/90 leading-relaxed">
                          {hotlinkConfig.subtitle}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                      {safeEventUrl &&
                        (isInternalEvent ? (
                          <Link
                            to={safeEventUrl}
                            className="btn-gold hotlink-btn-sheen inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-lg font-bold text-sm sm:text-[15px] shadow-md transition-all hover:brightness-95 whitespace-nowrap"
                            style={{ backgroundColor: accentColor, borderColor: accentColor }}
                          >
                            <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{eventLabel}</span>
                            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                          </Link>
                        ) : (
                          <a
                            href={safeEventUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-gold hotlink-btn-sheen inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-lg font-bold text-sm sm:text-[15px] shadow-md transition-all hover:brightness-95 whitespace-nowrap"
                            style={{ backgroundColor: accentColor, borderColor: accentColor }}
                          >
                            <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{eventLabel}</span>
                            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                          </a>
                        ))}

                      {!hasEventLinks &&
                        (canEditHomepage ? (
                          <button
                            type="button"
                            onClick={() => openHomeEditor('hotlink')}
                            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-lg font-semibold text-sm bg-white/15 border border-white/45 text-white hover:bg-white/25 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <Download className="w-4 h-4 shrink-0" style={{ color: wijkGoldTint }} aria-hidden="true" />
                            <span>Tambah Link Mobile / Desktop / Online</span>
                          </button>
                        ) : (
                          <span
                            aria-disabled="true"
                            title="Berkas unduhan & tertib acara online akan segera tersedia."
                            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-lg font-semibold text-sm bg-white/12 border border-white/30 text-white/85 whitespace-nowrap select-none"
                          >
                            <Download className="w-4 h-4 shrink-0" style={{ color: wijkGoldTint }} aria-hidden="true" />
                            <span>{downloadLabel} (Segera)</span>
                          </span>
                        ))}
                    </div>
                  </div>

                  {hasEventLinks && (
                    <div className="pt-4 border-t border-white/15 space-y-3">
                      <p
                        className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em]"
                        style={{ color: wijkGoldTint }}
                      >
                        <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {downloadLabel.toLowerCase().includes('tertib acara')
                            ? `${downloadLabel} (${combinedEventLinks.length})`
                            : `${downloadLabel} & Tertib Acara Online (${combinedEventLinks.length})`}
                        </span>
                      </p>
                      <div
                        className={`grid gap-3 items-stretch ${
                          combinedEventLinks.length === 1
                            ? 'grid-cols-1'
                            : 'grid-cols-1 md:grid-cols-2'
                        }`}
                      >
                        {combinedEventLinks.map((ev) => {
                          const isInternalOnline =
                            ev.onlineUrl.startsWith('/') && !ev.onlineUrl.startsWith('/api/');
                          return (
                            <div
                              key={ev.id}
                              className="rounded-xl bg-white p-4 sm:p-5 shadow-sm border flex flex-col justify-between gap-3.5 min-w-0 h-full transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                              style={{ borderColor: wijkBorderTint }}
                            >
                              <div className="flex items-start justify-between gap-2.5">
                                <h3
                                  className="font-display font-bold text-base sm:text-[17px] leading-snug"
                                  style={{ color: primaryColor }}
                                >
                                  {ev.label}
                                </h3>
                                <span
                                  className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border"
                                  style={{
                                    backgroundColor: accentSoftBg,
                                    borderColor: mixHex(accentColor, '#fde68a', 0.55),
                                    color: mixHex(accentColor, '#78350f', 0.35),
                                  }}
                                >
                                  <span
                                    className="w-1.5 h-1.5 rounded-full animate-pulse"
                                    style={{ backgroundColor: accentColor }}
                                    aria-hidden="true"
                                  />
                                  <span>Aktif</span>
                                </span>
                              </div>
                              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 pt-2 border-t border-slate-100 mt-auto">
                                {(() => {
                                  const mProps = getDirectDownloadLinkProps(ev.mobileUrl);
                                  if (!mProps) return null;
                                  return (
                                    <a
                                      href={mProps.href}
                                      target={mProps.target}
                                      rel={mProps.rel}
                                      download={mProps.download}
                                      className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg text-xs sm:text-[13px] font-bold text-white transition-opacity hover:opacity-90 whitespace-nowrap"
                                      style={{ backgroundColor: primaryColor }}
                                    >
                                      <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                      <span>Versi Mobile</span>
                                      <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    </a>
                                  );
                                })()}
                                {(() => {
                                  const dProps = getDirectDownloadLinkProps(ev.desktopUrl);
                                  if (!dProps) return null;
                                  return (
                                    <a
                                      href={dProps.href}
                                      target={dProps.target}
                                      rel={dProps.rel}
                                      download={dProps.download}
                                      className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border text-xs sm:text-[13px] font-bold transition-opacity hover:opacity-90 whitespace-nowrap"
                                      style={{
                                        backgroundColor: primarySoftBg,
                                        borderColor: wijkBorderTint,
                                        color: primaryColor,
                                      }}
                                    >
                                      <Monitor className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                      <span>Versi Desktop</span>
                                      <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    </a>
                                  );
                                })()}
                                {ev.onlineUrl &&
                                  (isInternalOnline ? (
                                    <Link
                                      to={ev.onlineUrl}
                                      className="btn-gold inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg text-xs sm:text-[13px] font-bold transition-all hover:brightness-95 whitespace-nowrap"
                                      style={{ backgroundColor: accentColor, borderColor: accentColor }}
                                    >
                                      <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                      <span>Tertib Acara Online</span>
                                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    </Link>
                                  ) : (
                                    <a
                                      href={ev.onlineUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="btn-gold inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg text-xs sm:text-[13px] font-bold transition-all hover:brightness-95 whitespace-nowrap"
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
              </div>
            </div>
          </section>
        );
      }

      case 'quick_links':
        return (
          <section key="quick_links" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6">
            <div
              className="rounded-xl overflow-hidden border bg-white shadow-xs grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100"
              style={{
                borderColor: wijkBorderTint,
                borderTop: `3px solid ${primaryColor}`,
              }}
            >
              <Link
                to="/warta"
                className="group px-3.5 py-2.5 sm:p-4 flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2 transition-colors hover:bg-slate-50/90 min-h-[54px]"
              >
                <span
                  className="w-9 h-9 rounded-lg inline-flex items-center justify-center shrink-0"
                  style={{ backgroundColor: primarySoftBg, color: primaryColor }}
                >
                  <FileText className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[14.5px] sm:text-base text-[#0f172a] group-hover:underline leading-snug">
                    Warta Jemaat
                  </div>
                  <p className="text-xs sm:text-[13.5px] text-slate-600 line-clamp-1 sm:line-clamp-2 leading-snug mt-0.5">
                    Baca Tingting mingguan &amp; unduh PDF resmi huria.
                  </p>
                </div>
                <ArrowRight
                  className="w-4 h-4 shrink-0 text-slate-400 sm:hidden"
                  aria-hidden="true"
                />
              </Link>

              <Link
                to="/jadwal-ibadah"
                className="group px-3.5 py-2.5 sm:p-4 flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2 transition-colors hover:bg-amber-50/40 min-h-[54px]"
              >
                <span
                  className="w-9 h-9 rounded-lg inline-flex items-center justify-center shrink-0"
                  style={{ backgroundColor: accentSoftBg, color: accentColor }}
                >
                  <Calendar className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[14.5px] sm:text-base text-[#0f172a] group-hover:underline leading-snug">
                    Jadwal Ibadah &amp; PHD
                  </div>
                  <p className="text-xs sm:text-[13.5px] text-slate-600 line-clamp-1 sm:line-clamp-2 leading-snug mt-0.5">
                    Kebaktian Minggu dan tuan rumah enam lingkungan.
                  </p>
                </div>
                <ArrowRight
                  className="w-4 h-4 shrink-0 text-slate-400 sm:hidden"
                  aria-hidden="true"
                />
              </Link>

              <Link
                to="/galeri"
                className="group px-3.5 py-2.5 sm:p-4 flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2 transition-colors hover:bg-slate-50/90 min-h-[54px]"
              >
                <span
                  className="w-9 h-9 rounded-lg inline-flex items-center justify-center shrink-0"
                  style={{ backgroundColor: primarySoftBg, color: primaryColor }}
                >
                  <Images className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[14.5px] sm:text-base text-[#0f172a] group-hover:underline leading-snug">
                    Galeri &amp; Berita Huria
                  </div>
                  <p className="text-xs sm:text-[13.5px] text-slate-600 line-clamp-1 sm:line-clamp-2 leading-snug mt-0.5">
                    Dokumentasi persekutuan, katekisasi, dan berita.
                  </p>
                </div>
                <ArrowRight
                  className="w-4 h-4 shrink-0 text-slate-400 sm:hidden"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </section>
        );

      case 'announcements':
        if (pengumumanPosts.length === 0) return null;
        return (
          <section key="announcements" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5">
            <div
              className="rounded-xl border px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
              style={{
                backgroundColor: highlightRowBg,
                borderColor: mixHex(accentColor, '#ffffff', 0.65),
              }}
            >
              <div className="flex items-start sm:items-center gap-2 min-w-0">
                <Megaphone className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" style={{ color: accentColor }} />
                <div className="min-w-0">
                  <span className="font-semibold text-[#0f172a] mr-1.5">
                    {section.title || 'Pengumuman'}:
                  </span>
                  <Link
                    to={`/berita/${pengumumanPosts[0].slug}`}
                    className="text-slate-800 hover:underline font-medium break-words"
                  >
                    {pengumumanPosts[0].title}
                  </Link>
                </div>
              </div>
              <Link
                to={`/berita/${pengumumanPosts[0].slug}`}
                className="inline-flex items-center min-h-[36px] sm:min-h-0 text-xs sm:text-sm font-semibold hover:underline shrink-0 whitespace-nowrap"
                style={{ color: primaryColor }}
              >
                Baca selengkapnya &rarr;
              </Link>
            </div>
          </section>
        );

      case 'jemaat_stats':
        return (
          <section key="jemaat_stats" className="py-6 sm:py-8 border-t border-[#e2e8f0]/80">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <PublicJemaatStatsSection
                stats={jemaatStats}
                loading={loadingJemaatStats}
                primaryColor={primaryColor}
                accentColor={accentColor}
                subtitle={section.subtitle || 'Statistik Ruas Ni Huria (Aktif)'}
                title={section.title || 'Skala Pelayanan & Demografi Jemaat'}
                showCtaBar
                headerEditControl={renderInlineEditButton(
                  'jemaat_stats',
                  'Edit label dan judul Statistik Jemaat',
                  'dark'
                )}
              />
            </div>
          </section>
        );

      case 'schedule': {
        const displayedIbadah = ibadahList
          .filter((i) => !isEventFinished(i.service_date))
          .slice(0, scheduleLimit);
        return (
          <section key="schedule" className="py-6 sm:py-8">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-end justify-between gap-3 mb-3.5 sm:mb-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-0.5">
                    <p
                      className="text-[11px] uppercase tracking-[0.08em] font-semibold"
                      style={{ color: accentColor }}
                    >
                      {section.subtitle || 'Jadwal Pelayanan Terdekat'}
                    </p>
                    {renderInlineEditButton(
                      'schedule',
                      'Edit label dan judul Jadwal Pelayanan Terdekat'
                    )}
                  </div>
                  <h2 className="font-display heading-section font-bold text-[#0f172a] leading-tight">
                    {section.title || 'Ibadah Minggu & Kategorial'}
                  </h2>
                </div>
                <Link
                  to="/jadwal-ibadah"
                  className="inline-flex items-center min-h-[38px] sm:min-h-0 text-xs sm:text-[14px] font-semibold hover:underline shrink-0 whitespace-nowrap"
                  style={{ color: primaryColor }}
                >
                  <span className="sm:hidden">Lengkap &rarr;</span>
                  <span className="hidden sm:inline">Lihat jadwal lengkap &amp; PHD Wijk &rarr;</span>
                </Link>
              </div>

              {displayedIbadah.length > 0 ? (
                <div
                  className="rounded-xl overflow-hidden border bg-white shadow-xs"
                  style={{
                    borderColor: wijkBorderTint,
                    borderTop: `3px solid ${primaryColor}`,
                  }}
                >
                  {/* Daftar Padat Mobile (< 768px) */}
                  <div className="divide-y divide-slate-100 md:hidden">
                    {displayedIbadah.map((item, idx) => {
                      const dp = getDateTileParts(item.service_date);
                      const isFirst = idx === 0;
                      return (
                        <div
                          key={item.id}
                          className="px-3.5 py-2.5 flex items-start gap-3"
                          style={{
                            backgroundColor: isFirst
                              ? highlightRowBg
                              : idx % 2 === 1
                              ? wijkZebraTint
                              : '#ffffff',
                          }}
                        >
                          <div
                            className="w-10 h-10 rounded-lg flex flex-col items-center justify-center shrink-0 border"
                            style={
                              isFirst
                                ? {
                                    backgroundColor: accentColor,
                                    borderColor: accentColor,
                                    color: '#ffffff',
                                  }
                                : {
                                    backgroundColor: primarySoftBg,
                                    borderColor: wijkBorderTint,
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
                          <div className="min-w-0 flex-1">
                            <div className="text-[11.5px] font-mono-num flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-slate-700 capitalize">
                                {dp.weekdayShort}
                              </span>
                              <span aria-hidden="true" className="text-slate-400">
                                &middot;
                              </span>
                              <span className="font-bold" style={{ color: accentColor }}>
                                {item.service_time.slice(0, 5)} WIB
                              </span>
                              {item.liturgical_week && (
                                <>
                                  <span aria-hidden="true" className="text-slate-400">
                                    &middot;
                                  </span>
                                  <span className="font-sans text-slate-500 truncate">
                                    {item.liturgical_week}
                                  </span>
                                </>
                              )}
                            </div>
                            <h3 className="font-display text-[15.5px] font-bold text-[#0f172a] leading-snug mt-0.5">
                              {item.title}
                            </h3>
                            <p className="text-xs text-slate-600 line-clamp-1 mt-0.5">
                              {item.preacher ? `Pengkhotbah: ${item.preacher} · ` : ''}
                              {item.theme || 'Mari bersekutu memuji Tuhan bersama seluruh keluarga.'}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Matriks Desktop (>= 768px) */}
                  <div className={`hidden md:grid ${getGridClass(section.columns, 3)} bg-slate-200 gap-px`}>
                    {displayedIbadah.map((item, idx) => {
                      const dp = getDateTileParts(item.service_date);
                      const isFirst = idx === 0;
                      return (
                        <div
                          key={item.id}
                          className="p-4 sm:p-5 flex flex-col justify-between gap-2.5"
                          style={{
                            backgroundColor: isFirst
                              ? highlightRowBg
                              : idx % 2 === 1
                              ? wijkZebraTint
                              : '#ffffff',
                          }}
                        >
                          <div className="flex items-start gap-3">
                            <div
                              className="w-10 h-10 rounded-lg flex flex-col items-center justify-center shrink-0 border"
                              style={
                                isFirst
                                  ? {
                                      backgroundColor: accentColor,
                                      borderColor: accentColor,
                                      color: '#ffffff',
                                    }
                                  : {
                                      backgroundColor: primarySoftBg,
                                      borderColor: wijkBorderTint,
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
                            <div className="min-w-0">
                              <div className="text-xs font-semibold font-mono-num" style={{ color: accentColor }}>
                                {dp.weekdayShort} &middot; {item.service_time.slice(0, 5)} WIB
                              </div>
                              <h3 className="font-display text-[17px] font-bold text-[#0f172a] leading-snug mt-0.5">
                                {item.title}
                              </h3>
                              {item.liturgical_week && (
                                <p className="text-xs text-slate-500 mt-0.5">{item.liturgical_week}</p>
                              )}
                            </div>
                          </div>
                          <p className="text-[13.5px] text-slate-700 leading-snug line-clamp-2 pt-2 border-t border-slate-100">
                            {item.preacher ? `Pengkhotbah: ${item.preacher}. ` : ''}
                            {item.theme || 'Mari bersekutu memuji Tuhan bersama seluruh keluarga jemaat.'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div
                  className="rounded-xl overflow-hidden border bg-white shadow-xs grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100"
                  style={{
                    borderColor: wijkBorderTint,
                    borderTop: `3px solid ${primaryColor}`,
                  }}
                >
                  <div className="p-4 sm:p-5">
                    <div className="flex items-center gap-2 text-xs font-semibold mb-1 font-mono-num" style={{ color: accentColor }}>
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>08.00 WIB</span>
                    </div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#0f172a] mb-0.5">
                      Ibadah Minggu Pagi &amp; Sekolah Minggu
                    </h3>
                    <p className="text-xs sm:text-[14px] text-slate-600 leading-snug">
                      Kebaktian umum pagi dan ibadah anak-anak setiap hari Minggu.
                    </p>
                  </div>
                  <div className="p-4 sm:p-5" style={{ backgroundColor: wijkZebraTint }}>
                    <div className="flex items-center gap-2 text-xs font-semibold mb-1 font-mono-num" style={{ color: accentColor }}>
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>10.30 WIB</span>
                    </div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#0f172a] mb-0.5">
                      Ibadah Minggu Siang (Utama)
                    </h3>
                    <p className="text-xs sm:text-[14px] text-slate-600 leading-snug">
                      Kebaktian utama disertai paduan suara huria dan koor lingkungan.
                    </p>
                  </div>
                  <div className="p-4 sm:p-5">
                    <div className="flex items-center gap-2 text-xs font-semibold mb-1" style={{ color: accentColor }}>
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span>Tengah Minggu</span>
                    </div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#0f172a] mb-0.5">
                      PHD Lingkungan (Wijk)
                    </h3>
                    <p className="text-xs sm:text-[14px] text-slate-600 leading-snug">
                      Partangiangan di rumah keluarga jemaat pada 6 lingkungan.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        );
      }

      case 'seasonal_schedule': {
        if (featuredSeasonalGroups.length === 0) return null;
        const itemLimit = Math.max(1, section.limit ?? 4);
        return (
          <section key="seasonal_schedule" className="py-6 sm:py-8 border-t border-[#e2e8f0]/80">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3.5">
              <div className="flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-0.5">
                    <p
                      className="text-[11px] uppercase tracking-[0.08em] font-semibold"
                      style={{ color: accentColor }}
                    >
                      {section.subtitle || 'Agenda Khusus & Perayaan Huria'}
                    </p>
                    {renderInlineEditButton(
                      'seasonal_schedule',
                      'Edit label dan judul Agenda Khusus & Perayaan Huria'
                    )}
                  </div>
                  <h2 className="font-display heading-section font-bold text-[#0f172a] leading-tight">
                    {section.title || 'Jadwal Kegiatan Musiman'}
                  </h2>
                </div>
                <Link
                  to="/jadwal-ibadah#kegiatan-musiman"
                  className="inline-flex items-center min-h-[38px] sm:min-h-0 text-xs sm:text-[14px] font-semibold hover:underline shrink-0 whitespace-nowrap"
                  style={{ color: primaryColor }}
                >
                  <span className="sm:hidden">Semua jadwal &rarr;</span>
                  <span className="hidden sm:inline">Lihat semua jadwal musiman &rarr;</span>
                </Link>
              </div>

              <div className="space-y-4">
                {featuredSeasonalGroups.slice(0, 2).map((group) => {
                  const visibleEvs = group.items.slice(0, itemLimit);
                  return (
                    <div
                      key={group.id}
                      className="rounded-xl overflow-hidden border bg-white shadow-xs"
                      style={{ borderColor: wijkBorderTint }}
                    >
                      {/* Header Berwarna Tema */}
                      <div
                        className="px-4 py-3 sm:px-5 sm:py-3.5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
                        style={{
                          background: `linear-gradient(125deg, ${wijkHeaderDark} 0%, ${primaryColor} 72%, ${mixHex(
                            primaryColor,
                            accentColor,
                            0.18
                          )} 100%)`,
                          borderBottom: `2px solid ${accentColor}`,
                        }}
                      >
                        <div className="min-w-0">
                          {group.season_label && (
                            <p
                              className="text-[11px] font-semibold tracking-[0.04em]"
                              style={{ color: wijkGoldTint }}
                            >
                              {group.season_label} &middot;{' '}
                              <span className="font-mono-num">{group.items.length} kegiatan</span>
                            </p>
                          )}
                          <h3 className="font-display text-[17px] sm:text-xl font-bold text-white leading-snug">
                            {group.title}
                          </h3>
                        </div>
                        <Link
                          to="/jadwal-ibadah#kegiatan-musiman"
                          className="inline-flex items-center min-h-[34px] sm:min-h-0 text-xs sm:text-sm font-semibold hover:underline shrink-0 whitespace-nowrap"
                          style={{ color: wijkGoldTint }}
                        >
                          Daftar lengkap ({group.items.length}) &rarr;
                        </Link>
                      </div>

                      {/* Mobile Padat tanpa Kotak Bersarang (< 768px) */}
                      <div className="divide-y divide-slate-100 md:hidden">
                        {visibleEvs.map((ev, idx) => {
                          const dp = getDateTileParts(ev.date);
                          const isFirst = idx === 0;
                          return (
                            <div
                              key={ev.id}
                              className="px-3.5 py-2.5 flex items-center gap-3"
                              style={{
                                backgroundColor: isFirst
                                  ? highlightRowBg
                                  : idx % 2 === 1
                                  ? wijkZebraTint
                                  : '#ffffff',
                              }}
                            >
                              <div
                                className="w-10 h-10 rounded-lg flex flex-col items-center justify-center shrink-0 border"
                                style={
                                  isFirst
                                    ? {
                                        backgroundColor: accentColor,
                                        borderColor: accentColor,
                                        color: '#ffffff',
                                      }
                                    : {
                                        backgroundColor: primarySoftBg,
                                        borderColor: wijkBorderTint,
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
                              <div className="min-w-0 flex-1">
                                <div className="text-[11.5px] font-mono-num flex items-center gap-1.5">
                                  <span className="font-semibold text-slate-700 capitalize">
                                    {dp.weekdayShort}
                                  </span>
                                  <span aria-hidden="true" className="text-slate-400">
                                    &middot;
                                  </span>
                                  <span className="font-bold" style={{ color: accentColor }}>
                                    {ev.start_time.slice(0, 5)} WIB
                                  </span>
                                </div>
                                <p className="font-semibold text-[14px] text-[#0f172a] leading-snug line-clamp-1 mt-0.5">
                                  {ev.event_name}
                                </p>
                                {ev.location && (
                                  <p className="text-xs text-slate-600 truncate">
                                    {ev.location}
                                  </p>
                                )}
                                {(() => {
                                  const links = mergedEventResources.getLinksForSeasonalItem(ev);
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
                                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-white transition-opacity hover:opacity-90"
                                          style={{ backgroundColor: primaryColor }}
                                        >
                                          <Smartphone className="w-3 h-3 shrink-0" aria-hidden="true" />
                                          <span>Mobile</span>
                                          <Download className="w-3 h-3 shrink-0" aria-hidden="true" />
                                        </a>
                                      )}
                                      {dProps && (
                                        <a
                                          href={dProps.href}
                                          target={dProps.target}
                                          rel={dProps.rel}
                                          download={dProps.download}
                                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold transition-opacity hover:opacity-90"
                                          style={{
                                            backgroundColor: primarySoftBg,
                                            borderColor: wijkBorderTint,
                                            color: primaryColor,
                                          }}
                                        >
                                          <Monitor className="w-3 h-3 shrink-0" aria-hidden="true" />
                                          <span>Desktop</span>
                                          <Download className="w-3 h-3 shrink-0" aria-hidden="true" />
                                        </a>
                                      )}
                                      {oUrl &&
                                        (isInternalOnline ? (
                                          <Link
                                            to={oUrl}
                                            className="btn-gold inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition-all hover:brightness-95"
                                            style={{ backgroundColor: accentColor, borderColor: accentColor }}
                                          >
                                            <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
                                            <span>Online</span>
                                          </Link>
                                        ) : (
                                          <a
                                            href={oUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="btn-gold inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition-all hover:brightness-95"
                                            style={{ backgroundColor: accentColor, borderColor: accentColor }}
                                          >
                                            <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
                                            <span>Online</span>
                                            <ExternalLink className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                                          </a>
                                        ))}
                                    </div>
                                  );
                                })()}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Grid Matriks Desktop (>= 768px) */}
                      <div className={`hidden md:grid ${getGridClass(section.columns, 4)} bg-slate-200 gap-px`}>
                        {visibleEvs.map((ev, idx) => {
                          const dp = getDateTileParts(ev.date);
                          const isFirst = idx === 0;
                          return (
                            <div
                              key={ev.id}
                              className="p-3.5 sm:p-4 flex flex-col justify-between gap-2"
                              style={{
                                backgroundColor: isFirst
                                  ? highlightRowBg
                                  : idx % 2 === 1
                                  ? wijkZebraTint
                                  : '#ffffff',
                              }}
                            >
                              <div className="flex items-start gap-2.5">
                                <div
                                  className="w-9 h-9 rounded-lg flex flex-col items-center justify-center shrink-0 border"
                                  style={
                                    isFirst
                                      ? {
                                          backgroundColor: accentColor,
                                          borderColor: accentColor,
                                          color: '#ffffff',
                                        }
                                      : {
                                          backgroundColor: primarySoftBg,
                                          borderColor: wijkBorderTint,
                                          color: primaryColor,
                                        }
                                  }
                                >
                                  <span className="font-mono-num text-xs font-bold leading-none">
                                    {dp.dayNum}
                                  </span>
                                  <span className="text-[8.5px] font-bold tracking-[0.05em] mt-0.5 leading-none">
                                    {dp.monthShort}
                                  </span>
                                </div>
                                <div className="min-w-0">
                                  <div
                                    className="text-[11.5px] font-semibold font-mono-num"
                                    style={{ color: accentColor }}
                                  >
                                    {dp.weekdayShort} &middot; {ev.start_time.slice(0, 5)} WIB
                                  </div>
                                  <p className="font-display font-bold text-[14.5px] text-[#0f172a] leading-snug mt-0.5">
                                    {ev.event_name}
                                  </p>
                                </div>
                              </div>
                              {ev.location && (
                                <p className="text-xs text-slate-600 truncate">{ev.location}</p>
                              )}
                              {(() => {
                                const links = mergedEventResources.getLinksForSeasonalItem(ev);
                                const mProps = getDirectDownloadLinkProps(links.mobileUrl);
                                const dProps = getDirectDownloadLinkProps(links.desktopUrl);
                                const oUrl = links.onlineUrl;
                                if (!mProps && !dProps && !oUrl) return null;
                                const isInternalOnline =
                                  oUrl.startsWith('/') && !oUrl.startsWith('/api/');
                                return (
                                  <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-100/80">
                                    {mProps && (
                                      <a
                                        href={mProps.href}
                                        target={mProps.target}
                                        rel={mProps.rel}
                                        download={mProps.download}
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-white transition-opacity hover:opacity-90"
                                        style={{ backgroundColor: primaryColor }}
                                      >
                                        <Smartphone className="w-3 h-3 shrink-0" aria-hidden="true" />
                                        <span>Mobile</span>
                                        <Download className="w-3 h-3 shrink-0" aria-hidden="true" />
                                      </a>
                                    )}
                                    {dProps && (
                                      <a
                                        href={dProps.href}
                                        target={dProps.target}
                                        rel={dProps.rel}
                                        download={dProps.download}
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold transition-opacity hover:opacity-90"
                                        style={{
                                          backgroundColor: primarySoftBg,
                                          borderColor: wijkBorderTint,
                                          color: primaryColor,
                                        }}
                                      >
                                        <Monitor className="w-3 h-3 shrink-0" aria-hidden="true" />
                                        <span>Desktop</span>
                                        <Download className="w-3 h-3 shrink-0" aria-hidden="true" />
                                      </a>
                                    )}
                                    {oUrl &&
                                      (isInternalOnline ? (
                                        <Link
                                          to={oUrl}
                                          className="btn-gold inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition-all hover:brightness-95"
                                          style={{ backgroundColor: accentColor, borderColor: accentColor }}
                                        >
                                          <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
                                          <span>Online</span>
                                        </Link>
                                      ) : (
                                        <a
                                          href={oUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="btn-gold inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition-all hover:brightness-95"
                                          style={{ backgroundColor: accentColor, borderColor: accentColor }}
                                        >
                                          <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
                                          <span>Online</span>
                                          <ExternalLink className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                                        </a>
                                      ))}
                                  </div>
                                );
                              })()}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );
      }

      case 'warta':
      case 'news':
        return null;

      case 'wijk':
        return (
          <section key="wijk" className="py-6 sm:py-7 border-t border-[#e2e8f0] bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div
                className="rounded-xl overflow-hidden border bg-white shadow-xs"
                style={{ borderColor: wijkBorderTint }}
              >
                {/* Header Strip Berwarna Tema */}
                <div
                  className="px-4 py-3 sm:px-5 sm:py-3.5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  style={{
                    background: `linear-gradient(125deg, ${wijkHeaderDark} 0%, ${primaryColor} 72%, ${mixHex(
                      primaryColor,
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
                        style={{ color: wijkGoldTint }}
                      >
                        {section.subtitle || 'Persekutuan Jemaat'}
                      </p>
                      {renderInlineEditButton(
                        'wijk',
                        'Edit label dan judul Seksi Enam Lingkungan (Wijk)',
                        'dark'
                      )}
                    </div>
                    <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                      {section.title || 'Enam Lingkungan (Wijk) Pelayanan'}
                    </h2>
                  </div>
                  <Link
                    to="/tentang-kami?tab=pimpinan"
                    className="inline-flex items-center min-h-[38px] sm:min-h-0 text-xs sm:text-sm font-semibold hover:underline shrink-0 whitespace-nowrap"
                    style={{ color: wijkGoldTint }}
                  >
                    Profil lengkap &amp; pelayan &rarr;
                  </Link>
                </div>

                {/* Strip 6 Wijk Padat dalam 1 Baris Desktop */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 bg-slate-200 gap-px">
                  {wijkList.map((wijk, index) => {
                    const phd = phdList.find((p) => p.wijk_id === wijk.id);
                    const wStat = jemaatStats.per_wijk.find((s) => s.id === wijk.id);
                    const isAccent = index % 2 === 1;
                    const tileColor = isAccent ? accentColor : primaryColor;
                    return (
                      <Link
                        key={wijk.id}
                        to="/jadwal-ibadah"
                        className="group px-3.5 py-3 min-w-0 flex flex-col justify-between gap-2 transition-colors hover:bg-amber-50/45"
                        style={{
                          backgroundColor: isAccent ? wijkZebraTint : '#ffffff',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="w-6 h-6 rounded-md font-mono-num text-[11px] font-bold flex items-center justify-center shrink-0 text-white"
                            style={{ backgroundColor: tileColor }}
                          >
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="text-[11px] font-mono-num text-slate-500">
                            {index + 1}/{wijkList.length}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <h3
                            className="font-display text-base font-bold leading-snug truncate group-hover:underline"
                            style={{ color: primaryColor }}
                          >
                            Wijk {wijk.name}
                          </h3>
                          <p
                            className="text-[11.5px] font-mono-num mt-0.5 truncate"
                            style={{ color: phd ? accentColor : '#64748b' }}
                          >
                            {phd
                              ? `${phd.day_of_week}, ${phd.service_time.slice(0, 5)} WIB`
                              : wStat && wStat.jiwa > 0
                              ? `${wStat.jiwa} jiwa · ${wStat.kk} KK`
                              : 'PHD Mingguan'}
                          </p>
                        </div>

                        <div
                          className="h-[3px] w-full rounded-full"
                          style={{ backgroundColor: tileColor }}
                        />
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        );

      case 'contact':
        return (
          <section key="contact" className="py-8 bg-white border-t border-[#e2e8f0]/70">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div
                className={`rounded-xl border border-[#e2e8f0] bg-[#f8fafc] ${
                  section.variant === 'compact'
                    ? 'p-5 max-w-3xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4'
                    : 'p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className="w-10 h-10 rounded-lg inline-flex items-center justify-center shrink-0 text-white"
                    style={{ backgroundColor: primaryColor }}
                  >
                    <MapPin className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-lg font-bold text-[#0f172a]">
                      Sekretariat {options.site_title}
                    </p>
                    <p className="text-[15px] text-slate-600 break-words">{options.church_address}</p>
                  </div>
                </div>
                <Link
                  to="/kontak"
                  style={{ backgroundColor: primaryColor }}
                  className="btn-navy inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 text-[15px] rounded-lg whitespace-nowrap w-full sm:w-auto"
                >
                  Peta &amp; Hubungi Kami
                </Link>
              </div>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  const renderWartaCard = (section: HomepageSectionConfig) => {
    const displayedWarta = wartaList.slice(0, wartaLimit);
    return (
      <div
        className="rounded-xl overflow-hidden border bg-white shadow-xs flex flex-col h-full"
        style={{ borderColor: wijkBorderTint }}
      >
        <div
          className="px-4 py-3 sm:px-5 sm:py-3.5 text-white flex items-center justify-between gap-3"
          style={{
            background: `linear-gradient(125deg, ${wijkHeaderDark} 0%, ${primaryColor} 72%, ${mixHex(
              primaryColor,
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
                style={{ color: wijkGoldTint }}
              >
                {section.subtitle || 'Tingting Huria'}
              </p>
              {renderInlineEditButton(
                'warta',
                'Edit label dan judul Warta Jemaat',
                'dark'
              )}
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-snug truncate">
              {section.title || 'Warta Jemaat Terbaru'}
            </h2>
          </div>
          <Link
            to="/warta"
            className="inline-flex items-center min-h-[36px] sm:min-h-0 text-xs sm:text-sm font-semibold hover:underline shrink-0 whitespace-nowrap"
            style={{ color: wijkGoldTint }}
          >
            Arsip Warta &rarr;
          </Link>
        </div>

        {displayedWarta.length === 0 ? (
          <div
            className="p-4 sm:p-5 flex-1 flex items-center gap-3.5"
            style={{ backgroundColor: wijkZebraTint }}
          >
            <span
              className="w-10 h-10 rounded-lg inline-flex items-center justify-center shrink-0"
              style={{ backgroundColor: accentSoftBg, color: accentColor }}
            >
              <FileText className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-sm text-[#0f172a]">
                Warta Jemaat Mingguan
              </p>
              <p className="text-xs sm:text-[13px] text-slate-600 mt-0.5 leading-snug">
                Tingting mingguan &amp; berkas PDF akan tampil di sini setelah diterbitkan melalui dasbor admin.
              </p>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 flex-1">
            {displayedWarta.map((w, idx) => {
              const pdfUrl = (w.meta?.warta_pdf_url as string) || '';
              return (
                <div
                  key={w.id}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: idx % 2 === 1 ? wijkZebraTint : '#ffffff',
                  }}
                >
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <span
                      className="w-8 h-8 rounded-lg inline-flex items-center justify-center shrink-0 mt-0.5"
                      style={{ backgroundColor: accentSoftBg, color: accentColor }}
                    >
                      <FileText className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className="text-[11px] font-semibold font-mono-num"
                        style={{ color: accentColor }}
                      >
                        {(w.meta?.warta_date as string) ||
                          new Intl.DateTimeFormat('id-ID', {
                            dateStyle: 'medium',
                          }).format(new Date(w.published_at || w.created_at))}
                      </p>
                      <Link
                        to={`/warta/${w.slug}`}
                        className="font-display text-[15px] font-bold text-[#0f172a] hover:underline line-clamp-1 mt-0.5 block"
                      >
                        {w.title}
                      </Link>
                      {w.excerpt && (
                        <p className="text-xs text-slate-600 line-clamp-1 mt-0.5">
                          {w.excerpt}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 text-xs font-semibold">
                    <Link
                      to={`/warta/${w.slug}`}
                      className="inline-flex items-center min-h-[36px] sm:min-h-[30px] px-2.5 py-1 rounded-md text-white hover:opacity-90"
                      style={{ backgroundColor: primaryColor }}
                    >
                      Baca
                    </Link>
                    {pdfUrl && (
                      <a
                        href={pdfUrl}
                        aria-label={`Unduh PDF ${w.title}`}
                        className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] sm:min-w-[30px] sm:min-h-[30px] rounded-md border hover:bg-amber-50"
                        style={{ borderColor: wijkBorderTint, color: accentColor }}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderNewsCard = (section: HomepageSectionConfig, isPaired: boolean) => {
    const displayedBerita = beritaList.slice(0, newsLimit);
    return (
      <div
        className="rounded-xl overflow-hidden border bg-white shadow-xs flex flex-col h-full"
        style={{ borderColor: wijkBorderTint }}
      >
        <div
          className="px-4 py-3 sm:px-5 sm:py-3.5 text-white flex items-center justify-between gap-3"
          style={{
            background: `linear-gradient(125deg, ${wijkHeaderDark} 0%, ${primaryColor} 72%, ${mixHex(
              primaryColor,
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
                style={{ color: wijkGoldTint }}
              >
                {section.subtitle || 'Publikasi & Renungan'}
              </p>
              {renderInlineEditButton(
                'news',
                'Edit label dan judul Berita & Artikel Huria',
                'dark'
              )}
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-snug truncate">
              {section.title || 'Berita & Artikel Huria'}
            </h2>
          </div>
          <Link
            to="/berita"
            className="inline-flex items-center min-h-[36px] sm:min-h-0 text-xs sm:text-sm font-semibold hover:underline shrink-0 whitespace-nowrap"
            style={{ color: wijkGoldTint }}
          >
            Semua Berita &rarr;
          </Link>
        </div>

        {loadingPosts && displayedBerita.length === 0 ? (
          <div
            className="p-4 sm:p-5 flex-1 flex items-center gap-3 text-xs sm:text-sm text-slate-500"
            style={{ backgroundColor: wijkZebraTint }}
          >
            Memuat berita dan artikel huria...
          </div>
        ) : displayedBerita.length === 0 ? (
          <div
            className="p-4 sm:p-5 flex-1 flex items-center gap-3.5"
            style={{ backgroundColor: wijkZebraTint }}
          >
            <span
              className="w-10 h-10 rounded-lg inline-flex items-center justify-center shrink-0"
              style={{ backgroundColor: primarySoftBg, color: primaryColor }}
            >
              <BookOpen className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-sm text-[#0f172a]">
                Publikasi &amp; Renungan Jemaat
              </p>
              <p className="text-xs sm:text-[13px] text-slate-600 mt-0.5 leading-snug">
                Berita pelayanan, dokumentasi kegiatan, dan renungan gereja akan tampil di sini setelah diterbitkan.
              </p>
            </div>
          </div>
        ) : isPaired ? (
          <div className="divide-y divide-slate-100 flex-1">
            {displayedBerita.map((post, idx) => {
              const thumb = resolvePostFeaturedImage(post);
              const excerptText = resolvePostExcerpt(post, 150);
              const categoryName = post.terms?.find((t) => t.taxonomy === 'category')?.name;
              return (
                <article
                  key={post.id}
                  className="p-3 sm:px-4 sm:py-3.5 flex items-center sm:items-start gap-3 sm:gap-3.5 transition-colors hover:bg-amber-50/35"
                  style={{
                    backgroundColor: idx % 2 === 1 ? wijkZebraTint : '#ffffff',
                  }}
                >
                  <Link
                    to={`/berita/${post.slug}`}
                    className="w-32 h-[72px] sm:w-48 sm:h-[108px] rounded-lg overflow-hidden shrink-0 border border-slate-200 bg-slate-100 block"
                    aria-label={post.title}
                  >
                    <PostThumbnail
                      src={thumb}
                      alt={post.title}
                      className="w-full h-full"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-mono-num text-slate-500 truncate">
                      {new Intl.DateTimeFormat('id-ID', {
                        dateStyle: 'medium',
                      }).format(new Date(post.published_at || post.created_at))}
                      {categoryName ? ` · ${categoryName}` : ''}
                    </p>
                    <Link
                      to={`/berita/${post.slug}`}
                      className="font-display text-[15px] sm:text-base font-bold underline decoration-slate-300 underline-offset-2 hover:decoration-current leading-snug line-clamp-3 sm:line-clamp-2 mt-0.5 block"
                      style={{ color: primaryColor }}
                    >
                      {post.title}
                    </Link>
                    {excerptText && (
                      <p className="hidden sm:block text-[13px] text-slate-600 line-clamp-2 mt-1 leading-relaxed">
                        {excerptText}
                      </p>
                    )}
                    <div className="hidden sm:flex mt-2 items-center gap-2">
                      <Link
                        to={`/berita/${post.slug}`}
                        className="inline-flex items-center text-xs font-semibold hover:underline"
                        style={{ color: primaryColor }}
                      >
                        Baca selengkapnya &rarr;
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 sm:hidden">
              {displayedBerita.map((post, idx) => {
                const thumb = resolvePostFeaturedImage(post);
                const categoryName = post.terms?.find((t) => t.taxonomy === 'category')?.name;
                return (
                  <article
                    key={post.id}
                    className="p-3 flex items-center gap-3.5"
                    style={{
                      backgroundColor: idx % 2 === 1 ? wijkZebraTint : '#ffffff',
                    }}
                  >
                    <Link
                      to={`/berita/${post.slug}`}
                      className="w-32 h-[72px] rounded-lg overflow-hidden shrink-0 border border-slate-200 bg-slate-100 block"
                      aria-label={post.title}
                    >
                      <PostThumbnail
                        src={thumb}
                        alt={post.title}
                        className="w-full h-full"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-mono-num text-slate-500 truncate">
                        {new Intl.DateTimeFormat('id-ID', {
                          dateStyle: 'medium',
                        }).format(new Date(post.published_at || post.created_at))}
                        {categoryName ? ` · ${categoryName}` : ''}
                      </p>
                      <Link
                        to={`/berita/${post.slug}`}
                        className="font-display text-[15px] font-bold underline decoration-slate-300 underline-offset-2 hover:decoration-current leading-snug line-clamp-3 mt-0.5 block"
                        style={{ color: primaryColor }}
                      >
                        {post.title}
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className={`hidden sm:grid ${getGridClass(section.columns, 4)} bg-slate-200 gap-px`}>
              {displayedBerita.map((post, idx) => {
                const thumb = resolvePostFeaturedImage(post);
                const excerptText = resolvePostExcerpt(post, 160);
                const categoryName = post.terms?.find((t) => t.taxonomy === 'category')?.name;
                return (
                  <article
                    key={post.id}
                    className="flex flex-col group"
                    style={{
                      backgroundColor: idx % 2 === 1 ? wijkZebraTint : '#ffffff',
                    }}
                  >
                    <Link to={`/berita/${post.slug}`} className="block">
                      <PostThumbnail
                        src={thumb}
                        alt={post.title}
                        categoryLabel={categoryName}
                        className="w-full aspect-[16/9]"
                      />
                    </Link>
                    <div className="p-3.5 flex-1 flex flex-col">
                      <p className="text-[11px] text-slate-500 mb-1 font-mono-num">
                        {new Intl.DateTimeFormat('id-ID', {
                          dateStyle: 'medium',
                        }).format(new Date(post.published_at || post.created_at))}
                      </p>
                      <Link
                        to={`/berita/${post.slug}`}
                        className="font-display text-[15.5px] font-bold underline decoration-slate-300 underline-offset-2 hover:decoration-current mb-1 line-clamp-2 leading-snug"
                        style={{ color: primaryColor }}
                      >
                        {post.title}
                      </Link>
                      {excerptText && (
                        <p className="text-xs text-slate-600 line-clamp-2 flex-1 mb-2 leading-snug">
                          {excerptText}
                        </p>
                      )}
                      <div className="pt-2 border-t border-slate-100 flex items-center gap-2 mt-auto">
                        <Link
                          to={`/berita/${post.slug}`}
                          className="inline-flex items-center text-xs font-semibold hover:underline"
                          style={{ color: primaryColor }}
                        >
                          Baca selengkapnya &rarr;
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    );
  };

  const renderedSections: ReactNode[] = [];
  for (let i = 0; i < layoutSections.length; i++) {
    const current = layoutSections[i];
    if (!current.enabled && !(current.id === 'hotlink' && canEditHomepage)) continue;

    if (current.id === 'news' || current.id === 'warta') {
      const next = layoutSections[i + 1];
      const nextIsPair =
        next &&
        next.enabled &&
        (next.id === 'news' || next.id === 'warta') &&
        next.id !== current.id;

      if (nextIsPair) {
        const newsSec = current.id === 'news' ? current : next;
        const wartaSec = current.id === 'warta' ? current : next;
        const newsFirst = current.id === 'news';
        renderedSections.push(
          <section
            key={`paired-${current.id}-${next.id}`}
            className="py-6 sm:py-8 border-t border-[#e2e8f0]/80"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {newsFirst ? (
                <>
                  <div className="lg:col-span-7 min-w-0">
                    {renderNewsCard(newsSec, true)}
                  </div>
                  <div className="lg:col-span-5 min-w-0">
                    {renderWartaCard(wartaSec)}
                  </div>
                </>
              ) : (
                <>
                  <div className="lg:col-span-5 min-w-0">
                    {renderWartaCard(wartaSec)}
                  </div>
                  <div className="lg:col-span-7 min-w-0">
                    {renderNewsCard(newsSec, true)}
                  </div>
                </>
              )}
            </div>
          </section>
        );
        i++; // Lewati section berikutnya karena sudah digabung berdampingan
        continue;
      }

      renderedSections.push(
        <section key={current.id} className="py-6 sm:py-8 border-t border-[#e2e8f0]/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {current.id === 'news'
              ? renderNewsCard(current, false)
              : renderWartaCard(current)}
          </div>
        </section>
      );
      continue;
    }

    const node = renderSection(current);
    if (node) renderedSections.push(node);
  }

  return (
    <div className="bg-[#f8fafc]">
      {editSuccess && (
        <div
          role="status"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4"
        >
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900 font-medium flex items-center justify-between gap-3">
            <span>{editSuccess}</span>
            <button
              type="button"
              onClick={() => setEditSuccess(null)}
              aria-label="Tutup pemberitahuan"
              className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {renderedSections}

      {editingTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          onClick={() => setEditingTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="home-edit-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-xl shadow-2xl w-full max-w-lg flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-[#f8fafc]">
              <h2
                id="home-edit-modal-title"
                className="font-display text-lg font-bold text-[#0f172a]"
              >
                {editingTarget === 'hero'
                  ? 'Sunting Identitas Hero Beranda'
                  : editingTarget === 'hero_card_title'
                    ? 'Sunting Label Kegiatan Terdekat'
                    : editingTarget === 'hotlink'
                      ? 'Sunting Hotlink Acara Natal 2026'
                      : editingTarget === 'jemaat_stats'
                        ? 'Sunting Seksi Statistik Jemaat'
                        : editingTarget === 'schedule'
                          ? 'Sunting Seksi Jadwal Pelayanan'
                          : editingTarget === 'seasonal_schedule'
                            ? 'Sunting Seksi Agenda Kegiatan'
                            : editingTarget === 'warta'
                              ? 'Sunting Seksi Warta Jemaat'
                              : editingTarget === 'news'
                                ? 'Sunting Seksi Berita & Artikel'
                                : 'Sunting Seksi Enam Lingkungan (Wijk)'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingTarget(null)}
                aria-label="Tutup dialog"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 hover:bg-slate-200/70 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveHomeEdit}
              className="p-5 space-y-4 text-sm max-h-[80vh] overflow-y-auto"
            >
              {editingTarget === 'hotlink' ? (
                <>
                  <label className="flex items-center gap-2.5 cursor-pointer select-none p-2.5 rounded-lg bg-amber-50 border border-amber-200">
                    <input
                      type="checkbox"
                      checked={draftHotlinkEnabled}
                      onChange={(e) => setDraftHotlinkEnabled(e.target.checked)}
                      className="w-4 h-4 accent-[#0f294a]"
                    />
                    <span className="font-semibold text-slate-800">
                      Tampilkan banner hotlink ini di Beranda
                    </span>
                  </label>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Label Atas (Badge)
                    </label>
                    <input
                      type="text"
                      value={draftHotlinkBadge}
                      onChange={(e) => setDraftHotlinkBadge(e.target.value)}
                      placeholder="ACARA SPESIAL · DESEMBER 2026"
                      className="w-full min-h-[42px] px-3 py-2 border border-slate-300 rounded-lg text-[#0f172a]"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Judul Utama Acara
                    </label>
                    <input
                      type="text"
                      required
                      value={draftHotlinkTitle}
                      onChange={(e) => setDraftHotlinkTitle(e.target.value)}
                      placeholder="Perayaan Natal Tahun 2026"
                      className="w-full min-h-[42px] px-3 py-2 border border-slate-300 rounded-lg text-[#0f172a]"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Keterangan Singkat
                    </label>
                    <textarea
                      rows={2}
                      value={draftHotlinkSubtitle}
                      onChange={(e) => setDraftHotlinkSubtitle(e.target.value)}
                      className="w-full p-3 border border-slate-300 rounded-lg text-[#0f172a] leading-relaxed"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1.5">
                        Teks Tombol Acara
                      </label>
                      <input
                        type="text"
                        value={draftHotlinkEventLabel}
                        onChange={(e) => setDraftHotlinkEventLabel(e.target.value)}
                        placeholder="Lihat Acara Natal 2026"
                        className="w-full min-h-[42px] px-3 py-2 border border-slate-300 rounded-lg text-[#0f172a]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1.5">
                        Link Halaman Acara
                      </label>
                      <input
                        type="text"
                        value={draftHotlinkEventUrl}
                        onChange={(e) => setDraftHotlinkEventUrl(e.target.value)}
                        placeholder="/jadwal-ibadah#kegiatan-musiman"
                        className="w-full min-h-[42px] px-3 py-2 border border-slate-300 rounded-lg text-[#0f172a]"
                      />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200 space-y-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1.5">
                        Judul Bagian Download Acara
                      </label>
                      <input
                        type="text"
                        value={draftHotlinkDownloadLabel}
                        onChange={(e) => setDraftHotlinkDownloadLabel(e.target.value)}
                        placeholder="Download Acara"
                        className="w-full min-h-[42px] px-3 py-2 border border-slate-300 rounded-lg text-[#0f172a]"
                      />
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="font-semibold text-slate-700">
                          Daftar Link Download (1 Link per Acara)
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftHotlinkDownloadLinks((prev) => [
                              ...prev,
                              {
                                id: `hl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
                                label: '',
                                mobile_url: '',
                                desktop_url: '',
                                online_url: '',
                              },
                            ])
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Tambah Acara</span>
                        </button>
                      </div>

                      {draftHotlinkDownloadLinks.length === 0 ? (
                        <p className="text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-300 rounded-lg p-3 leading-relaxed">
                          Belum ada link acara di banner ini. Klik <strong>Tambah Acara</strong> untuk mengisi link <strong>Versi Mobile</strong>, <strong>Versi Desktop</strong>, dan <strong>Tertib Acara Online</strong>, atau kelola per acara di{' '}
                          <Link
                            to="/admin/jadwal/musiman"
                            className="font-semibold underline"
                            style={{ color: primaryColor }}
                          >
                            Kegiatan Musiman
                          </Link>
                          .
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {draftHotlinkDownloadLinks.map((row, idx) => (
                            <div
                              key={row.id}
                              className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-700">
                                  Acara #{idx + 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDraftHotlinkDownloadLinks((prev) =>
                                      prev.filter((item) => item.id !== row.id)
                                    )
                                  }
                                  aria-label={`Hapus acara ${idx + 1}`}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Hapus</span>
                                </button>
                              </div>
                              <input
                                type="text"
                                value={row.label}
                                onChange={(e) =>
                                  setDraftHotlinkDownloadLinks((prev) =>
                                    prev.map((item) =>
                                      item.id === row.id
                                        ? { ...item, label: e.target.value }
                                        : item
                                    )
                                  )
                                }
                                placeholder="Nama acara (mis. Natal Sekolah Minggu)"
                                className="w-full min-h-[38px] px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-[#0f172a]"
                              />
                              <div className="space-y-2">
                                <div className="flex flex-col sm:flex-row gap-2">
                                  <input
                                    type="text"
                                    value={row.mobile_url || ''}
                                    onChange={(e) =>
                                      setDraftHotlinkDownloadLinks((prev) =>
                                        prev.map((item) =>
                                          item.id === row.id
                                            ? { ...item, mobile_url: e.target.value }
                                            : item
                                        )
                                      )
                                    }
                                    placeholder="URL Download Versi Mobile (PDF / Drive)"
                                    className="flex-1 min-h-[38px] px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-[#0f172a]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setHotlinkMediaTarget({ id: row.id, field: 'mobile_url' })
                                    }
                                    className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 whitespace-nowrap cursor-pointer"
                                  >
                                    <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>PDF Mobile</span>
                                  </button>
                                </div>
                                <div className="flex flex-col sm:flex-row gap-2">
                                  <input
                                    type="text"
                                    value={row.desktop_url || row.url || ''}
                                    onChange={(e) =>
                                      setDraftHotlinkDownloadLinks((prev) =>
                                        prev.map((item) =>
                                          item.id === row.id
                                            ? { ...item, desktop_url: e.target.value, url: '' }
                                            : item
                                        )
                                      )
                                    }
                                    placeholder="URL Download Versi Desktop (PDF / Drive)"
                                    className="flex-1 min-h-[38px] px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-[#0f172a]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setHotlinkMediaTarget({ id: row.id, field: 'desktop_url' })
                                    }
                                    className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 whitespace-nowrap cursor-pointer"
                                  >
                                    <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>PDF Desktop</span>
                                  </button>
                                </div>
                                <input
                                  type="text"
                                  value={row.online_url || ''}
                                  onChange={(e) =>
                                    setDraftHotlinkDownloadLinks((prev) =>
                                      prev.map((item) =>
                                        item.id === row.id
                                          ? { ...item, online_url: e.target.value }
                                          : item
                                      )
                                    )
                                  }
                                  placeholder="URL Tertib Acara Versi Online (https://... atau /...)"
                                  className="w-full min-h-[38px] px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-[#0f172a]"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Tips: link download yang diisi di{' '}
                        <Link
                          to="/admin/jadwal/musiman"
                          className="font-semibold underline"
                          style={{ color: primaryColor }}
                        >
                          Pengelola Kegiatan Musiman
                        </Link>{' '}
                        juga otomatis muncul sebagai tombol download per acara di banner ini.
                      </p>
                    </div>
                  </div>
                </>
              ) : editingTarget === 'hero_card_title' ? (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Label Atas Kartu (Eyebrow)
                  </label>
                  <input
                    type="text"
                    required
                    value={draftCardTitle}
                    onChange={(e) => setDraftCardTitle(e.target.value)}
                    placeholder="Kegiatan Gereja Terdekat"
                    className="w-full min-h-[42px] px-3 py-2 border border-slate-300 rounded-lg text-[#0f172a]"
                  />
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    Untuk mengubah daftar acara atau jadwal ibadah yang tampil di bawah label ini, kelola melalui{' '}
                    <Link
                      to="/admin/jadwal"
                      className="font-semibold underline"
                      style={{ color: primaryColor }}
                    >
                      Jadwal Ibadah
                    </Link>{' '}
                    atau{' '}
                    <Link
                      to="/admin/jadwal/musiman"
                      className="font-semibold underline"
                      style={{ color: primaryColor }}
                    >
                      Kegiatan Musiman
                    </Link>
                    .
                  </p>
                </div>
              ) : editingTarget === 'hero' ? (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Label Atas (Eyebrow Hero)
                    </label>
                    <input
                      type="text"
                      value={draftSubtitle}
                      onChange={(e) => setDraftSubtitle(e.target.value)}
                      placeholder="Distrik VI Dairi · Huria Kristen Batak Protestan"
                      className="w-full min-h-[42px] px-3 py-2 border border-slate-300 rounded-lg text-[#0f172a]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Judul Utama Hero (Opsional, kosongkan untuk pakai Nama Situs)
                    </label>
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      placeholder={options.site_title}
                      className="w-full min-h-[42px] px-3 py-2 border border-slate-300 rounded-lg text-[#0f172a]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Deskripsi Singkat Hero
                    </label>
                    <textarea
                      rows={3}
                      value={draftDescription}
                      onChange={(e) => setDraftDescription(e.target.value)}
                      className="w-full p-3 border border-slate-300 rounded-lg text-[#0f172a] leading-relaxed"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Label Atas (Subjudul Seksi)
                    </label>
                    <input
                      type="text"
                      required
                      value={draftSubtitle}
                      onChange={(e) => setDraftSubtitle(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 border border-slate-300 rounded-lg text-[#0f172a]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Judul Seksi
                    </label>
                    <input
                      type="text"
                      required
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 border border-slate-300 rounded-lg text-[#0f172a]"
                    />
                  </div>
                  {(editingTarget === 'schedule' || editingTarget === 'seasonal_schedule') && (
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Untuk mengubah isi daftar jadwal pada bagian ini, buka{' '}
                      <Link
                        to={
                          editingTarget === 'schedule'
                            ? '/admin/jadwal'
                            : '/admin/jadwal/musiman'
                        }
                        className="font-semibold underline"
                        style={{ color: primaryColor }}
                      >
                        {editingTarget === 'schedule'
                          ? 'Pengelola Jadwal Ibadah'
                          : 'Pengelola Kegiatan Musiman'}
                      </Link>
                      .
                    </p>
                  )}
                </>
              )}

              {editError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                  {editError}
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingTarget(null)}
                  className="min-h-[42px] px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  style={{ backgroundColor: primaryColor }}
                  className="min-h-[42px] px-5 py-2 rounded-lg font-semibold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
            setDraftHotlinkDownloadLinks((prev) =>
              prev.map((item) =>
                item.id === hotlinkMediaTarget.id
                  ? {
                      ...item,
                      [hotlinkMediaTarget.field]: url,
                      ...(hotlinkMediaTarget.field === 'desktop_url' ? { url: '' } : {}),
                    }
                  : item
              )
            );
          }
          setHotlinkMediaTarget(null);
        }}
      />
    </div>
  );
}
