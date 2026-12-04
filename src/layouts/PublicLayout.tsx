import React, { createContext, useContext, useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  ChevronDown,
  ExternalLink,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  X,
  Youtube,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { hasCapability } from '../lib/roles';
import {
  DEFAULT_HEADER_MENU_ITEMS,
  DEFAULT_PROFILE_SUBMENU_ITEMS,
  DEFAULT_SITE_OPTIONS,
  DEFAULT_WIDGETS,
  DEFAULT_WIJK,
  fetchMenuByLocation,
  fetchPublicWijk,
  fetchSiteOptions,
  fetchWidgets,
  isLegacyDefaultHeaderMenu,
} from '../lib/publicData';
import { PublicWidgetCard } from '../components/PublicWidgetCard';
import type {
  MenuItemRecord,
  SiteOptionsMap,
  WidgetRecord,
  Wijk,
} from '../types/cms';

interface PublicSiteContextValue {
  options: SiteOptionsMap;
  widgets: WidgetRecord[];
  wijkList: Wijk[];
  updateSiteOptions: (next: SiteOptionsMap) => void;
}

const PublicSiteContext = createContext<PublicSiteContextValue>({
  options: DEFAULT_SITE_OPTIONS,
  widgets: DEFAULT_WIDGETS,
  wijkList: DEFAULT_WIJK,
  updateSiteOptions: () => {},
});

export function usePublicSite() {
  return useContext(PublicSiteContext);
}

export function PublicLayout() {
  const { profile } = useAuth();
  const location = useLocation();
  const isStaff = hasCapability(profile?.role, 'access_admin');

  const [options, setOptions] = useState<SiteOptionsMap>(DEFAULT_SITE_OPTIONS);
  const [headerItems, setHeaderItems] = useState<MenuItemRecord[]>(
    DEFAULT_HEADER_MENU_ITEMS
  );
  const [footerItems, setFooterItems] = useState<MenuItemRecord[]>([]);
  const [widgets, setWidgets] = useState<WidgetRecord[]>(DEFAULT_WIDGETS);
  const [wijkList, setWijkList] = useState<Wijk[]>(DEFAULT_WIJK);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDesktopMenuId, setOpenDesktopMenuId] = useState<string | null>(null);
  const [suppressedDesktopMenuId, setSuppressedDesktopMenuId] = useState<string | null>(null);
  const desktopNavRef = React.useRef<HTMLElement | null>(null);
  const suppressFocusOpenRef = React.useRef(false);
  const [logoError, setLogoError] = useState(false);

  const closeDesktopMenu = (menuId?: string, elementToBlur?: HTMLElement | null) => {
    setOpenDesktopMenuId(null);
    if (menuId) {
      setSuppressedDesktopMenuId(menuId);
    }
    if (elementToBlur && typeof elementToBlur.blur === 'function') {
      elementToBlur.blur();
    }
  };

  useEffect(() => {
    setLogoError(false);
  }, [options.theme_logo_url]);

  useEffect(() => {
    setMobileOpen(false);
    setOpenDesktopMenuId(null);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileOpen && !openDesktopMenuId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setOpenDesktopMenuId(null);
      }
    };
    const onMouseDownOutside = (e: MouseEvent) => {
      if (
        openDesktopMenuId &&
        desktopNavRef.current &&
        !desktopNavRef.current.contains(e.target as Node)
      ) {
        setOpenDesktopMenuId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDownOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDownOutside);
    };
  }, [mobileOpen, openDesktopMenuId]);

  useEffect(() => {
    Promise.all([
      fetchSiteOptions(),
      fetchMenuByLocation('header'),
      fetchMenuByLocation('footer'),
      fetchWidgets(),
      fetchPublicWijk(),
    ]).then(([opts, hItems, fItems, wList, wijkData]) => {
      setOptions(opts);
      setHeaderItems(hItems.length > 0 ? hItems : DEFAULT_HEADER_MENU_ITEMS);
      setFooterItems(fItems);
      setWidgets(wList.length > 0 ? wList : DEFAULT_WIDGETS);
      setWijkList(wijkData);
    });
  }, []);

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
  const primaryLum = (() => {
    const rgb = parseHex(primaryColor);
    if (!rgb) return 0.05;
    const [r, g, b] = rgb.map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  })();
  const footerBgStart =
    primaryLum < 0.36
      ? mixHex(primaryColor, '#040b16', 0.45)
      : mixHex('#0f294a', primaryColor, 0.2);
  const footerBgEnd = primaryLum < 0.36 ? primaryColor : '#163864';
  const footerGoldTint = mixHex(accentColor, '#fde68a', 0.48);

  const [expandedMobileGroups, setExpandedMobileGroups] = useState<Record<string, boolean>>({});

  // Gunakan struktur menu lengkap HKBP secara otomatis jika DB masih berisi seed lama tanpa submenu,
  // atau tambahkan anak menu Profil bila belum dikustomisasi.
  const resolvedHeaderItems = React.useMemo(() => {
    if (isLegacyDefaultHeaderMenu(headerItems)) {
      return DEFAULT_HEADER_MENU_ITEMS;
    }

    const items = headerItems.map((item) => {
      const normalizedUrl = item.url.split('?')[0].replace(/\/+$/, '') || '/';
      if (!item.parent_id && (normalizedUrl === '/tentang-kami' || normalizedUrl === '/profil')) {
        return {
          ...item,
          title: item.title === 'Tentang Kami' ? 'Profil' : item.title,
        };
      }
      return item;
    });

    const profileParent = items.find((item) => {
      const normalizedUrl = item.url.split('?')[0].replace(/\/+$/, '') || '/';
      return !item.parent_id && (normalizedUrl === '/tentang-kami' || normalizedUrl === '/profil');
    });

    if (profileParent) {
      const hasExistingChildren = items.some((item) => item.parent_id === profileParent.id);
      if (!hasExistingChildren) {
        return [
          ...items,
          ...DEFAULT_PROFILE_SUBMENU_ITEMS.map((sub) => ({
            ...sub,
            menu_id: profileParent.menu_id,
            parent_id: profileParent.id,
          })),
        ];
      }
    }

    return items;
  }, [headerItems]);

  const topMenuItems = resolvedHeaderItems
    .filter((i) => !i.parent_id)
    .sort((a, b) => a.sort_order - b.sort_order);
  const getChildren = (parentId: string) =>
    resolvedHeaderItems
      .filter((i) => i.parent_id === parentId)
      .sort((a, b) => a.sort_order - b.sort_order);

  const isNavItemActive = (url: string, itemId?: string) => {
    const cleanTarget = url.split('?')[0].replace(/\/+$/, '') || '/';
    const cleanPath = location.pathname.replace(/\/+$/, '') || '/';
    if (cleanTarget === '/') return cleanPath === '/';
    if (cleanTarget === '/tentang-kami' || cleanTarget === '/profil') {
      return cleanPath === '/tentang-kami' || cleanPath === '/profil';
    }
    if (cleanTarget === '/publikasi') {
      return (
        cleanPath.startsWith('/publikasi') ||
        cleanPath.startsWith('/warta') ||
        cleanPath.startsWith('/tata-ibadah') ||
        cleanPath.startsWith('/renungan') ||
        cleanPath.startsWith('/berita') ||
        cleanPath.startsWith('/kategori') ||
        cleanPath.startsWith('/tag') ||
        cleanPath.startsWith('/galeri')
      );
    }
    if (cleanTarget === '/layanan') {
      return cleanPath.startsWith('/layanan') || cleanPath.startsWith('/data-jemaat');
    }
    if (cleanPath.startsWith(cleanTarget)) return true;
    if (itemId) {
      return getChildren(itemId).some((ch) => isSubmenuItemActive(ch.url));
    }
    return false;
  };

  const isSubmenuItemActive = (url: string) => {
    const [targetPathRaw, targetQuery] = url.split('?');
    const targetPath = targetPathRaw.replace(/\/+$/, '') || '/';
    const cleanPath = location.pathname.replace(/\/+$/, '') || '/';
    const currentParams = new URLSearchParams(location.search);
    const targetParams = new URLSearchParams(targetQuery || '');

    const onProfilePage = cleanPath === '/tentang-kami' || cleanPath === '/profil';
    if ((targetPath === '/tentang-kami' || targetPath === '/profil') && onProfilePage) {
      const currentTab = currentParams.get('tab') || 'sejarah';
      const normalizedCurrent = currentTab === 'pimpinan' ? 'parhalado' : currentTab;
      const targetTab = targetParams.get('tab') || 'sejarah';
      const normalizedTarget = targetTab === 'pimpinan' ? 'parhalado' : targetTab;
      return normalizedCurrent === normalizedTarget;
    }

    if (targetPath === '/jadwal-ibadah' && cleanPath === '/jadwal-ibadah') {
      const currentSection = currentParams.get('bagian') || 'minggu';
      const targetSection = targetParams.get('bagian') || 'minggu';
      return currentSection === targetSection;
    }

    if (targetPath === '/dewan' && cleanPath === '/dewan') {
      const currentTab = currentParams.get('tab') || 'koinonia';
      const targetTab = targetParams.get('tab') || 'koinonia';
      return currentTab === targetTab;
    }

    if (targetPath === '/wijk' && cleanPath === '/wijk') {
      const currentTab = currentParams.get('tab') || 'wilayah';
      const targetTab = targetParams.get('tab') || 'wilayah';
      return currentTab === targetTab;
    }

    if (targetPath === '/layanan' && cleanPath === '/layanan') {
      const currentTab = currentParams.get('tab') || 'katekisasi';
      const targetTab = targetParams.get('tab') || 'katekisasi';
      return currentTab === targetTab;
    }

    if (targetPath === '/publikasi' && (cleanPath === '/berita' || cleanPath === '/galeri')) {
      return true;
    }

    if (targetQuery) {
      return cleanPath === targetPath && location.search === `?${targetQuery}`;
    }
    return cleanPath === targetPath || cleanPath.startsWith(`${targetPath}/`);
  };

  useEffect(() => {
    if (!mobileOpen) return;
    const activeExpanded: Record<string, boolean> = {};
    topMenuItems.forEach((item) => {
      if (isNavItemActive(item.url, item.id)) {
        activeExpanded[item.id] = true;
      }
    });
    setExpandedMobileGroups(activeExpanded);
  }, [mobileOpen, location.pathname, location.search]);

  // Konfigurasi data footer (isi URL media sosial di bawah ini; platform yang kosong tidak ditampilkan)
  const FOOTER_CONFIG = {
    address: 'Jl. Persada No. 205 Sidikalang, Kabupaten Dairi, Sumatera Utara',
    tagline: 'Melayani dengan Kasih, Bertumbuh dalam Iman',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Jl.+Persada+No.+205+Sidikalang%2C+Kabupaten+Dairi%2C+Sumatera+Utara',
    facebookUrl: '',
    youtubeUrl: '',
    instagramUrl: '',
    whatsappUrl: '',
  };

  // Normalisasi nomor telepon gereja menjadi tautan WhatsApp bila whatsappUrl belum diisi khusus
  const normalizedPhoneDigits = (options.church_phone || '').replace(/[^\d]/g, '');
  const waDigits = normalizedPhoneDigits.startsWith('0')
    ? `62${normalizedPhoneDigits.slice(1)}`
    : normalizedPhoneDigits;
  const resolvedWhatsappUrl =
    FOOTER_CONFIG.whatsappUrl || (waDigits ? `https://wa.me/${waDigits}` : '');

  const socialLinks = [
    {
      key: 'facebook',
      label: 'Facebook',
      ariaLabel: 'Kunjungi halaman Facebook HKBP Ressort Hutaraja (buka di tab baru)',
      url: FOOTER_CONFIG.facebookUrl,
      icon: Facebook,
    },
    {
      key: 'youtube',
      label: 'YouTube',
      ariaLabel: 'Kunjungi kanal YouTube HKBP Ressort Hutaraja (buka di tab baru)',
      url: FOOTER_CONFIG.youtubeUrl,
      icon: Youtube,
    },
    {
      key: 'instagram',
      label: 'Instagram',
      ariaLabel: 'Kunjungi akun Instagram HKBP Ressort Hutaraja (buka di tab baru)',
      url: FOOTER_CONFIG.instagramUrl,
      icon: Instagram,
    },
    {
      key: 'whatsapp',
      label: 'WhatsApp Sekretariat',
      ariaLabel: 'Hubungi WhatsApp Sekretariat HKBP Ressort Hutaraja (buka di tab baru)',
      url: resolvedWhatsappUrl,
      icon: MessageCircle,
    },
  ].filter((item) => Boolean(item.url));

  // Susun tautan Peta Situs agar genap (8 item) dan seimbang dalam 2 kolom
  const baseSitemapItems = (
    footerItems.length > 0 ? footerItems : topMenuItems
  ).filter((item) => !item.parent_id);
  const sitemapLinks = (() => {
    const list = baseSitemapItems.map((item) => ({
      id: item.id,
      title:
        item.url === '/tentang-kami' && item.title === 'Tentang Kami'
          ? 'Profil'
          : item.title,
      url: item.url,
    }));
    const hasDataJemaat = list.some((i) => i.url.startsWith('/data-jemaat'));
    if (list.length % 2 !== 0 && !hasDataJemaat) {
      const kontakIdx = list.findIndex((i) => i.url === '/kontak');
      const dataJemaatItem = {
        id: 'footer-data-jemaat',
        title: 'Data Jemaat',
        url: '/data-jemaat',
      };
      if (kontakIdx >= 0) {
        list.splice(kontakIdx, 0, dataJemaatItem);
      } else {
        list.push(dataJemaatItem);
      }
    }
    return list;
  })();

  return (
    <PublicSiteContext.Provider
      value={{ options, widgets, wijkList, updateSiteOptions: setOptions }}
    >
      <div className="min-h-dvh bg-[#f8fafc] text-[#0f172a] flex flex-col">
        {/* Top Navigation Bar (White Navbar, Navy Brand, Gold Hover/Active Underline) */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#e2e8f0] pt-[env(safe-area-inset-top)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-4">
            {/* Brand */}
            <Link
              to="/"
              className="inline-flex items-center gap-2 sm:gap-2.5 min-h-[44px] font-display font-bold tracking-[-0.01em] min-w-0"
              style={{ color: primaryColor }}
            >
              {options.theme_logo_url && !logoError && (
                <img
                  src={options.theme_logo_url}
                  alt={options.site_title}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="w-8 h-8 rounded object-contain shrink-0"
                />
              )}
              <span className="text-[14px] sm:text-[17px] leading-tight line-clamp-2 sm:line-clamp-none sm:whitespace-nowrap">
                {options.site_title}
              </span>
            </Link>

            {/* Navigasi Utama Desktop */}
            <nav
              ref={desktopNavRef}
              aria-label="Navigasi Utama"
              className="hidden lg:flex items-center gap-0.5 xl:gap-1"
            >
              {topMenuItems.map((item, itemIdx) => {
                const children = getChildren(item.id);
                const isExternal = item.url.startsWith('http');
                const active = isNavItemActive(item.url, item.id);
                const alignDropdownRight = itemIdx >= Math.max(0, topMenuItems.length - 3);
                const isDropdownOpen = openDesktopMenuId === item.id;

                const linkStyle = active
                  ? { color: primaryColor, borderBottomColor: accentColor }
                  : undefined;

                if (children.length > 0) {
                  return (
                    <div
                      key={item.id}
                      className="relative"
                      onMouseEnter={() => {
                        if (suppressedDesktopMenuId !== item.id) {
                          setOpenDesktopMenuId(item.id);
                        }
                      }}
                      onMouseLeave={() => {
                        setOpenDesktopMenuId((prev) => (prev === item.id ? null : prev));
                        setSuppressedDesktopMenuId((prev) => (prev === item.id ? null : prev));
                      }}
                      onFocus={() => {
                        if (!suppressFocusOpenRef.current && suppressedDesktopMenuId !== item.id) {
                          setOpenDesktopMenuId(item.id);
                        }
                      }}
                      onBlur={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                          setOpenDesktopMenuId((prev) => (prev === item.id ? null : prev));
                        }
                      }}
                    >
                      <Link
                        to={item.url}
                        style={linkStyle}
                        aria-expanded={isDropdownOpen}
                        onPointerDown={() => {
                          suppressFocusOpenRef.current = true;
                          window.setTimeout(() => {
                            suppressFocusOpenRef.current = false;
                          }, 0);
                        }}
                        onClick={(e) => closeDesktopMenu(item.id, e.currentTarget)}
                        className={`inline-flex items-center gap-1 min-h-[44px] px-2 xl:px-2.5 py-2 text-[13.5px] font-medium border-b-2 transition-colors whitespace-nowrap ${
                          active
                            ? 'font-semibold'
                            : 'border-transparent text-slate-600 hover:text-[#0f294a] hover:border-[#d97706]'
                        }`}
                      >
                        <span>{item.title}</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-150 ${
                            isDropdownOpen ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </Link>
                      {isDropdownOpen && (
                        <div
                          className={`block absolute ${
                            alignDropdownRight ? 'right-0' : 'left-0'
                          } top-full min-w-[270px] max-w-[330px] bg-white border border-[#e2e8f0] rounded-[10px] shadow-[0_12px_28px_rgba(15,41,74,0.12)] p-1.5 z-40`}
                        >
                          {children.map((ch) => {
                            const childActive = isSubmenuItemActive(ch.url);
                            return (
                              <Link
                                key={ch.id}
                                to={ch.url}
                                style={childActive ? { backgroundColor: primaryColor } : undefined}
                                onPointerDown={() => {
                                  suppressFocusOpenRef.current = true;
                                  window.setTimeout(() => {
                                    suppressFocusOpenRef.current = false;
                                  }, 0);
                                }}
                                onClick={(e) => closeDesktopMenu(item.id, e.currentTarget)}
                                className={`flex items-center min-h-[38px] px-3 py-2 text-[13px] leading-snug rounded-md transition-colors ${
                                  childActive
                                    ? 'text-white font-semibold'
                                    : 'text-slate-700 hover:bg-slate-100 hover:text-[#0f294a]'
                                }`}
                              >
                                {ch.title}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                return isExternal ? (
                  <a
                    key={item.id}
                    href={item.url}
                    target={item.target || '_self'}
                    rel="noreferrer"
                    onClick={() => closeDesktopMenu()}
                    className="inline-flex items-center min-h-[44px] px-2 xl:px-2.5 py-2 text-[13.5px] font-medium text-slate-600 border-b-2 border-transparent hover:text-[#0f294a] hover:border-[#d97706] transition-colors whitespace-nowrap"
                  >
                    {item.title}
                  </a>
                ) : (
                  <Link
                    key={item.id}
                    to={item.url}
                    style={linkStyle}
                    onClick={() => closeDesktopMenu()}
                    className={`inline-flex items-center min-h-[44px] px-2 xl:px-2.5 py-2 text-[13.5px] font-medium border-b-2 transition-colors whitespace-nowrap ${
                      active
                        ? 'font-semibold'
                        : 'border-transparent text-slate-600 hover:text-[#0f294a] hover:border-[#d97706]'
                    }`}
                  >
                    {item.title}
                  </Link>
                );
              })}
            </nav>

            {/* Tombol Masuk / Portal Pengurus (Desktop) + Hamburger Mobile */}
            <div className="flex items-center gap-2 shrink-0">
              <Link
                to={isStaff ? '/admin' : '/login'}
                style={{ backgroundColor: primaryColor }}
                className="hidden lg:inline-flex items-center justify-center min-h-[38px] px-4 py-2 text-[13px] font-semibold text-white rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                {isStaff ? 'Dasbor Admin' : 'Masuk'}
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen((o) => !o)}
                aria-expanded={mobileOpen}
                aria-controls="mobile-nav-drawer"
                aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                className="lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Drawer Mobile & Tablet */}
          {mobileOpen && (
            <>
              <div
                aria-hidden="true"
                onClick={() => setMobileOpen(false)}
                className="lg:hidden fixed inset-x-0 top-16 bottom-0 bg-slate-950/35 z-30"
              />
              <nav
                id="mobile-nav-drawer"
                aria-label="Menu Navigasi Ponsel"
                className="lg:hidden relative z-40 border-t border-slate-200 bg-white px-4 sm:px-6 py-3 space-y-1 max-h-[calc(100dvh-4rem)] overflow-y-auto shadow-lg"
              >
                {topMenuItems.map((item) => {
                  const active = isNavItemActive(item.url, item.id);
                  const isExternal = item.url.startsWith('http');
                  const children = getChildren(item.id);
                  const hasChildren = children.length > 0;
                  const isExpanded = Boolean(expandedMobileGroups[item.id]);

                  return (
                    <div key={item.id} className="rounded-lg">
                      <div className="flex items-center justify-between gap-1">
                        {isExternal ? (
                          <a
                            href={item.url}
                            target={item.target || '_self'}
                            rel="noreferrer"
                            onClick={() => setMobileOpen(false)}
                            className="flex-1 flex items-center min-h-[44px] px-2.5 rounded-lg text-[15px] font-medium text-slate-800 hover:bg-slate-50 hover:text-[#0f294a]"
                          >
                            {item.title}
                          </a>
                        ) : (
                          <Link
                            to={item.url}
                            onClick={() => setMobileOpen(false)}
                            style={active ? { color: primaryColor } : undefined}
                            className={`flex-1 flex items-center min-h-[44px] px-2.5 rounded-lg text-[15px] transition-colors ${
                              active
                                ? 'font-semibold bg-slate-100'
                                : 'font-medium text-slate-800 hover:bg-slate-50 hover:text-[#0f294a]'
                            }`}
                          >
                            {item.title}
                          </Link>
                        )}
                        {hasChildren && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedMobileGroups((prev) => ({
                                ...prev,
                                [item.id]: !isExpanded,
                              }))
                            }
                            aria-expanded={isExpanded}
                            aria-label={`${isExpanded ? 'Tutup' : 'Buka'} sub-menu ${item.title}`}
                            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
                          >
                            <ChevronDown
                              className={`w-4 h-4 transition-transform ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        )}
                      </div>

                      {hasChildren && isExpanded && (
                        <div className="pl-3 pr-1 pb-1.5 space-y-0.5 border-b border-slate-100 mb-1">
                          {children.map((ch) => {
                            const childActive = isSubmenuItemActive(ch.url);
                            return (
                              <Link
                                key={ch.id}
                                to={ch.url}
                                onClick={() => setMobileOpen(false)}
                                style={childActive ? { color: primaryColor } : undefined}
                                className={`flex items-center min-h-[40px] pl-4 pr-3 rounded-lg text-[14px] leading-snug transition-colors ${
                                  childActive
                                    ? 'font-semibold bg-slate-100/90'
                                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#0f294a]'
                                }`}
                              >
                                {ch.title}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="pt-2 mt-2 border-t border-slate-200">
                  <Link
                    to={isStaff ? '/admin' : '/login'}
                    onClick={() => setMobileOpen(false)}
                    style={{ backgroundColor: primaryColor }}
                    className="flex items-center justify-center min-h-[44px] w-full px-4 py-2.5 text-[15px] font-semibold text-white rounded-lg hover:opacity-90 transition-opacity"
                  >
                    {isStaff ? 'Dasbor Admin' : 'Masuk / Login Admin'}
                  </Link>
                </div>
              </nav>
            </>
          )}
        </header>

        {/* Konten Halaman */}
        <main className="flex-1 min-w-0">
          <Outlet />
        </main>

        {/* Footer Modern Padat Berwarna Tema */}
        <footer
          className="mt-8 sm:mt-10 text-sm text-white/85 font-sans"
          style={{
            borderTop: `3px solid ${accentColor}`,
            background: `linear-gradient(135deg, ${footerBgStart} 0%, ${footerBgEnd} 70%, ${mixHex(
              footerBgEnd,
              accentColor,
              0.14
            )} 100%)`,
          }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-7 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 lg:gap-8">
            {/* KOLOM 1: Identitas & Lokasi Ringkas */}
            <div className="md:col-span-12 lg:col-span-5 space-y-2 min-w-0 text-center md:text-left">
              <div className="flex flex-col md:flex-row items-center gap-2 md:gap-3">
                {options.theme_logo_url && !logoError && (
                  <img
                    src={options.theme_logo_url}
                    alt={`Logo ${options.site_title}`}
                    referrerPolicy="no-referrer"
                    onError={() => setLogoError(true)}
                    className="w-9 h-9 md:w-10 md:h-10 rounded-lg bg-white p-1 object-contain shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <h2 className="font-display text-base sm:text-lg font-bold text-white leading-tight">
                    {options.site_title} &mdash; Distrik VI Dairi
                  </h2>
                  <p
                    className="text-xs font-medium mt-0.5"
                    style={{ color: footerGoldTint }}
                  >
                    {FOOTER_CONFIG.tagline}
                  </p>
                </div>
              </div>

              <div className="flex flex-col md:flex-row md:flex-wrap items-center md:justify-between gap-2 pt-0.5 text-[12.5px] sm:text-[13.5px] text-white/80">
                <p className="inline-flex items-start justify-center md:justify-start gap-1.5 min-w-0 max-w-md md:max-w-none">
                  <MapPin
                    className="w-3.5 h-3.5 shrink-0 mt-0.5 md:mt-1"
                    style={{ color: footerGoldTint }}
                    aria-hidden="true"
                  />
                  <span className="leading-snug">{FOOTER_CONFIG.address}</span>
                </p>
                <a
                  href={FOOTER_CONFIG.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Lihat lokasi HKBP Ressort Hutaraja di Google Maps (buka di tab baru)"
                  className="inline-flex items-center justify-center gap-1.5 min-h-[32px] lg:min-h-[30px] px-3 py-1 text-xs font-semibold rounded-md bg-white/10 border border-white/20 text-white hover:bg-white/18 transition-colors shrink-0 whitespace-nowrap"
                >
                  <span>Google Maps</span>
                  <ExternalLink className="w-3 h-3 shrink-0 text-white/75" aria-hidden="true" />
                </a>
              </div>

              {widgets
                .filter(
                  (w) =>
                    w.area === 'footer_1' &&
                    w.is_active &&
                    w.widget_type === 'seasonal_schedule'
                )
                .map((w) => (
                  <PublicWidgetCard key={w.id} widget={w} options={options} compact />
                ))}
            </div>

            {/* KOLOM 2: Peta Situs HKBP (Padat 2 Kolom Simetris) */}
            <div className="md:col-span-6 lg:col-span-4 space-y-2 min-w-0 border-t border-white/10 pt-3.5 md:border-t-0 md:pt-0">
              <h3
                className="font-semibold uppercase tracking-[0.12em] text-[10.5px] sm:text-[11px] text-center md:text-left"
                style={{ color: footerGoldTint }}
              >
                Peta Situs HKBP
              </h3>
              <nav aria-label="Peta Situs HKBP">
                <ul className="grid grid-cols-2 gap-1.5 md:gap-x-4 md:gap-y-0.5 text-[12.5px] sm:text-[13.5px]">
                  {sitemapLinks.map((item) => (
                    <li key={item.id}>
                      <Link
                        to={item.url}
                        className="flex md:inline-flex items-center justify-center md:justify-start min-h-[34px] lg:min-h-[28px] px-2 md:px-0 rounded border border-white/10 bg-white/[0.04] md:border-0 md:bg-transparent text-white/85 hover:bg-white/[0.08] md:hover:bg-transparent hover:text-white md:hover:underline decoration-1 underline-offset-4 transition-colors text-center md:text-left"
                      >
                        {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>

              {widgets
                .filter(
                  (w) =>
                    w.area === 'footer_2' &&
                    w.is_active &&
                    w.widget_type === 'seasonal_schedule'
                )
                .map((w) => (
                  <PublicWidgetCard key={w.id} widget={w} options={options} compact />
                ))}
            </div>

            {/* KOLOM 3: Media Sosial & Kontak Singkat */}
            <div className="md:col-span-6 lg:col-span-3 space-y-2 min-w-0 border-t border-white/10 pt-3.5 md:border-t-0 md:pt-0">
              <h3
                className="font-semibold uppercase tracking-[0.12em] text-[10.5px] sm:text-[11px] text-center md:text-left"
                style={{ color: footerGoldTint }}
              >
                Kontak &amp; Media Sosial
              </h3>

              <div className="flex flex-wrap md:flex-col items-stretch md:items-start justify-center gap-1.5 md:gap-1 text-[12.5px] sm:text-[13.5px] text-white/85">
                {socialLinks.map((social) => {
                  const SocialIcon = social.icon;
                  return (
                    <a
                      key={social.key}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.ariaLabel}
                      className="flex-1 basis-[calc(50%-0.25rem)] md:flex-none md:basis-auto inline-flex items-center justify-center md:justify-start gap-1.5 md:gap-2 min-h-[34px] lg:min-h-[28px] px-2.5 md:px-0 rounded border border-white/10 bg-white/[0.04] md:border-0 md:bg-transparent hover:bg-white/[0.08] md:hover:bg-transparent hover:text-white md:hover:underline underline-offset-4 transition-colors whitespace-nowrap"
                    >
                      <SocialIcon
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: footerGoldTint }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{social.label}</span>
                    </a>
                  );
                })}
                {options.church_phone && (
                  <a
                    href={`tel:${options.church_phone.replace(/[^+\d]/g, '')}`}
                    className="flex-1 basis-[calc(50%-0.25rem)] md:flex-none md:basis-auto inline-flex items-center justify-center md:justify-start gap-1.5 md:gap-2 min-h-[34px] lg:min-h-[28px] px-2.5 md:px-0 rounded border border-white/10 bg-white/[0.04] md:border-0 md:bg-transparent hover:bg-white/[0.08] md:hover:bg-transparent hover:text-white md:hover:underline underline-offset-4 transition-colors font-mono-num whitespace-nowrap"
                  >
                    <Phone
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: footerGoldTint }}
                      aria-hidden="true"
                    />
                    <span>{options.church_phone}</span>
                  </a>
                )}
                {options.admin_email && (
                  <a
                    href={`mailto:${options.admin_email}`}
                    className="basis-full md:basis-auto inline-flex items-center justify-center md:justify-start gap-1.5 md:gap-2 min-h-[34px] lg:min-h-[28px] px-2.5 md:px-0 rounded border border-white/10 bg-white/[0.04] md:border-0 md:bg-transparent hover:bg-white/[0.08] md:hover:bg-transparent hover:text-white md:hover:underline underline-offset-4 transition-colors break-all"
                  >
                    <Mail
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: footerGoldTint }}
                      aria-hidden="true"
                    />
                    <span>{options.admin_email}</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Baris Bawah Padat */}
          <div className="border-t border-white/12 bg-black/15 pb-[env(safe-area-inset-bottom)]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row items-center justify-between gap-1 sm:gap-2 text-center sm:text-left">
              <p className="text-[11.5px] sm:text-xs text-white/75 leading-snug">
                &copy; {new Date().getFullYear()} {options.site_title}, Distrik VI Dairi
              </p>

              <p
                className="text-[11.5px] sm:text-xs font-semibold tracking-[0.08em] leading-snug"
                style={{ color: footerGoldTint }}
              >
                Koinonia &nbsp;&middot;&nbsp; Marturia &nbsp;&middot;&nbsp; Diakonia
              </p>

              <Link
                to={isStaff ? '/admin' : '/login'}
                className="inline-flex items-center justify-center min-h-[32px] sm:min-h-[28px] px-2.5 text-xs font-medium text-white/80 hover:text-white hover:underline underline-offset-4 transition-colors"
              >
                Login Admin
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </PublicSiteContext.Provider>
  );
}
