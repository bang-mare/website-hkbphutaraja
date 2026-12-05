import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Download, FileText } from 'lucide-react';
import { usePublicSite } from '../../layouts/PublicLayout';
import { usePageSeo } from '../../hooks/usePageSeo';
import { PortalEditButton, usePortalText } from '../../components/PortalSectionHeading';
import { sanitizeHtml } from '../../lib/blocks';
import {
  fetchPublishedPostBySlug,
  fetchPublishedPosts,
  normalizeOgImageUrl,
  resolvePostExcerpt,
  resolvePostOgImage,
} from '../../lib/publicData';
import { PublicWidgetCard } from '../../components/PublicWidgetCard';
import type { PostRecord } from '../../types/cms';

export function WartaPublicPage() {
  const { slug } = useParams<{ slug?: string }>();
  const { options, widgets } = usePublicSite();
  const sidebarWidgets = widgets.filter((w) => w.area === 'sidebar' && w.is_active);

  const [list, setList] = useState<PostRecord[]>([]);
  const [detail, setDetail] = useState<PostRecord | null>(null);
  const [loading, setLoading] = useState(true);

  const headerText = usePortalText('warta.header');
  const fallbackOgImage = normalizeOgImageUrl(
    options.theme_hero_image_url ||
      '/src/assets/images/church_hero_sanctuary_1795501235668.jpg'
  );

  usePageSeo({
    title: slug && detail ? detail.title : headerText.title,
    description:
      slug && detail ? resolvePostExcerpt(detail, 180) : headerText.description,
    siteTitle: options.site_title,
    image:
      slug && detail ? resolvePostOgImage(detail, fallbackOgImage) : fallbackOgImage,
    type: slug && detail ? 'article' : 'website',
  });

  useEffect(() => {
    setLoading(true);
    if (slug) {
      fetchPublishedPostBySlug(slug, 'warta').then((post) => {
        setDetail(post);
        setLoading(false);
      });
    } else {
      fetchPublishedPosts('warta', 30).then((posts) => {
        setList(posts);
        setLoading(false);
      });
    }
  }, [slug]);

  const primaryColor = options.theme_primary_color || '#0f294a';
  const accentColor = options.theme_accent_color || '#d97706';

  if (slug) {
    if (loading) {
      return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-[15px] text-slate-500">
          Memuat warta jemaat...
        </div>
      );
    }

    if (!detail) {
      return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
          <h1 className="heading-page font-display font-bold text-[#0f172a]">
            Warta jemaat tidak ditemukan
          </h1>
          <Link
            to="/warta"
            className="inline-flex items-center min-h-[44px] text-[15px] font-semibold underline"
            style={{ color: primaryColor }}
          >
            &larr; Kembali ke daftar Warta Jemaat
          </Link>
        </div>
      );
    }

    const pdfUrl = (detail.meta?.warta_pdf_url as string) || '';
    const wartaDate = (detail.meta?.warta_date as string) || '';
    const subtitle =
      typeof detail.meta?.subtitle === 'string' ? detail.meta.subtitle.trim() : '';

    return (
      <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-6">
        <Link
          to="/warta"
          className="inline-flex items-center gap-1.5 min-h-[44px] text-[15px] font-semibold hover:underline"
          style={{ color: primaryColor }}
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Semua Warta Jemaat</span>
        </Link>

        <div className="bg-white border border-[#e2e8f0] rounded-xl p-6 sm:p-10 md:p-12 shadow-2xs space-y-6">
          <header className="pb-5 border-b border-[#e2e8f0] space-y-3">
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500 font-mono-num">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
                {wartaDate ||
                  new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(
                    new Date(detail.published_at || detail.created_at)
                  )}
              </span>
            </div>
            <div>
              <h1 className="font-display text-[1.75rem] sm:text-[2.25rem] font-semibold text-[#0f172a] leading-[1.2] tracking-[-0.01em]">
                {detail.title}
              </h1>
              {subtitle && (
                <p className="mt-2 italic text-base sm:text-[17px] text-slate-600 leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>
            {pdfUrl && (
              <div className="pt-2">
                <a
                  href={pdfUrl}
                  style={{ backgroundColor: accentColor, borderColor: accentColor }}
                  className="btn-gold inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm rounded-lg whitespace-nowrap"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Unduh Dokumen PDF Warta</span>
                </a>
              </div>
            )}
          </header>

          <div
            className="hkbp-prose max-w-[68ch]"
            dangerouslySetInnerHTML={{
              __html: sanitizeHtml(detail.content_html || '<p>Isi warta belum tersedia.</p>'),
            }}
          />
        </div>
      </article>
    );
  }

  return (
    <div className="bg-[#f8fafc]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
        <header>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <p
              className="text-xs uppercase tracking-[0.12em] font-semibold"
              style={{ color: accentColor }}
            >
              {headerText.eyebrow}
            </p>
            <PortalEditButton textKey="warta.header" />
          </div>
          <h1 className="heading-page font-display font-bold text-[#0f172a] mb-2">
            {headerText.title}
          </h1>
          <p className="text-[15px] sm:text-base text-slate-600 max-w-2xl leading-relaxed">
            {headerText.description}
          </p>
        </header>

        {loading ? (
          <p className="text-[15px] text-slate-500">Memuat arsip warta...</p>
        ) : (
          <div
            className={
              sidebarWidgets.length > 0
                ? 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-start'
                : undefined
            }
          >
            <div className={sidebarWidgets.length > 0 ? 'lg:col-span-8 min-w-0' : undefined}>
              {list.length === 0 ? (
                <div className="surface-card p-8 text-center text-[15px] text-slate-600">
                  Belum ada Warta Jemaat yang diterbitkan.
                </div>
              ) : (
                <div
                  className={
                    sidebarWidgets.length > 0
                      ? 'grid grid-cols-1 md:grid-cols-2 gap-5'
                      : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'
                  }
                >
                  {list.map((item) => {
                    const pdfUrl = (item.meta?.warta_pdf_url as string) || '';
                    const wartaDate = (item.meta?.warta_date as string) || '';
                    return (
                      <div
                        key={item.id}
                        className="surface-card p-6 flex flex-col justify-between hover:border-[#d97706] transition-colors min-w-0"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs text-slate-500 mb-2 font-mono-num">
                            <FileText className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
                            <span>
                              {wartaDate ||
                                new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(
                                  new Date(item.published_at || item.created_at)
                                )}
                            </span>
                          </div>
                          <Link
                            to={`/warta/${item.slug}`}
                            className="font-display text-xl font-bold text-[#0f172a] hover:text-[#0f294a] hover:underline block mb-2 break-words"
                          >
                            {item.title}
                          </Link>
                          <p className="text-[15px] text-slate-600 line-clamp-3 mb-4 break-words">
                            {item.excerpt}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-sm font-semibold">
                          <Link
                            to={`/warta/${item.slug}`}
                            className="btn-navy inline-flex items-center justify-center px-3.5 py-2 min-h-[44px] sm:min-h-[36px] rounded-md"
                            style={{ backgroundColor: primaryColor, borderColor: primaryColor }}
                          >
                            Baca Online
                          </Link>
                          {pdfUrl && (
                            <a
                              href={pdfUrl}
                              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] hover:underline"
                              style={{ color: accentColor }}
                            >
                              <Download className="w-4 h-4 shrink-0" />
                              <span>Unduh PDF</span>
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {sidebarWidgets.length > 0 && (
              <aside className="lg:col-span-4 space-y-6 min-w-0">
                {sidebarWidgets.map((w) => (
                  <PublicWidgetCard key={w.id} widget={w} options={options} />
                ))}
              </aside>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
