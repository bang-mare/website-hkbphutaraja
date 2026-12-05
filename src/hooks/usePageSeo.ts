import { useEffect } from 'react';

interface SeoOptions {
  title: string;
  description?: string;
  siteTitle?: string;
  image?: string;
  type?: 'website' | 'article';
}

function toAbsoluteUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/') && typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${trimmed}`;
  }
  return '';
}

export function usePageSeo({
  title,
  description,
  siteTitle = 'HKBP Ressort Hutaraja',
  image,
  type = 'website',
}: SeoOptions) {
  useEffect(() => {
    const fullTitle = title.includes(siteTitle) ? title : `${title} — ${siteTitle}`;
    document.title = fullTitle;

    const desc =
      description ||
      'Website Resmi Gereja HKBP Ressort Hutaraja (Distrik VI Dairi). Jadwal ibadah, warta jemaat, berita huria, dan layanan jemaat.';

    const setMeta = (selector: string, attr: 'name' | 'property', key: string, value: string) => {
      let el = document.querySelector(selector) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', value);
    };

    setMeta('meta[name="description"]', 'name', 'description', desc);
    setMeta('meta[property="og:type"]', 'property', 'og:type', type);
    setMeta('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    setMeta('meta[property="og:description"]', 'property', 'og:description', desc);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', desc);

    if (typeof window !== 'undefined' && window.location?.href) {
      setMeta('meta[property="og:url"]', 'property', 'og:url', window.location.href);
    }

    const absImage = image ? toAbsoluteUrl(image) : '';
    if (absImage) {
      setMeta('meta[property="og:image"]', 'property', 'og:image', absImage);
      setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', absImage);
    }
  }, [title, description, siteTitle, image, type]);
}
