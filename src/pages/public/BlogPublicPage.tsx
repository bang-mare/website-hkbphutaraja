import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Search, User } from 'lucide-react';
import { usePublicSite } from '../../layouts/PublicLayout';
import { usePageSeo } from '../../hooks/usePageSeo';
import { PortalEditButton, usePortalText } from '../../components/PortalSectionHeading';
import { sanitizeHtml } from '../../lib/blocks';
import { fetchTerms } from '../../lib/cmsData';
import {
  fetchPublishedPostBySlug,
  fetchPublishedPosts,
  normalizeOgImageUrl,
  resolvePostExcerpt,
  resolvePostFeaturedImage,
  resolvePostOgImage,
} from '../../lib/publicData';
import { PostThumbnail } from '../../components/PostThumbnail';
import { PublicWidgetCard } from '../../components/PublicWidgetCard';
import { ShareButtons } from '../../components/ShareButtons';
import type { PostRecord, Term } from '../../types/cms';

function normalizeMediaRef(url: string): string {
  const raw = url.trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw, 'https://placeholder.local');
    return parsed.pathname.replace(/\/+$/, '');
  } catch {
    return raw.split('?')[0].trim();
  }
}

function stripHeroImageFromHtml(
  html: string,
  heroUrl: string
): { bodyHtml: string; heroCaption: string } {
  if (!html || !heroUrl || typeof DOMParser === 'undefined') {
    return { bodyHtml: html, heroCaption: '' };
  }
  const targetRef = normalizeMediaRef(heroUrl);
  if (!targetRef) return { bodyHtml: html, heroCaption: '' };

  const doc = new DOMParser().parseFromString(html, 'text/html');
  let heroCaption = '';
  const imgs = Array.from(doc.body.querySelectorAll('img'));

  for (const img of imgs) {
    const src = img.getAttribute('src') || '';
    if (normalizeMediaRef(src) !== targetRef) continue;

    const figure = img.closest('figure');
    if (figure && figure.querySelectorAll('img').length === 1) {
      const cap = figure.querySelector('figcaption')?.textContent?.trim() || '';
      if (cap && !heroCaption) heroCaption = cap;
      figure.remove();
    } else {
      img.remove();
    }
  }

  return {
    bodyHtml: doc.body.innerHTML.trim(),
    heroCaption,
  };
}

export function BlogPublicPage({
  filterMode,
}: {
  filterMode?: 'category' | 'tag';
}) {
  const { slug } = useParams<{ slug?: string }>();
  const { options, widgets } = usePublicSite();

  const isDetail = Boolean(slug && !filterMode);

  const [posts, setPosts] = useState<PostRecord[]>([]);
  const [categories, setCategories] = useState<Term[]>([]);
  const [tags, setTags] = useState<Term[]>([]);
  const [detail, setDetail] = useState<PostRecord | null>(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(
    filterMode === 'category' && slug ? slug : 'all'
  );
  const [selectedTag, setSelectedTag] = useState<string>(
    filterMode === 'tag' && slug ? slug : 'all'
  );
  const [page, setPage] = useState(1);

  const headerText = usePortalText('berita.header');

  const fallbackOgImage = normalizeOgImageUrl(
    options.theme_hero_image_url ||
      '/src/assets/images/church_hero_sanctuary_1795501235668.jpg'
  );

  usePageSeo({
    title: isDetail && detail ? detail.title : headerText.title,
    description:
      isDetail && detail
        ? resolvePostExcerpt(detail, 180)
        : `Kumpulan berita pelayanan, renungan, dan pengumuman ${options.site_title}.`,
    siteTitle: options.site_title,
    image:
      isDetail && detail
        ? resolvePostOgImage(detail, fallbackOgImage)
        : fallbackOgImage,
    type: isDetail && detail ? 'article' : 'website',
  });

  useEffect(() => {
    if (filterMode === 'category') {
      setSelectedCategory(slug || 'all');
      setSelectedTag('all');
    } else if (filterMode === 'tag') {
      setSelectedTag(slug || 'all');
      setSelectedCategory('all');
    }
    setPage(1);
  }, [filterMode, slug]);

  useEffect(() => {
    setLoading(true);
    if (isDetail && slug) {
      fetchPublishedPostBySlug(slug, 'post').then((post) => {
        setDetail(post);
        setLoading(false);
      });
    } else {
      Promise.all([
        fetchPublishedPosts('post', 100),
        fetchTerms('category'),
        fetchTerms('post_tag'),
      ]).then(([list, cats, tagList]) => {
        setPosts(list);
        setCategories(cats);
        setTags(tagList);
        setLoading(false);
      });
    }
  }, [isDetail, slug]);

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      if (
        selectedCategory !== 'all' &&
        !p.terms?.some((t) => t.taxonomy === 'category' && t.slug === selectedCategory)
      ) {
        return false;
      }
      if (
        selectedTag !== 'all' &&
        !p.terms?.some((t) => t.taxonomy === 'post_tag' && t.slug === selectedTag)
      ) {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          p.title.toLowerCase().includes(q) || p.excerpt.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [posts, selectedCategory, selectedTag, search]);

  const perPage = options.posts_per_page || 10;
  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / perPage));
  const pagedPosts = filteredPosts.slice((page - 1) * perPage, page * perPage);

  const primaryColor = options.theme_primary_color || '#0f294a';
  const accentColor = options.theme_accent_color || '#d97706';
  const sidebarWidgets = widgets.filter((w) => w.area === 'sidebar' && w.is_active);

  if (isDetail) {
    if (loading) {
      return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-[15px] text-slate-500">
          Memuat artikel...
        </div>
      );
    }
    if (!detail) {
      return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
          <h1 className="heading-page font-display font-bold text-[#0f172a]">
            Artikel tidak ditemukan
          </h1>
          <Link
            to="/berita"
            className="inline-flex items-center min-h-[44px] text-[15px] font-semibold underline"
            style={{ color: primaryColor }}
          >
            &larr; Kembali ke Berita
          </Link>
        </div>
      );
    }

    const cover = resolvePostFeaturedImage(detail);
    const { bodyHtml, heroCaption } = stripHeroImageFromHtml(
      detail.content_html || '',
      cover
    );
    const subtitle =
      typeof detail.meta?.subtitle === 'string' ? detail.meta.subtitle.trim() : '';
    const authorName =
      detail.author?.display_name ||
      (typeof detail.meta?.author_name === 'string' ? detail.meta.author_name.trim() : '');

    return (
      <div className="bg-[#f8fafc] min-h-[70vh]">
        <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <Link
              to="/berita"
              className="inline-flex items-center gap-1.5 min-h-[44px] text-[15px] font-semibold hover:underline"
              style={{ color: primaryColor }}
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Semua Berita &amp; Artikel</span>
            </Link>

            <ShareButtons
              variant="compact"
              title={detail.title}
              path={`/berita/${detail.slug}`}
              excerpt={detail.excerpt}
              primaryColor={primaryColor}
            />
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-xl p-6 sm:p-10 md:p-12 shadow-2xs space-y-6">
            <header className="space-y-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-slate-500 font-mono-num">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
                  {new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(
                    new Date(detail.published_at || detail.created_at)
                  )}
                </span>
                {authorName && (
                  <span className="inline-flex items-center gap-1.5 font-sans">
                    <User className="w-4 h-4 shrink-0" style={{ color: primaryColor }} />
                    {authorName}
                  </span>
                )}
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

              {detail.terms && detail.terms.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium pt-0.5">
                  {detail.terms.map((t) => (
                    <Link
                      key={t.id}
                      to={
                        t.taxonomy === 'category'
                          ? `/kategori/${t.slug}`
                          : `/tag/${t.slug}`
                      }
                      className="inline-flex items-center min-h-[32px] underline text-slate-600 hover:text-[#0f294a]"
                    >
                      {t.taxonomy === 'post_tag' ? `#${t.name}` : t.name}
                    </Link>
                  ))}
                </div>
              )}
            </header>

            {cover && (
              <figure className="space-y-2">
                <img
                  src={cover}
                  alt={detail.title}
                  referrerPolicy="no-referrer"
                  className="w-auto max-w-full h-auto max-h-[80dvh] object-contain rounded-xl border border-[#e2e8f0] mx-auto block"
                />
                {heroCaption && (
                  <figcaption className="text-sm text-slate-500 italic text-center">
                    {heroCaption}
                  </figcaption>
                )}
              </figure>
            )}

            <div
              className="hkbp-prose max-w-[68ch] [&_iframe]:w-full [&_iframe]:aspect-video [&_img]:w-auto [&_img]:max-w-full [&_img]:h-auto [&_img]:max-h-[80dvh] [&_img]:object-contain [&_img]:rounded-lg [&_img]:mx-auto"
              dangerouslySetInnerHTML={{
                __html: sanitizeHtml(bodyHtml || '<p>Belum ada isi artikel.</p>'),
              }}
            />

            <div className="pt-6 border-t border-[#e2e8f0]">
              <ShareButtons
                variant="bar"
                title={detail.title}
                path={`/berita/${detail.slug}`}
                excerpt={detail.excerpt}
                primaryColor={primaryColor}
              />
            </div>
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="bg-[#f8fafc]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <header className="mb-8">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <p
              className="text-xs uppercase tracking-[0.12em] font-semibold"
              style={{ color: accentColor }}
            >
              {headerText.eyebrow}
            </p>
            <PortalEditButton textKey="berita.header" />
          </div>
          <h1 className="heading-page font-display font-bold text-[#0f172a] mb-2">
            {headerText.title}
          </h1>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6 min-w-0">
            {/* Bar Pencarian */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-0 w-full sm:w-auto">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari berita, renungan, atau pengumuman..."
                  className="w-full min-h-[44px] h-11 pl-9 pr-3 bg-white border border-slate-300 rounded-lg text-base sm:text-sm focus:outline-none focus:border-[#0f294a]"
                />
              </div>
              {(selectedCategory !== 'all' || selectedTag !== 'all') && (
                <Link
                  to="/berita"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSelectedTag('all');
                  }}
                  className="inline-flex items-center min-h-[44px] px-2 text-sm font-semibold underline text-slate-600 hover:text-[#0f294a]"
                >
                  Reset filter
                </Link>
              )}
            </div>

            {loading ? (
              <p className="text-[15px] text-slate-500">Memuat berita...</p>
            ) : pagedPosts.length === 0 ? (
              <div className="surface-card p-8 text-center text-[15px] text-slate-600">
                Belum ada artikel yang cocok dengan filter Anda.
              </div>
            ) : (
              <div className="space-y-5">
                {pagedPosts.map((post) => {
                  const thumb = resolvePostFeaturedImage(post);
                  const categoryName = post.terms?.find((t) => t.taxonomy === 'category')?.name;
                  return (
                    <article
                      key={post.id}
                      className="surface-card overflow-hidden flex flex-col sm:flex-row group"
                    >
                      <Link
                        to={`/berita/${post.slug}`}
                        className="w-full aspect-[16/9] sm:w-72 sm:h-[168px] sm:aspect-auto shrink-0 block bg-slate-100"
                      >
                        <PostThumbnail
                          src={thumb}
                          alt={post.title}
                          categoryLabel={categoryName}
                          className="w-full h-full"
                        />
                      </Link>
                      <div className="p-5 flex-1 flex flex-col justify-between min-w-0">
                        <div className="min-w-0">
                          <p className="text-xs text-slate-500 mb-1.5 font-mono-num">
                            {new Intl.DateTimeFormat('id-ID', {
                              dateStyle: 'long',
                            }).format(new Date(post.published_at || post.created_at))}
                          </p>
                          <Link
                            to={`/berita/${post.slug}`}
                            className="font-display text-xl font-bold text-[#0f172a] hover:text-[#0f294a] hover:underline block mb-2 break-words"
                          >
                            {post.title}
                          </Link>
                          <p className="text-[15px] text-slate-600 line-clamp-2 mb-3 break-words">
                            {post.excerpt}
                          </p>
                        </div>
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          <Link
                            to={`/berita/${post.slug}`}
                            className="inline-flex items-center min-h-[44px] sm:min-h-[32px] text-sm font-semibold hover:underline"
                            style={{ color: primaryColor }}
                          >
                            Baca selengkapnya &rarr;
                          </Link>
                          <ShareButtons
                            variant="compact"
                            title={post.title}
                            path={`/berita/${post.slug}`}
                            excerpt={post.excerpt}
                            primaryColor={primaryColor}
                          />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Paginasi */}
            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#e2e8f0] text-sm">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-4 py-2 min-h-[44px] sm:min-h-[38px] border border-slate-300 bg-white hover:bg-slate-50 rounded-lg font-medium disabled:opacity-40 cursor-pointer"
                >
                  &larr; Sebelumnya
                </button>
                <span className="text-slate-600 font-mono-num text-sm">
                  Halaman {page} dari {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-4 py-2 min-h-[44px] sm:min-h-[38px] border border-slate-300 bg-white hover:bg-slate-50 rounded-lg font-medium disabled:opacity-40 cursor-pointer"
                >
                  Berikutnya &rarr;
                </button>
              </div>
            )}
          </div>

          {/* Sidebar Kategori, Tag & Widget */}
          <aside className="lg:col-span-4 space-y-6 min-w-0">
            <div className="surface-card p-5">
              <h2 className="font-display text-lg font-bold text-[#0f172a] mb-3">
                Kategori
              </h2>
              <ul className="space-y-1 text-[15px]">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setPage(1);
                    }}
                    className={`min-h-[40px] flex items-center w-full text-left hover:underline cursor-pointer ${
                      selectedCategory === 'all'
                        ? 'font-semibold text-[#0f294a]'
                        : 'text-slate-700'
                    }`}
                  >
                    Semua Kategori
                  </button>
                </li>
                {categories.map((cat) => (
                  <li key={cat.id} className="flex items-center justify-between gap-2">
                    <Link
                      to={`/kategori/${cat.slug}`}
                      className={`min-h-[40px] flex items-center hover:underline break-words ${
                        selectedCategory === cat.slug
                          ? 'font-semibold text-[#0f294a]'
                          : 'text-slate-700'
                      }`}
                    >
                      {cat.name}
                    </Link>
                    <span className="text-xs text-slate-400 font-mono-num shrink-0">{cat.count}</span>
                  </li>
                ))}
              </ul>
            </div>

            {tags.length > 0 && (
              <div className="surface-card p-5">
                <h2 className="font-display text-lg font-bold text-[#0f172a] mb-3">
                  Topik / Tag
                </h2>
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-[15px]">
                  {tags.map((tag) => (
                    <Link
                      key={tag.id}
                      to={`/tag/${tag.slug}`}
                      className={`inline-flex items-center min-h-[36px] hover:underline ${
                        selectedTag === tag.slug
                          ? 'font-semibold text-[#0f294a]'
                          : 'text-slate-600'
                      }`}
                    >
                      #{tag.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {sidebarWidgets.map((w) => (
              <PublicWidgetCard key={w.id} widget={w} options={options} />
            ))}
          </aside>
        </div>
      </div>
    </div>
  );
}
