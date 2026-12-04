import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  FileText,
  Images,
  Newspaper,
  Search,
  Sparkles,
  Video,
} from 'lucide-react';
import { usePublicSite } from '../../layouts/PublicLayout';
import { usePageSeo } from '../../hooks/usePageSeo';
import { fetchPublishedPosts, resolvePostFeaturedImage } from '../../lib/publicData';
import { PostThumbnail } from '../../components/PostThumbnail';
import type { PostRecord } from '../../types/cms';

type PublikasiTabKey = 'semua' | 'artikel' | 'galeri';

interface AlbumPhoto {
  url: string;
  alt: string;
}

export function PublikasiPublicPage() {
  const { options } = usePublicSite();
  const [posts, setPosts] = useState<PostRecord[]>([]);
  const [albums, setAlbums] = useState<PostRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<PublikasiTabKey>('semua');
  const [search, setSearch] = useState('');

  const primaryColor = options.theme_primary_color || '#0f294a';
  const accentColor = options.theme_accent_color || '#d97706';

  usePageSeo({
    title: 'Publikasi, Berita Kegiatan & Galeri',
    description: `Pusat publikasi ${options.site_title}: Warta Jemaat, Tata Ibadah, Renungan Harian, Artikel, Berita Kegiatan, dan Galeri.`,
    siteTitle: options.site_title,
  });

  useEffect(() => {
    Promise.all([
      fetchPublishedPosts('post', 18),
      fetchPublishedPosts('album', 12),
    ]).then(([postList, albumList]) => {
      setPosts(postList);
      setAlbums(albumList);
      setLoading(false);
    });
  }, []);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.excerpt || '').toLowerCase().includes(q)
    );
  }, [posts, search]);

  const filteredAlbums = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return albums;
    return albums.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        (a.excerpt || '').toLowerCase().includes(q)
    );
  }, [albums, search]);

  const showArtikel = activeTab === 'semua' || activeTab === 'artikel';
  const showGaleri = activeTab === 'semua' || activeTab === 'galeri';

  return (
    <div className="bg-[#f8fafc] min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        <header className="space-y-4">
          <div className="max-w-3xl">
            <p
              className="text-xs uppercase tracking-[0.12em] font-semibold mb-1.5"
              style={{ color: accentColor }}
            >
              Media &amp; Dokumentasi Huria
            </p>
            <h1 className="heading-page font-display font-bold text-[#0f172a] mb-2">
              Publikasi, Berita Kegiatan &amp; Galeri
            </h1>
            <p className="text-[15px] sm:text-base text-slate-600 leading-relaxed">
              Akses cepat Warta Jemaat digital, Tata Ibadah Minggu, Renungan Harian, artikel pelayanan, serta galeri dokumentasi kegiatan {options.site_title}.
            </p>
          </div>

          {/* Akses Cepat Sub-Kanal Publikasi */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <Link
              to="/warta"
              className="surface-card p-4 flex items-center gap-3.5 hover:border-[#d97706] transition-colors group"
            >
              <span
                className="w-10 h-10 rounded-lg inline-flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: primaryColor }}
              >
                <FileText className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-display font-bold text-[#0f172a] text-base group-hover:underline">
                  Warta Jemaat (Tingting) Digital
                </p>
                <p className="text-xs text-slate-500 truncate">
                  Tingting mingguan &amp; unduhan PDF
                </p>
              </div>
            </Link>

            <Link
              to="/tata-ibadah"
              className="surface-card p-4 flex items-center gap-3.5 hover:border-[#d97706] transition-colors group"
            >
              <span
                className="w-10 h-10 rounded-lg inline-flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: accentColor }}
              >
                <BookOpen className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-display font-bold text-[#0f172a] text-base group-hover:underline">
                  Tata Ibadah Minggu
                </p>
                <p className="text-xs text-slate-500 truncate">
                  Alur liturgi, nats &amp; pujian minggu
                </p>
              </div>
            </Link>

            <Link
              to="/renungan"
              className="surface-card p-4 flex items-center gap-3.5 hover:border-[#d97706] transition-colors group"
            >
              <span
                className="w-10 h-10 rounded-lg inline-flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: primaryColor }}
              >
                <Sparkles className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-display font-bold text-[#0f172a] text-base group-hover:underline">
                  Renungan Harian
                </p>
                <p className="text-xs text-slate-500 truncate">
                  Ayat harian &amp; bacaan rohani
                </p>
              </div>
            </Link>
          </div>
        </header>

        {/* Filter Segmented Control + Pencarian */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-slate-200">
          <div
            role="tablist"
            aria-label="Filter Kanal Publikasi"
            className="flex flex-wrap items-center gap-2"
          >
            {(
              [
                { key: 'semua', label: 'Semua Konten', icon: Newspaper },
                { key: 'artikel', label: 'Artikel & Berita', icon: FileText },
                { key: 'galeri', label: 'Galeri Foto & Video', icon: Images },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.key)}
                  style={
                    isActive
                      ? { backgroundColor: primaryColor, borderColor: primaryColor }
                      : undefined
                  }
                  className={`inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'text-white shadow-xs'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari artikel atau album..."
              className="w-full min-h-[42px] pl-9 pr-3 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#0f294a]"
            />
          </div>
        </div>

        {loading ? (
          <p className="text-[15px] text-slate-500">Memuat konten publikasi...</p>
        ) : (
          <div className="space-y-10">
            {showArtikel && (
              <section className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="heading-section font-display font-bold text-[#0f172a]">
                      Artikel &amp; Berita Kegiatan
                    </h2>
                    <p className="text-sm text-slate-600">
                      Liputan kegiatan pelayanan, pembinaan jemaat, dan kabar ressort terbaru.
                    </p>
                  </div>
                  <Link
                    to="/berita"
                    className="text-sm font-semibold hover:underline shrink-0 whitespace-nowrap"
                    style={{ color: primaryColor }}
                  >
                    Semua Berita &rarr;
                  </Link>
                </div>

                {filteredPosts.length === 0 ? (
                  <div className="surface-card p-6 text-sm text-slate-600">
                    Belum ada artikel atau berita yang cocok dengan pencarian Anda.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredPosts.slice(0, activeTab === 'artikel' ? 18 : 6).map((post) => {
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
                                categoryLabel={categoryName}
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
                                <p className="text-sm text-slate-600 line-clamp-2">
                                  {post.excerpt}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="px-5 pb-5 pt-1">
                            <Link
                              to={`/berita/${post.slug}`}
                              className="text-sm font-semibold hover:underline"
                              style={{ color: primaryColor }}
                            >
                              Baca selengkapnya &rarr;
                            </Link>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {showGaleri && (
              <section className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="heading-section font-display font-bold text-[#0f172a]">
                      Galeri Foto &amp; Video Kegiatan
                    </h2>
                    <p className="text-sm text-slate-600">
                      Album dokumentasi ibadah raya, pesta huria, dan pelayanan lingkungan.
                    </p>
                  </div>
                  <Link
                    to="/galeri"
                    className="text-sm font-semibold hover:underline shrink-0 whitespace-nowrap"
                    style={{ color: primaryColor }}
                  >
                    Semua Album &rarr;
                  </Link>
                </div>

                {filteredAlbums.length === 0 ? (
                  <div className="surface-card p-6 text-sm text-slate-600">
                    Belum ada album galeri yang cocok dengan pencarian Anda.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredAlbums.slice(0, activeTab === 'galeri' ? 12 : 6).map((album) => {
                      const cover = resolvePostFeaturedImage(album);
                      const albumPhotos = (album.meta?.album_photos as AlbumPhoto[]) || [];
                      const videos = (album.meta?.album_videos as string[]) || [];
                      return (
                        <Link
                          key={album.id}
                          to={`/galeri/${album.slug}`}
                          className="surface-card overflow-hidden hover:border-[#d97706] transition-colors flex flex-col group"
                        >
                          <div className="aspect-[16/10] bg-gradient-to-br from-[#0f294a] to-[#1e3a8a] flex items-center justify-center overflow-hidden">
                            {cover ? (
                              <img
                                src={cover}
                                alt={album.title}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                              />
                            ) : (
                              <Images className="w-10 h-10 text-white/50" />
                            )}
                          </div>
                          <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                            <div>
                              <h3 className="font-display text-lg font-bold text-[#0f172a] group-hover:text-[#0f294a] mb-1">
                                {album.title}
                              </h3>
                              {album.excerpt && (
                                <p className="text-sm text-slate-600 line-clamp-2">
                                  {album.excerpt}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-4 text-xs text-slate-500 font-mono-num pt-3 border-t border-slate-100">
                              <span className="inline-flex items-center gap-1">
                                <Images className="w-3.5 h-3.5" style={{ color: primaryColor }} />
                                {albumPhotos.length} foto
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Video className="w-3.5 h-3.5" style={{ color: accentColor }} />
                                {videos.length} video
                              </span>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
