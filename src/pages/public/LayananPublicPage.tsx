import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookCheck,
  CheckCircle2,
  ClipboardCopy,
  FileEdit,
  HeartHandshake,
  Mail,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { usePublicSite } from '../../layouts/PublicLayout';
import { usePageSeo } from '../../hooks/usePageSeo';
import { PortalEditButton, usePortalText } from '../../components/PortalSectionHeading';
import { DEFAULT_WIJK, fetchPublicWijk } from '../../lib/publicData';
import type { Wijk } from '../../types/cms';

export type LayananPageMode = 'overview' | 'katekisasi' | 'pelayanan-khusus';

function buildWhatsAppDigits(rawPhone: string): string {
  const digits = (rawPhone || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

const PELAYANAN_KHUSUS_CARDS = [
  {
    code: 'Sakramen',
    title: 'Baptisan Kudus (Tardidi)',
    schedule: 'Sesuai jadwal Ibadah Minggu / Hari Besar',
    requirements: [
      'Surat pengantar dari Sintua Lingkungan (Wijk)',
      'Fotokopi Surat Nikah Gereja Orang Tua & Akta Lahir Anak',
      'Mengikuti bimbingan orang tua / parhalado sebelum pelaksanaan',
    ],
  },
  {
    code: 'Pemberkatan',
    title: 'Martumpol & Pemberkatan Nikah',
    schedule: 'Konfirmasi minimal 1 bulan sebelum tanggal',
    requirements: [
      'Surat Keterangan / Pengantar dari Sintua Wijk & Huria Asal',
      'Surat Baptis, Surat Sidi, dan Pasfoto berdampingan',
      'Mengikuti KPP (Kursus Persiapan Perkawinan) gereja',
    ],
  },
  {
    code: 'Pastoral',
    title: 'Pembinaan & Konseling Pastoral',
    schedule: 'Selasa - Sabtu 09.00 - 15.00 WIB atau Perjanjian',
    requirements: [
      'Kunjungan doa keluarga, orang sakit, atau penghiburan duka',
      'Konseling rohani pranikah maupun pergumulan keluarga',
      'Koordinasi langsung bersama Pendeta Ressort & Parhalado Wijk',
    ],
  },
];

export function LayananPublicPage({ mode = 'overview' }: { mode?: LayananPageMode }) {
  const { options } = usePublicSite();
  const [searchParams] = useSearchParams();
  const legacyTab = searchParams.get('tab');

  const [wijkList, setWijkList] = useState<Wijk[]>(DEFAULT_WIJK);

  // Katekisasi Form State
  const [katName, setKatName] = useState('');
  const [katBirthInfo, setKatBirthInfo] = useState('');
  const [katWijk, setKatWijk] = useState(DEFAULT_WIJK[0].name);
  const [katParentName, setKatParentName] = useState('');
  const [katBaptisDate, setKatBaptisDate] = useState('');
  const [katPhone, setKatPhone] = useState('');
  const [katError, setKatError] = useState('');
  const [katSlip, setKatSlip] = useState('');

  // Pelayanan Khusus Form State
  const [pkType, setPkType] = useState('Sakramen Baptisan Kudus (Tardidi)');
  const [pkApplicant, setPkApplicant] = useState('');
  const [pkWijk, setPkWijk] = useState(DEFAULT_WIJK[0].name);
  const [pkPlanDate, setPkPlanDate] = useState('');
  const [pkPhone, setPkPhone] = useState('');
  const [pkNotes, setPkNotes] = useState('');
  const [pkError, setPkError] = useState('');
  const [pkSlip, setPkSlip] = useState('');

  const [copiedFlag, setCopiedFlag] = useState<'kat' | 'pk' | null>(null);

  const primaryColor = options.theme_primary_color || '#0f294a';
  const accentColor = options.theme_accent_color || '#d97706';

  const headerTextKey =
    mode === 'katekisasi'
      ? 'layanan.katekisasi_header'
      : mode === 'pelayanan-khusus'
      ? 'layanan.khusus_header'
      : 'layanan.overview_header';
  const pageMeta = usePortalText(headerTextKey);
  const katekisasiCardText = usePortalText('layanan.katekisasi_card');
  const katekisasiFormText = usePortalText('layanan.katekisasi_form');

  usePageSeo({
    title: pageMeta.title,
    description: pageMeta.description,
    siteTitle: options.site_title,
  });

  useEffect(() => {
    fetchPublicWijk().then((list) => {
      if (list.length > 0) {
        setWijkList(list);
        setKatWijk(list[0].name);
        setPkWijk(list[0].name);
      }
    });
  }, []);

  const waDigits = useMemo(
    () => buildWhatsAppDigits(options.church_phone || ''),
    [options.church_phone]
  );

  if (mode === 'overview' && legacyTab === 'katekisasi') {
    return <Navigate to="/layanan/katekisasi" replace />;
  }
  if (mode === 'overview' && legacyTab === 'pelayanan-khusus') {
    return <Navigate to="/layanan/pelayanan-khusus" replace />;
  }

  const handleSubmitKatekisasi = (e: FormEvent) => {
    e.preventDefault();
    setKatError('');
    if (!katName.trim() || !katParentName.trim() || !katPhone.trim()) {
      setKatError(
        'Mohon lengkapi Nama Calon Pelajar Sidi, Nama Orang Tua/Wali, dan No. HP/WhatsApp.'
      );
      return;
    }
    const text = [
      `PENDAFTARAN KATEKISASI SIDI - ${options.site_title}`,
      `Nama Lengkap: ${katName.trim()}`,
      `Tempat/Tgl Lahir: ${katBirthInfo.trim() || '-'}`,
      `Wijk / Lingkungan: ${katWijk}`,
      `Tanggal Baptis: ${katBaptisDate.trim() || '-'}`,
      `Nama Orang Tua/Wali: ${katParentName.trim()}`,
      `No. HP / WhatsApp: ${katPhone.trim()}`,
    ].join('\n');
    setKatSlip(text);
  };

  const handleSubmitPelayananKhusus = (e: FormEvent) => {
    e.preventDefault();
    setPkError('');
    if (!pkApplicant.trim() || !pkPhone.trim()) {
      setPkError('Mohon lengkapi Nama Pemohon/Pasangan dan No. HP/WhatsApp.');
      return;
    }
    const text = [
      `PERMOHONAN PELAYANAN KHUSUS - ${options.site_title}`,
      `Jenis Pelayanan: ${pkType}`,
      `Nama Pemohon/Calon: ${pkApplicant.trim()}`,
      `Wijk / Lingkungan: ${pkWijk}`,
      `Rencana Tanggal: ${pkPlanDate.trim() || 'Menyesuaikan jadwal huria'}`,
      `No. HP / WhatsApp: ${pkPhone.trim()}`,
      `Keterangan Tambahan: ${pkNotes.trim() || '-'}`,
    ].join('\n');
    setPkSlip(text);
  };

  const handleCopyText = async (text: string, target: 'kat' | 'pk') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFlag(target);
      window.setTimeout(() => setCopiedFlag(null), 2500);
    } catch {
      setCopiedFlag(null);
    }
  };

  // Halaman Induk Direktori Layanan (/layanan)
  if (mode === 'overview') {
    return (
      <div className="bg-[#f8fafc] min-h-[70vh]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
          <header className="max-w-3xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <p
                className="text-xs uppercase tracking-[0.12em] font-semibold"
                style={{ color: accentColor }}
              >
                {pageMeta.eyebrow}
              </p>
              <PortalEditButton textKey="layanan.overview_header" />
            </div>
            <h1 className="heading-page font-display font-bold text-[#0f172a] [text-wrap:balance]">
              {pageMeta.title}
            </h1>
            <p className="text-[15px] sm:text-base text-slate-600 leading-relaxed">
              {pageMeta.description}
            </p>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <article className="surface-card p-6 flex flex-col justify-between gap-5">
              <div className="space-y-2.5">
                <span
                  className="w-11 h-11 rounded-lg inline-flex items-center justify-center text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  <BookCheck className="w-5 h-5" aria-hidden="true" />
                </span>
                <h2 className="font-display text-xl font-bold text-[#0f172a]">
                  Pendaftaran Katekisasi Sidi
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Informasi jadwal kelas, persyaratan surat baptis &amp; pengantar Sintua, serta formulir pendaftaran calon pelajar Sidi.
                </p>
              </div>
              <Link
                to="/layanan/katekisasi"
                style={{ backgroundColor: primaryColor }}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold text-white hover:opacity-90 transition-opacity"
              >
                <span>Buka Laman Katekisasi Sidi</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
            </article>

            <article className="surface-card p-6 flex flex-col justify-between gap-5">
              <div className="space-y-2.5">
                <span
                  className="w-11 h-11 rounded-lg inline-flex items-center justify-center text-white"
                  style={{ backgroundColor: accentColor }}
                >
                  <HeartHandshake className="w-5 h-5" aria-hidden="true" />
                </span>
                <h2 className="font-display text-xl font-bold text-[#0f172a]">
                  Pelayanan Khusus (Baptis, Nikah, Pembinaan)
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Pengajuan Sakramen Baptisan Kudus, Martumpol &amp; Pemberkatan Nikah, serta konseling atau pembinaan pastoral keluarga.
                </p>
              </div>
              <Link
                to="/layanan/pelayanan-khusus"
                style={{ backgroundColor: primaryColor }}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold text-white hover:opacity-90 transition-opacity"
              >
                <span>Buka Laman Pelayanan Khusus</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
            </article>

            <article className="surface-card p-6 flex flex-col justify-between gap-5">
              <div className="space-y-2.5">
                <span
                  className="w-11 h-11 rounded-lg inline-flex items-center justify-center text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  <FileEdit className="w-5 h-5" aria-hidden="true" />
                </span>
                <h2 className="font-display text-xl font-bold text-[#0f172a]">
                  Usulan Perubahan Data Jemaat
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Formulir daring pembaruan biodata keluarga, tambah anggota / anak lahir, pindah/mutasi Wijk, dan pelacakan status berkas.
                </p>
              </div>
              <Link
                to="/layanan/perubahan-data"
                style={{ backgroundColor: accentColor }}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold text-white hover:opacity-90 transition-opacity"
              >
                <span>Buka Laman Perubahan Data</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
            </article>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#f8fafc] min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-7">
        <div className="space-y-3">
          <Link
            to="/layanan"
            className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
            style={{ color: primaryColor }}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Semua Layanan Jemaat</span>
          </Link>

          <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <p
                  className="text-xs uppercase tracking-[0.12em] font-semibold"
                  style={{ color: accentColor }}
                >
                  {pageMeta.eyebrow}
                </p>
                <PortalEditButton textKey={headerTextKey} />
              </div>
              <h1 className="heading-page font-display font-bold text-[#0f172a] mb-2">
                {pageMeta.title}
              </h1>
              <p className="text-[15px] sm:text-base text-slate-600 leading-relaxed">
                {pageMeta.description}
              </p>
            </div>
            <Link
              to="/layanan/perubahan-data"
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 shrink-0 whitespace-nowrap"
            >
              <FileEdit className="w-4 h-4 shrink-0" style={{ color: accentColor }} aria-hidden="true" />
              <span>Usulan Perubahan Data Jemaat &rarr;</span>
            </Link>
          </header>
        </div>

        {mode === 'katekisasi' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Informasi Persyaratan Katekisasi */}
            <section className="lg:col-span-5 surface-card overflow-hidden">
              <div
                className="px-5 py-4 text-white"
                style={{
                  background: `linear-gradient(135deg, ${primaryColor} 0%, #0f294a 100%)`,
                  borderBottom: `3px solid ${accentColor}`,
                }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs uppercase tracking-[0.12em] font-semibold text-amber-200">
                    {katekisasiCardText.eyebrow}
                  </p>
                  <PortalEditButton textKey="layanan.katekisasi_card" tone="dark" />
                </div>
                <h2 className="font-display text-xl font-bold text-white mt-0.5">
                  {katekisasiCardText.title}
                </h2>
              </div>

              <div className="p-5 space-y-4 text-sm text-slate-700">
                <p className="leading-relaxed">
                  Katekisasi Sidi merupakan masa pembelajaran Alkitab, Katekismus Luther, dan Tata Gereja HKBP sebelum peneguhan sidi di hadapan jemaat.
                </p>

                <div className="rounded-lg border border-slate-200 bg-[#f8fafc] p-3.5 space-y-1">
                  <p className="text-xs uppercase tracking-[0.08em] font-semibold text-slate-500">
                    Jadwal Kelas Belajar
                  </p>
                  <p className="font-semibold text-[#0f172a]">
                    Setiap Sabtu · 15.00 WIB (Gereja Induk Hutaraja)
                  </p>
                  <p className="text-xs text-slate-500">
                    Dibimbing oleh Pendeta Ressort &amp; Guru Huria
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="font-semibold text-[#0f172a]">
                    Persyaratan Berkas Pendaftaran:
                  </p>
                  <ul className="space-y-1.5 text-slate-600 list-disc pl-5">
                    <li>Usia minimal 15 tahun / duduk di bangku kelas IX SMP atau sederajat.</li>
                    <li>Fotokopi Surat Baptis (Tardidi) yang sah dari gereja.</li>
                    <li>Surat pengantar / rekomendasi dari Sintua Lingkungan (Wijk).</li>
                    <li>Pasfoto ukuran 3x4 sebanyak 2 lembar untuk buku induk sidi.</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Formulir Pendaftaran Katekisasi Sidi */}
            <section className="lg:col-span-7 surface-card p-5 sm:p-6 space-y-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-bold text-[#0f172a]">
                    {katekisasiFormText.title}
                  </h2>
                  <PortalEditButton textKey="layanan.katekisasi_form" />
                </div>
                <p className="text-sm text-slate-600 mt-1">
                  {katekisasiFormText.description}
                </p>
              </div>

              <form onSubmit={handleSubmitKatekisasi} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Nama Lengkap Calon Pelajar Sidi *
                    </label>
                    <input
                      type="text"
                      value={katName}
                      onChange={(e) => setKatName(e.target.value)}
                      placeholder="Contoh: Daniel Simanjuntak"
                      className="w-full min-h-[42px] px-3 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#0f294a]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Tempat &amp; Tanggal Lahir
                    </label>
                    <input
                      type="text"
                      value={katBirthInfo}
                      onChange={(e) => setKatBirthInfo(e.target.value)}
                      placeholder="Contoh: Sidikalang, 12 Mei 2010"
                      className="w-full min-h-[42px] px-3 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#0f294a]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Lingkungan / Wijk *
                    </label>
                    <select
                      value={katWijk}
                      onChange={(e) => setKatWijk(e.target.value)}
                      className="w-full min-h-[42px] px-3 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#0f294a]"
                    >
                      {wijkList.map((w) => (
                        <option key={w.id} value={w.name}>
                          Wijk {w.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Tanggal / Gereja Baptis
                    </label>
                    <input
                      type="text"
                      value={katBaptisDate}
                      onChange={(e) => setKatBaptisDate(e.target.value)}
                      placeholder="Contoh: 20 Agustus 2010 / HKBP Hutaraja"
                      className="w-full min-h-[42px] px-3 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#0f294a]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Nama Orang Tua / Wali *
                    </label>
                    <input
                      type="text"
                      value={katParentName}
                      onChange={(e) => setKatParentName(e.target.value)}
                      placeholder="Nama Ayah & Ibu"
                      className="w-full min-h-[42px] px-3 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#0f294a]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      No. HP / WhatsApp Aktif *
                    </label>
                    <input
                      type="tel"
                      value={katPhone}
                      onChange={(e) => setKatPhone(e.target.value)}
                      placeholder="08xx-xxxx-xxxx"
                      className="w-full min-h-[42px] px-3 bg-white border border-slate-300 rounded-lg text-sm font-mono-num focus:outline-none focus:border-[#0f294a]"
                    />
                  </div>
                </div>

                {katError && (
                  <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5">
                    {katError}
                  </p>
                )}

                <button
                  type="submit"
                  style={{ backgroundColor: primaryColor }}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-95 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Buat Ringkasan Pendaftaran</span>
                </button>
              </form>

              {katSlip && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Ringkasan Pendaftaran Siap Dikirim ke Sekretariat</span>
                  </div>
                  <pre className="text-xs font-mono-num bg-white border border-emerald-200 rounded-lg p-3 whitespace-pre-wrap text-slate-700">
                    {katSlip}
                  </pre>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {waDigits && (
                      <a
                        href={`https://wa.me/${waDigits}?text=${encodeURIComponent(katSlip)}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{ backgroundColor: accentColor }}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90"
                      >
                        <MessageCircle className="w-4 h-4" aria-hidden="true" />
                        <span>Kirim via WhatsApp Sekretariat</span>
                      </a>
                    )}
                    <a
                      href={`mailto:${options.admin_email}?subject=${encodeURIComponent(
                        `Pendaftaran Katekisasi Sidi - ${katName}`
                      )}&body=${encodeURIComponent(katSlip)}`}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    >
                      <Mail className="w-4 h-4" aria-hidden="true" />
                      <span>Kirim via Email</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyText(katSlip, 'kat')}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <ClipboardCopy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copiedFlag === 'kat' ? 'Tersalin' : 'Salin Teks'}</span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Kartu Panduan Pelayanan Khusus */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {PELAYANAN_KHUSUS_CARDS.map((card) => (
                <article
                  key={card.title}
                  className="surface-card p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <p
                      className="text-xs uppercase tracking-[0.08em] font-semibold"
                      style={{ color: accentColor }}
                    >
                      {card.code}
                    </p>
                    <h2
                      className="font-display text-lg font-bold leading-snug"
                      style={{ color: primaryColor }}
                    >
                      {card.title}
                    </h2>
                    <ul className="space-y-1.5 text-sm text-slate-600 list-disc pl-4">
                      {card.requirements.map((req) => (
                        <li key={req}>{req}</li>
                      ))}
                    </ul>
                  </div>
                  <p className="pt-2.5 border-t border-slate-100 text-xs font-medium text-slate-500">
                    {card.schedule}
                  </p>
                </article>
              ))}
            </div>

            {/* Formulir Permohonan Pelayanan Khusus */}
            <section className="surface-card p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0f172a]">
                  Pengajuan Pelayanan Khusus (Baptis, Nikah, Pembinaan)
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Lengkapi rincian permohonan agar Sekretariat dan Majelis Wijk dapat segera menindaklanjuti jadwal pelayanan bersama Pendeta Ressort.
                </p>
              </div>

              <form onSubmit={handleSubmitPelayananKhusus} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Jenis Pelayanan *
                    </label>
                    <select
                      value={pkType}
                      onChange={(e) => setPkType(e.target.value)}
                      className="w-full min-h-[42px] px-3 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#0f294a]"
                    >
                      <option value="Sakramen Baptisan Kudus (Tardidi)">
                        Sakramen Baptisan Kudus (Tardidi)
                      </option>
                      <option value="Pemberkatan Nikah / Martumpol">
                        Pemberkatan Nikah / Martumpol
                      </option>
                      <option value="Pembinaan & Konseling Pastoral">
                        Pembinaan &amp; Konseling Pastoral
                      </option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Nama Pemohon / Calon Pasangan *
                    </label>
                    <input
                      type="text"
                      value={pkApplicant}
                      onChange={(e) => setPkApplicant(e.target.value)}
                      placeholder="Nama lengkap pemohon / keluarga"
                      className="w-full min-h-[42px] px-3 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#0f294a]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Lingkungan / Wijk *
                    </label>
                    <select
                      value={pkWijk}
                      onChange={(e) => setPkWijk(e.target.value)}
                      className="w-full min-h-[42px] px-3 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#0f294a]"
                    >
                      {wijkList.map((w) => (
                        <option key={w.id} value={w.name}>
                          Wijk {w.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Rencana Tanggal Pelayanan
                    </label>
                    <input
                      type="date"
                      value={pkPlanDate}
                      onChange={(e) => setPkPlanDate(e.target.value)}
                      className="w-full min-h-[42px] px-3 bg-white border border-slate-300 rounded-lg text-sm font-mono-num focus:outline-none focus:border-[#0f294a]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      No. HP / WhatsApp Aktif *
                    </label>
                    <input
                      type="tel"
                      value={pkPhone}
                      onChange={(e) => setPkPhone(e.target.value)}
                      placeholder="08xx-xxxx-xxxx"
                      className="w-full min-h-[42px] px-3 bg-white border border-slate-300 rounded-lg text-sm font-mono-num focus:outline-none focus:border-[#0f294a]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Keterangan / Keperluan Tambahan
                    </label>
                    <input
                      type="text"
                      value={pkNotes}
                      onChange={(e) => setPkNotes(e.target.value)}
                      placeholder="Nama anak/pasangan atau catatan lain"
                      className="w-full min-h-[42px] px-3 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#0f294a]"
                    />
                  </div>
                </div>

                {pkError && (
                  <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5">
                    {pkError}
                  </p>
                )}

                <button
                  type="submit"
                  style={{ backgroundColor: primaryColor }}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-95 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Buat Ringkasan Permohonan</span>
                </button>
              </form>

              {pkSlip && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Ringkasan Permohonan Pelayanan Khusus Siap Dikirim</span>
                  </div>
                  <pre className="text-xs font-mono-num bg-white border border-emerald-200 rounded-lg p-3 whitespace-pre-wrap text-slate-700">
                    {pkSlip}
                  </pre>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {waDigits && (
                      <a
                        href={`https://wa.me/${waDigits}?text=${encodeURIComponent(pkSlip)}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{ backgroundColor: accentColor }}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90"
                      >
                        <MessageCircle className="w-4 h-4" aria-hidden="true" />
                        <span>Kirim via WhatsApp Sekretariat</span>
                      </a>
                    )}
                    <a
                      href={`mailto:${options.admin_email}?subject=${encodeURIComponent(
                        `Permohonan ${pkType} - ${pkApplicant}`
                      )}&body=${encodeURIComponent(pkSlip)}`}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    >
                      <Mail className="w-4 h-4" aria-hidden="true" />
                      <span>Kirim via Email</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyText(pkSlip, 'pk')}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <ClipboardCopy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copiedFlag === 'pk' ? 'Tersalin' : 'Salin Teks'}</span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
