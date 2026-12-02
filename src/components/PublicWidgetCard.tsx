import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Calendar } from 'lucide-react';
import { normalizeSeasonalSchedules } from '../lib/publicData';
import type { SiteOptionsMap, WidgetRecord } from '../types/cms';

function formatShortDate(dateStr: string): string {
  if (!dateStr) return '-';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(parsed);
}

export function PublicWidgetCard({
  widget,
  options,
  compact = false,
}: {
  widget: WidgetRecord;
  options: SiteOptionsMap;
  compact?: boolean;
}) {
  const primaryColor = options.theme_primary_color || '#0f294a';
  const accentColor = options.theme_accent_color || '#d97706';

  const activeSeasonal = useMemo(
    () => normalizeSeasonalSchedules(options.seasonal_schedules).filter((g) => g.is_active),
    [options.seasonal_schedules]
  );

  const bodyText = String(widget.config?.body || '').trim();

  if (widget.widget_type === 'seasonal_schedule') {
    const primaryAgenda = activeSeasonal[0];

    return (
      <div className={compact ? 'pt-3 border-t border-slate-200 space-y-2.5' : 'surface-card p-5 space-y-3'}>
        <div className="flex items-center justify-between gap-2">
          <h2
            className={
              compact
                ? 'font-bold text-[#0f172a] uppercase tracking-[0.08em] text-xs'
                : 'font-display text-lg font-bold text-[#0f172a]'
            }
          >
            {widget.title || 'Jadwal Kegiatan Musiman'}
          </h2>
          {primaryAgenda?.season_label && (
            <span className="text-xs font-semibold" style={{ color: accentColor }}>
              {primaryAgenda.season_label}
            </span>
          )}
        </div>

        {primaryAgenda ? (
          <div className="space-y-2.5">
            <p className="text-sm font-semibold text-[#0f172a]">
              {primaryAgenda.title}
            </p>
            {primaryAgenda.items.length > 0 ? (
              <ul className="divide-y divide-slate-100 text-[13.5px]">
                {primaryAgenda.items.slice(0, 4).map((ev) => (
                  <li key={ev.id} className="py-2 first:pt-0 last:pb-0">
                    <div
                      className="flex items-center gap-1.5 text-xs font-semibold font-mono-num"
                      style={{ color: accentColor }}
                    >
                      <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {formatShortDate(ev.date)} &middot; {ev.start_time.slice(0, 5)} WIB
                      </span>
                    </div>
                    <p className="font-semibold text-slate-800 mt-0.5 leading-snug">
                      {ev.event_name}
                    </p>
                    {ev.location && (
                      <p className="text-xs text-slate-500 mt-0.5">{ev.location}</p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-600">
                Daftar rincian kegiatan untuk agenda ini sedang diperbarui.
              </p>
            )}
            {bodyText && (
              <p className="text-xs text-slate-600 whitespace-pre-line break-words pt-1 border-t border-slate-100">
                {bodyText}
              </p>
            )}
            <Link
              to="/jadwal-ibadah#kegiatan-musiman"
              className="inline-flex items-center min-h-[36px] text-sm font-semibold hover:underline"
              style={{ color: primaryColor }}
            >
              Lihat jadwal lengkap ({primaryAgenda.items.length}) &rarr;
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-slate-600">
              {bodyText || 'Belum ada agenda kegiatan musiman aktif saat ini.'}
            </p>
            <Link
              to="/jadwal-ibadah"
              className="inline-flex items-center min-h-[36px] text-sm font-semibold hover:underline"
              style={{ color: primaryColor }}
            >
              Buka Jadwal Ibadah &rarr;
            </Link>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={compact ? 'pt-3 border-t border-slate-200 space-y-1.5' : 'surface-card p-5 space-y-2'}>
      <h2
        className={
          compact
            ? 'font-bold text-[#0f172a] uppercase tracking-[0.08em] text-xs'
            : 'font-display text-lg font-bold text-[#0f172a]'
        }
      >
        {widget.title}
      </h2>
      {bodyText && (
        <p className="text-[15px] text-slate-600 whitespace-pre-line break-words">
          {bodyText}
        </p>
      )}
      {widget.widget_type === 'schedule' && activeSeasonal.length > 0 && (
        <div className="pt-2 mt-2 border-t border-slate-100">
          <p className="text-xs font-semibold mb-1" style={{ color: accentColor }}>
            Kegiatan Musiman Aktif
          </p>
          <Link
            to="/jadwal-ibadah#kegiatan-musiman"
            className="text-sm font-semibold hover:underline block"
            style={{ color: primaryColor }}
          >
            {activeSeasonal[0].title} &rarr;
          </Link>
        </div>
      )}
    </div>
  );
}
