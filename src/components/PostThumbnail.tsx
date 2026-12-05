import { useState } from 'react';
import { Newspaper } from 'lucide-react';

export function PostThumbnail({
  src,
  alt,
  categoryLabel,
  className = 'aspect-[16/10]',
}: {
  src?: string;
  alt: string;
  categoryLabel?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src && !failed);

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center ${
        showImage
          ? 'bg-slate-100'
          : 'bg-gradient-to-br from-[#0f294a] via-[#173b6c] to-[#1e3a8a]'
      } ${className}`}
    >
      {showImage ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="max-w-full max-h-full w-auto h-auto object-contain group-hover:scale-[1.02] transition-transform duration-300"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center text-white/90 select-none">
          <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center mb-1">
            <Newspaper className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#fbbf24]" />
          </div>
          <span className="text-[9.5px] sm:text-[11px] uppercase tracking-[0.08em] font-semibold text-[#fbbf24] leading-tight line-clamp-1">
            {categoryLabel || 'Publikasi'}
          </span>
        </div>
      )}
      {categoryLabel && showImage && (
        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#0f294a]/85 text-white text-[10px] font-semibold uppercase tracking-[0.06em]">
          {categoryLabel}
        </span>
      )}
    </div>
  );
}
