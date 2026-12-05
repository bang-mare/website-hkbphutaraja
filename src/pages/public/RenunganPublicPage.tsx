import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Calendar, Search } from 'lucide-react';
import { usePublicSite } from '../../layouts/PublicLayout';
import { usePageSeo } from '../../hooks/usePageSeo';
import { PortalEditButton, usePortalText } from '../../components/PortalSectionHeading';
import { fetchPublishedPosts, resolvePostFeaturedImage } from '../../lib/publicData';
import { PostThumbnail } from '../../components/PostThumbnail';
import { ShareButtons } from '../../components/ShareButtons';
import type { PostRecord } from '../../types/cms';

export function RenunganPublicPage() {
  const { options } = usePublicSite();
  const [posts, setPosts] = useState<PostRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const primaryColor = options.theme_primary_color || '#0f294a';
  const accentColor = options.theme_accent_color || '#d97706';

  const headerText = usePortalText('renungan.header');
  const ayatEyebrowText = usePortalText('renungan.ayat_eyebrow');

  usePageSeo({
    title: headerText.title,
    description: headerText.description,
    siteTitle: options.site_title,
  });

  useEffect(() => {
    fetchPublishedPosts('post', 40).then((list) => {
      setPosts(list);
      setLoading(false);
    });
  }, []);

  const { devotions, isFallbackList } = useMemo(() => {
    const dedicated = posts.filter(
      (p) =>
        p.terms?.some(
          (t) =>
            t.slug.toLowerCase().includes('renungan') ||
            t.name.toLowerCase().includes('renungan')
        ) || p.title.toLowerCase().includes('renungan')
    );
    if (dedicated.length > 0) {
      return { devotions: dedicated, isFallbackList: false };
    }
    return { devotions: posts.slice(0, 12), isFallbackList: true };
  }, [posts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return devotions;
    return devotions.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.excerpt || '').toLowerCase().includes(q)
    );
  }, [devotions, search]);

  const verseRef = options.daily_verse?.reference || 'Kolose 2:7';
  const verseText =
    options.daily_verse?.text ||
    'Hendaklah kamu berakar di dalam Dia dan dibangun di atas Dia, hendaklah kamu bertambah teguh dalam iman yang telah diajarkan kepadamu, dan hendaklah hatimu melimpah dengan syukur.';

  return (
    <div className="bg-[#f8fafc] min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <p
                className="text-xs uppercase tracking-[0.12em] font-semibold"
                style={{ color: accentColor }}
              >
                {headerText.eyebrow}
              </p>
              <PortalEditButton textKey="renungan.header" />
            </div>
            <h1 className="heading-page font-display font-bold text-[#0f172a] mb-2">
              {headerText.title}
            </h1>
            <p className="text-[15px] sm:text-base text-slate-600 leading-relaxed">
              {headerText.description}
            </p>
          </div>
          <Link
            to="/tata-ibadah"
            className="inline-flex items-center justify-center min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 shrink-0 whitespace-nowrap"
          >
            Lihat Tata Ibadah Minggu &rarr;
          </Link>
        </header>

        {/* Ayat Harian Pilihan */}
        <section
          className="rounded-xl overflow-hidden shadow-xs text-white"
          style={{
            background: `linear-gradient(135deg, ${primaryColor} 0%, #0f294a 100%)`,
            borderBottom: `3px solid ${accentColor}`,
          }}
        >
          <div className="p-6 sm:p-8 space-y-3 max-w-4xl">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.12em] font-semibold text-amber-200">
                <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{ayatEyebrowText.eyebrow}</span>
              </div>
              <PortalEditButton textKey="renungan.ayat_eyebrow" tone="dark" />
            </div>
            <blockquote className="font-display text-xl sm:text-2xl font-bold leading-snug text-white">
              &ldquo;{verseText}&rdquo;
            </blockquote>
            <p className="text-sm font-semibold text-amber-200">
              &mdash; {verseRef}
            </p>
          </div>
        </section>

        {/* Pencarian & Daftar Renungan */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="heading-section font-display font-bold text-[#0f172a]">
                {isFallbackList
                  ? 'Artikel & Bacaan Penguatan Iman'
                  : 'Arsip Renungan & Khotbah'}
              </h2>
              <p className="text-sm text-slate-600">
                {isFallbackList
                  ? 'Publikasi rohani dan kabar pelayanan terbaru dari gereja.'
                  : 'Renungan pilihan untuk dibaca dan direnungkan bersama keluarga di rumah.'}
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari renungan..."
                className="w-full min-h-[42px] pl-9 pr-3 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#0f294a]"
              />
            </div>
          </div>

          {loading ? (
            <p className="text-[15px] text-slate-500">Memuat daftar renungan...</p>
          ) : filtered.length === 0 ? (
            <div className="surface-card p-8 text-center space-y-3">
              <p className="text-[15px] text-slate-600">
                Belum ada renungan tertulis yang cocok dengan pencarian Anda.
              </p>
              <Link
                to="/berita"
                className="inline-flex items-center justify-center min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold text-white"
                style={{ backgroundColor: primaryColor }}
              >
                Jelajahi Semua Berita &amp; Artikel
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map((post) => {
                const thumb = resolvePostFeaturedImage(post);
                const categoryName = post.terms?.find(
                  (t) => t.taxonomy === 'category'
                )?.name;
                return (
                  <article
                    key={post.id}
                    className="surface-card overflow-hidden flex flex-col justify-between group"
                  >
                    <div>
                      <Link to={`/berita/${post.slug}`} className="block">
                        <PostThumbnail
                          src={thumb}
                          alt={post.title}
                          categoryLabel={categoryName || 'Renungan'}
                          className="w-full aspect-[16/9]"
                        />
                      </Link>
                      <div className="p-5 space-y-2">
                        <p className="inline-flex items-center gap-1.5 text-xs text-slate-500 font-mono-num">
                          <Calendar
                            className="w-3.5 h-3.5 shrink-0"
                            style={{ color: accentColor }}
                            aria-hidden="true"
                          />
                          <span>
                            {new Intl.DateTimeFormat('id-ID', {
                              dateStyle: 'long',
                            }).format(new Date(post.published_at || post.created_at))}
                          </span>
                        </p>
                        <h3 className="font-display text-lg font-bold text-[#0f172a] leading-snug">
                          <Link
                            to={`/berita/${post.slug}`}
                            className="hover:underline"
                          >
                            {post.title}
                          </Link>
                        </h3>
                        {post.excerpt && (
                          <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed">
                            {post.excerpt}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="px-5 pb-5 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <Link
                        to={`/berita/${post.slug}`}
                        className="inline-flex items-center text-sm font-semibold hover:underline"
                        style={{ color: primaryColor }}
                      >
                        Baca renungan &rarr;
                      </Link>
                      <ShareButtons
                        variant="compact"
                        title={post.title}
                        path={`/berita/${post.slug}`}
                        excerpt={post.excerpt}
                        primaryColor={primaryColor}
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
