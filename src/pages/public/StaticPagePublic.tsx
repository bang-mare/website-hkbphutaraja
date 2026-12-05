import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { usePublicSite } from '../../layouts/PublicLayout';
import { usePageSeo } from '../../hooks/usePageSeo';
import { sanitizeHtml } from '../../lib/blocks';
import {
  fetchPublishedPostBySlug,
  normalizeOgImageUrl,
  resolvePostFeaturedImage,
  resolvePostOgImage,
} from '../../lib/publicData';
import type { PostRecord } from '../../types/cms';

export function StaticPagePublic() {
  const { slug } = useParams<{ slug: string }>();
  const { options } = usePublicSite();
  const [page, setPage] = useState<PostRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const fallbackOgImage = normalizeOgImageUrl(
    options.theme_hero_image_url ||
      '/src/assets/images/church_hero_sanctuary_1795501235668.jpg'
  );

  usePageSeo({
    title: page ? page.title : 'Halaman Tidak Ditemukan',
    description: page?.excerpt,
    siteTitle: options.site_title,
    image: page ? resolvePostOgImage(page, fallbackOgImage) : fallbackOgImage,
  });

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchPublishedPostBySlug(slug, 'page').then((data) => {
      setPage(data);
      setLoading(false);
    });
  }, [slug]);

  const primaryColor = options.theme_primary_color || '#0f294a';
  const accentColor = options.theme_accent_color || '#d97706';

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-[15px] text-slate-500">
        Memuat halaman...
      </div>
    );
  }

  if (!page) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-4">
        <p
          className="text-xs uppercase tracking-[0.12em] font-semibold"
          style={{ color: accentColor }}
        >
          Halaman 404
        </p>
        <h1 className="heading-page font-display font-bold text-[#0f172a]">
          Halaman Tidak Ditemukan
        </h1>
        <p className="text-[15px] text-slate-600">
          Maaf, halaman yang Anda cari belum diterbitkan atau alamat tautan telah berubah.
        </p>
        <Link
          to="/"
          style={{ backgroundColor: primaryColor, borderColor: primaryColor }}
          className="btn-navy inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 text-sm rounded-lg"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const cover = resolvePostFeaturedImage(page);
  const subtitle =
    typeof page.meta?.subtitle === 'string' ? page.meta.subtitle.trim() : '';

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="bg-white border border-[#e2e8f0] rounded-xl p-6 sm:p-10 md:p-12 shadow-2xs space-y-6">
        <header className="border-b border-[#e2e8f0] pb-5">
          <h1 className="font-display text-[1.75rem] sm:text-[2.25rem] font-semibold text-[#0f172a] leading-[1.2] tracking-[-0.01em]">
            {page.title}
          </h1>
          {subtitle && (
            <p className="mt-2 italic text-base sm:text-[17px] text-slate-600 leading-relaxed">
              {subtitle}
            </p>
          )}
        </header>

        {cover && (
          <img
            src={cover}
            alt={page.title}
            referrerPolicy="no-referrer"
            className="w-auto max-w-full h-auto max-h-[80dvh] object-contain rounded-xl border border-[#e2e8f0] mx-auto block"
          />
        )}

        <div
          className="hkbp-prose max-w-[68ch] [&_iframe]:w-full [&_iframe]:aspect-video"
          dangerouslySetInnerHTML={{
            __html: sanitizeHtml(page.content_html || ''),
          }}
        />
      </div>
    </article>
  );
}
