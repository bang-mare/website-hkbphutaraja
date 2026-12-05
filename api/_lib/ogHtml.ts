import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { IncomingMessage } from 'http';

interface OgResolvedMeta {
  title: string;
  description: string;
  siteName: string;
  url: string;
  type: 'article' | 'website';
  imageUrl: string;
  imageWidth?: number;
  imageHeight?: number;
  imageType?: string;
  imageAlt?: string;
}

const DEFAULT_SITE_TITLE = 'HKBP Ressort Hutaraja';
const DEFAULT_SITE_DESC =
  'Website Resmi Gereja HKBP Ressort Hutaraja (Distrik VI Dairi). Jadwal ibadah, warta jemaat, berita huria, dan layanan jemaat.';
const DEFAULT_HERO_IMAGE_PATH = '/src/assets/images/church_hero_sanctuary_1795501235668.jpg';

const RESERVED_SINGLE_SLUGS = new Set([
  'admin',
  'login',
  'wp-admin',
  'wp-login.php',
  'tentang-kami',
  'profil',
  'jadwal-ibadah',
  'warta',
  'berita',
  'kategori',
  'tag',
  'galeri',
  'data-jemaat',
  'dewan',
  'wijk',
  'publikasi',
  'tata-ibadah',
  'renungan',
  'layanan',
  'kontak',
  'api',
  'assets',
  'src',
]);

const STATIC_ROUTE_META: Record<string, { title: string; description: string }> = {
  '/berita': {
    title: 'Berita & Artikel Huria',
    description: 'Kumpulan berita pelayanan, dokumentasi kegiatan, dan artikel jemaat HKBP Ressort Hutaraja.',
  },
  '/renungan': {
    title: 'Renungan Harian & Khotbah',
    description: 'Renungan firman Tuhan, ayat harian, dan refleksi rohani jemaat HKBP Ressort Hutaraja.',
  },
  '/warta': {
    title: 'Warta Jemaat (Tingting)',
    description: 'Arsip Warta Jemaat mingguan dan dokumen Tingting digital HKBP Ressort Hutaraja.',
  },
  '/galeri': {
    title: 'Galeri Kegiatan Gereja',
    description: 'Dokumentasi foto dan video persekutuan serta pelayanan HKBP Ressort Hutaraja.',
  },
  '/jadwal-ibadah': {
    title: 'Jadwal Ibadah & Kegiatan Huria',
    description: 'Jadwal Ibadah Minggu, petugas pelayan ibadah, sermon, katekisasi, dan PHD Lingkungan.',
  },
  '/profil': {
    title: 'Profil & Struktur HKBP Ressort Hutaraja',
    description: 'Sejarah huria, visi-misi, konfesi HKBP, direktori Parhalado, dan fungsionaris gereja.',
  },
  '/tentang-kami': {
    title: 'Tentang HKBP Ressort Hutaraja',
    description: 'Profil singkat, sejarah huria, visi-misi, dan enam lingkungan pelayanan HKBP Ressort Hutaraja.',
  },
  '/kontak': {
    title: 'Kontak & Sekretariat Huria',
    description: 'Alamat gereja, jadwal kantor sekretariat, kontak pelayanan pastoral, dan peta lokasi.',
  },
};

function getServerSupabase(): SupabaseClient | null {
  const url = process.env.VITE_SUPABASE_URL?.trim() || '';
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.VITE_SUPABASE_ANON_KEY?.trim() ||
    '';
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function stripHtmlToText(html: string, maxLength = 180): string {
  const plain = html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();

  if (!plain) return '';
  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength).trimEnd()}...`;
}

function extractMediaUuidFromUrl(url: string): string | null {
  const match = url.match(/\/api\/media\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
  return match?.[1] || null;
}

function normalizeAbsoluteImageUrl(rawUrl: string, baseUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  // Jika menunjuk ke proxy media internal, gunakan ?w=768&og=1 agar berformat JPEG ringan untuk WhatsApp
  const internalMediaId = extractMediaUuidFromUrl(trimmed);
  if (internalMediaId) {
    return `${baseUrl}/api/media/${internalMediaId}?w=768&og=1`;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith('/')) {
    return `${baseUrl}${trimmed}`;
  }

  return '';
}

export function resolveRequestBaseUrl(req: IncomingMessage): string {
  const forwardedHost = req.headers['x-forwarded-host'];
  const rawHost =
    (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost) ||
    req.headers.host ||
    'localhost:3000';
  const host = rawHost.split(',')[0].trim();

  const forwardedProto = req.headers['x-forwarded-proto'];
  const rawProto = Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto;
  let proto = rawProto ? rawProto.split(',')[0].trim().toLowerCase() : '';
  if (!proto) {
    proto = host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https';
  }

  return `${proto}://${host}`.replace(/\/+$/, '');
}

export function shouldServeDynamicOgHtml(
  urlPath: string,
  secFetchDestHeader?: string | string[]
): boolean {
  const cleanPath = urlPath.split('?')[0];
  if (
    cleanPath.startsWith('/api/') ||
    cleanPath.startsWith('/src/') ||
    cleanPath.startsWith('/@') ||
    cleanPath.startsWith('/node_modules/') ||
    cleanPath.startsWith('/assets/')
  ) {
    return false;
  }

  const dest = Array.isArray(secFetchDestHeader)
    ? secFetchDestHeader[0]
    : secFetchDestHeader;
  if (dest && dest !== 'document' && dest !== 'empty') {
    return false;
  }

  // Abaikan request berkas statis ber-ekstensi (js, css, png, xml, json, ico, dll.)
  if (/\.[a-zA-Z0-9]{1,8}$/.test(cleanPath) && cleanPath !== '/wp-login.php') {
    return false;
  }

  return true;
}

function extractPostImageCandidate(post: {
  featured_media_id?: string | null;
  meta?: Record<string, unknown> | null;
  content?: unknown;
  content_html?: string | null;
}): { url: string; mediaId: string | null } {
  const metaUrl = typeof post.meta?.featured_url === 'string' ? post.meta.featured_url.trim() : '';
  if (metaUrl) {
    return { url: metaUrl, mediaId: extractMediaUuidFromUrl(metaUrl) };
  }

  if (post.featured_media_id) {
    return {
      url: `/api/media/${post.featured_media_id}?w=768&og=1`,
      mediaId: post.featured_media_id,
    };
  }

  if (Array.isArray(post.content)) {
    for (const block of post.content as Array<Record<string, unknown>>) {
      if (block?.type === 'image') {
        const blockUrl = typeof block.url === 'string' ? block.url.trim() : '';
        const blockMediaId = typeof block.mediaId === 'string' ? block.mediaId.trim() : '';
        if (blockMediaId) {
          return {
            url: `/api/media/${blockMediaId}?w=768&og=1`,
            mediaId: blockMediaId,
          };
        }
        if (blockUrl) {
          return { url: blockUrl, mediaId: extractMediaUuidFromUrl(blockUrl) };
        }
      }
      if (block?.type === 'gallery' && Array.isArray(block.gallery) && block.gallery.length > 0) {
        const first = block.gallery[0] as Record<string, unknown>;
        const firstUrl = typeof first?.url === 'string' ? first.url.trim() : '';
        if (firstUrl) {
          return { url: firstUrl, mediaId: extractMediaUuidFromUrl(firstUrl) };
        }
      }
    }
  }

  if (post.content_html) {
    const match = post.content_html.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (match?.[1]) {
      const src = match[1].trim();
      return { url: src, mediaId: extractMediaUuidFromUrl(src) };
    }
  }

  const albumPhotos = post.meta?.album_photos;
  if (Array.isArray(albumPhotos) && albumPhotos.length > 0) {
    const first = albumPhotos[0] as Record<string, unknown>;
    const url = typeof first?.url === 'string' ? first.url.trim() : '';
    if (url) return { url, mediaId: extractMediaUuidFromUrl(url) };
  }

  return { url: '', mediaId: null };
}

function parsePostTargetFromPath(cleanPath: string): {
  type: 'post' | 'warta' | 'album' | 'page';
  slug: string;
} | null {
  const normalized = cleanPath.replace(/\/+$/, '') || '/';
  const segments = normalized.split('/').filter(Boolean);
  if (segments.length === 0) return null;

  if (segments.length === 2) {
    const [prefix, rawSlug] = segments;
    const slug = decodeURIComponent(rawSlug);
    if (prefix === 'berita') return { type: 'post', slug };
    if (prefix === 'warta') return { type: 'warta', slug };
    if (prefix === 'galeri') return { type: 'album', slug };
  }

  if (segments.length === 1) {
    const single = decodeURIComponent(segments[0]);
    if (!RESERVED_SINGLE_SLUGS.has(single.toLowerCase())) {
      return { type: 'page', slug: single };
    }
  }

  return null;
}

async function resolveOgMetadata(
  reqPath: string,
  baseUrl: string
): Promise<OgResolvedMeta> {
  const cleanPath = reqPath.split('?')[0] || '/';
  const canonicalUrl = `${baseUrl}${cleanPath === '/' ? '/' : cleanPath}`;

  let siteName = DEFAULT_SITE_TITLE;
  let siteDesc = DEFAULT_SITE_DESC;
  let defaultHeroImage = `${baseUrl}${DEFAULT_HERO_IMAGE_PATH}`;

  const supabase = getServerSupabase();
  if (supabase) {
    try {
      const { data: opts } = await supabase
        .from('options')
        .select('option_name, option_value')
        .in('option_name', [
          'site_title',
          'site_tagline',
          'theme_hero_image_url',
          'theme_logo_url',
        ]);

      const optMap: Record<string, unknown> = {};
      (opts || []).forEach((row: { option_name: string; option_value: unknown }) => {
        optMap[row.option_name] = row.option_value;
      });

      if (typeof optMap.site_title === 'string' && optMap.site_title.trim()) {
        siteName = optMap.site_title.trim();
      }
      if (typeof optMap.site_tagline === 'string' && optMap.site_tagline.trim()) {
        siteDesc = `${optMap.site_tagline.trim()}. Jadwal ibadah, warta jemaat, berita huria, dan layanan jemaat.`;
      }
      const heroRaw =
        typeof optMap.theme_hero_image_url === 'string' && optMap.theme_hero_image_url.trim()
          ? optMap.theme_hero_image_url.trim()
          : typeof optMap.theme_logo_url === 'string'
            ? optMap.theme_logo_url.trim()
            : '';
      const heroAbs = normalizeAbsoluteImageUrl(heroRaw, baseUrl);
      if (heroAbs) {
        defaultHeroImage = heroAbs;
      }

      const target = parsePostTargetFromPath(cleanPath);
      if (target) {
        const { data: post } = await supabase
          .from('posts')
          .select('title, slug, excerpt, content, content_html, featured_media_id, meta')
          .eq('type', target.type)
          .eq('slug', target.slug)
          .eq('status', 'publish')
          .maybeSingle();

        if (post) {
          const postTitle = String(post.title || siteName).trim();
          const fullTitle = postTitle.includes(siteName)
            ? postTitle
            : `${postTitle} — ${siteName}`;
          const postDesc =
            (typeof post.excerpt === 'string' && post.excerpt.trim()) ||
            (typeof post.meta?.subtitle === 'string' && post.meta.subtitle.trim()) ||
            stripHtmlToText(String(post.content_html || ''), 180) ||
            siteDesc;

          const candidate = extractPostImageCandidate(
            post as {
              featured_media_id?: string | null;
              meta?: Record<string, unknown> | null;
              content?: unknown;
              content_html?: string | null;
            }
          );

          let finalImageUrl = normalizeAbsoluteImageUrl(candidate.url, baseUrl) || defaultHeroImage;
          let imageWidth: number | undefined;
          let imageHeight: number | undefined;
          let imageType: string | undefined;

          if (candidate.mediaId) {
            const { data: mediaRow } = await supabase
              .from('media')
              .select('width, height')
              .eq('id', candidate.mediaId)
              .maybeSingle();

            if (mediaRow?.width && mediaRow?.height) {
              const origW = Number(mediaRow.width);
              const origH = Number(mediaRow.height);
              if (origW > 0 && origH > 0) {
                imageWidth = Math.min(origW, 768);
                imageHeight = Math.max(1, Math.round((origH * imageWidth) / origW));
              }
            }
            imageType = 'image/jpeg';
          } else if (/\.jpe?g($|\?)/i.test(finalImageUrl)) {
            imageType = 'image/jpeg';
          } else if (/\.png($|\?)/i.test(finalImageUrl)) {
            imageType = 'image/png';
          }

          return {
            title: fullTitle,
            description: postDesc,
            siteName,
            url: canonicalUrl,
            type: target.type === 'post' || target.type === 'warta' ? 'article' : 'website',
            imageUrl: finalImageUrl,
            imageWidth,
            imageHeight,
            imageType,
            imageAlt: postTitle,
          };
        }
      }
    } catch (err) {
      console.warn('OG metadata lookup fallback:', err);
    }
  }

  const staticMeta = STATIC_ROUTE_META[cleanPath.replace(/\/+$/, '') || '/'];
  const title = staticMeta
    ? `${staticMeta.title} — ${siteName}`
    : `${siteName} — Distrik VI Dairi`;
  const description = staticMeta ? staticMeta.description : siteDesc;

  return {
    title,
    description,
    siteName,
    url: canonicalUrl,
    type: 'website',
    imageUrl: defaultHeroImage,
    imageAlt: title,
  };
}

function injectOgIntoHtml(rawHtml: string, meta: OgResolvedMeta): string {
  let html = rawHtml;

  // Bersihkan tag title & OG/Twitter yang sudah ada agar tidak duplikat
  html = html.replace(/<title>[\s\S]*?<\/title>/i, '');
  html = html.replace(/<meta\s+[^>]*name=["']description["'][^>]*>\s*/gi, '');
  html = html.replace(/<meta\s+[^>]*property=["']og:[^"']+["'][^>]*>\s*/gi, '');
  html = html.replace(/<meta\s+[^>]*name=["']twitter:[^"']+["'][^>]*>\s*/gi, '');
  html = html.replace(/<link\s+[^>]*rel=["']canonical["'][^>]*>\s*/gi, '');

  const tags: string[] = [
    `<title>${escapeHtmlAttr(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<link rel="canonical" href="${escapeHtmlAttr(meta.url)}" />`,
    `<meta property="og:site_name" content="${escapeHtmlAttr(meta.siteName)}" />`,
    `<meta property="og:locale" content="id_ID" />`,
    `<meta property="og:type" content="${meta.type}" />`,
    `<meta property="og:url" content="${escapeHtmlAttr(meta.url)}" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta property="og:image" content="${escapeHtmlAttr(meta.imageUrl)}" />`,
    meta.imageUrl.startsWith('https://')
      ? `<meta property="og:image:secure_url" content="${escapeHtmlAttr(meta.imageUrl)}" />`
      : '',
    meta.imageType
      ? `<meta property="og:image:type" content="${escapeHtmlAttr(meta.imageType)}" />`
      : '',
    meta.imageWidth
      ? `<meta property="og:image:width" content="${meta.imageWidth}" />`
      : '',
    meta.imageHeight
      ? `<meta property="og:image:height" content="${meta.imageHeight}" />`
      : '',
    meta.imageAlt
      ? `<meta property="og:image:alt" content="${escapeHtmlAttr(meta.imageAlt)}" />`
      : '',
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(meta.imageUrl)}" />`,
  ].filter(Boolean);

  const injection = `\n    ${tags.join('\n    ')}\n  `;
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, `${injection}</head>`);
  }
  return `${tags.join('\n')}\n${html}`;
}

export async function buildOgInjectedHtml(
  req: IncomingMessage,
  rawHtml: string
): Promise<string> {
  const baseUrl = resolveRequestBaseUrl(req);
  const reqUrl = req.url || '/';
  const meta = await resolveOgMetadata(reqUrl, baseUrl);
  return injectOgIntoHtml(rawHtml, meta);
}
