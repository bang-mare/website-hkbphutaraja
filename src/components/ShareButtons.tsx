import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Link2, Share2, X } from 'lucide-react';

interface ShareButtonsProps {
  title: string;
  path: string;
  excerpt?: string;
  primaryColor?: string;
  accentColor?: string;
  variant?: 'bar' | 'compact';
  className?: string;
}

function buildAbsoluteShareUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  if (typeof window !== 'undefined' && window.location?.origin) {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${window.location.origin}${cleanPath}`;
  }
  return path;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function WhatsAppIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12.03 2a9.94 9.94 0 0 0-8.49 15.12L2 22l5.02-1.48A9.95 9.95 0 1 0 12.03 2Zm0 18.14a8.18 8.18 0 0 1-4.17-1.14l-.3-.18-2.98.88.89-2.9-.2-.31a8.18 8.18 0 1 1 6.76 3.65Zm4.49-6.12c-.25-.12-1.46-.72-1.68-.8-.23-.09-.39-.13-.56.12-.16.25-.64.8-.79.96-.14.17-.29.19-.54.06a6.68 6.68 0 0 1-1.97-1.22 7.36 7.36 0 0 1-1.36-1.7c-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.16.04-.31-.02-.43-.06-.13-.56-1.34-.76-1.83-.2-.48-.41-.41-.56-.42h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.57.13.16 1.75 2.67 4.24 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.46-.6 1.66-1.18.21-.58.21-1.08.15-1.18-.06-.11-.23-.17-.48-.29Z" />
    </svg>
  );
}

function FacebookIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M13.5 22v-8.2h2.75l.41-3.2H13.5V8.56c0-.93.26-1.56 1.59-1.56h1.7V4.14c-.3-.04-1.31-.13-2.49-.13-2.46 0-4.15 1.5-4.15 4.26v2.33H7.4v3.2h2.75V22h3.35Z" />
    </svg>
  );
}

function XSocialIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
    </svg>
  );
}

export function ShareButtons({
  title,
  path,
  excerpt,
  primaryColor = '#0f294a',
  variant = 'bar',
  className = '',
}: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const shareUrl = buildAbsoluteShareUrl(path);
  const supportsNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${title}\n${shareUrl}`)}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    shareUrl
  )}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    title
  )}&url=${encodeURIComponent(shareUrl)}`;

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2200);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    if (!menuOpen) return;

    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        menuRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      setMenuOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };

    const handleScrollOrResize = () => setMenuOpen(false);

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [menuOpen]);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setCopied(true);
    }
  };

  const handleNativeShare = async () => {
    if (!supportsNativeShare) return;
    try {
      await navigator.share({
        title,
        text: excerpt || title,
        url: shareUrl,
      });
      setMenuOpen(false);
    } catch {
      // User dismissed share sheet
    }
  };

  const openMenu = () => {
    if (menuOpen) {
      setMenuOpen(false);
      return;
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const menuWidth = 228;
      const estimatedHeight = supportsNativeShare ? 240 : 200;
      const left = Math.min(
        Math.max(12, rect.right - menuWidth),
        window.innerWidth - menuWidth - 12
      );
      const showAbove = rect.bottom + estimatedHeight + 12 > window.innerHeight;
      const top = showAbove
        ? Math.max(12, rect.top - estimatedHeight - 6)
        : rect.bottom + 6;
      setMenuPos({ top, left });
    }
    setMenuOpen(true);
  };

  if (variant === 'compact') {
    return (
      <>
        <button
          ref={triggerRef}
          type="button"
          onClick={openMenu}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          aria-label={`Bagikan ${title}`}
          className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors shrink-0 whitespace-nowrap cursor-pointer ${className}`}
        >
          <Share2
            className="w-3.5 h-3.5 shrink-0"
            style={{ color: primaryColor }}
            aria-hidden="true"
          />
          <span>Bagikan</span>
        </button>

        {menuOpen &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              ref={menuRef}
              role="menu"
              aria-label={`Bagikan ${title}`}
              style={{ top: menuPos.top, left: menuPos.left, width: 228 }}
              className="fixed z-50 rounded-xl border border-slate-200 bg-white shadow-xl py-1.5 text-sm"
            >
              <div className="px-3 py-1.5 border-b border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-[0.08em] font-semibold text-slate-500">
                  Bagikan Tautan
                </span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Tutup menu bagikan"
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <a
                role="menuitem"
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors"
              >
                <WhatsAppIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>WhatsApp</span>
              </a>

              <a
                role="menuitem"
                href={facebookHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-800 transition-colors"
              >
                <FacebookIcon className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Facebook</span>
              </a>

              <a
                role="menuitem"
                href={xHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <XSocialIcon className="w-3.5 h-3.5 text-slate-800 shrink-0" />
                <span>X (Twitter)</span>
              </a>

              <button
                role="menuitem"
                type="button"
                onClick={() => void handleCopy()}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-left text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer border-t border-slate-100 mt-0.5 pt-2"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                    <span className="text-emerald-700">Tautan tersalin!</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                    <span>Salin Tautan</span>
                  </>
                )}
              </button>

              {supportsNativeShare && (
                <button
                  role="menuitem"
                  type="button"
                  onClick={() => void handleNativeShare()}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-left text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <Share2
                    className="w-4 h-4 shrink-0"
                    style={{ color: primaryColor }}
                    aria-hidden="true"
                  />
                  <span>Bagikan lewat Perangkat</span>
                </button>
              )}
            </div>,
            document.body
          )}
      </>
    );
  }

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 border-y border-slate-200 ${className}`}
    >
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-slate-600 shrink-0">
        <Share2 className="w-4 h-4 shrink-0" style={{ color: primaryColor }} aria-hidden="true" />
        <span>Bagikan</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/75 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <WhatsAppIcon className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>WhatsApp</span>
        </a>

        <a
          href={facebookHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50/75 text-blue-800 hover:bg-blue-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <FacebookIcon className="w-4 h-4 text-blue-600 shrink-0" />
          <span>Facebook</span>
        </a>

        <a
          href={xHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <XSocialIcon className="w-3.5 h-3.5 shrink-0" />
          <span>X</span>
        </a>

        <button
          type="button"
          onClick={() => void handleCopy()}
          className={`inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            copied
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>Tersalin!</span>
            </>
          ) : (
            <>
              <Link2 className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
              <span>Salin Tautan</span>
            </>
          )}
        </button>

        {supportsNativeShare && (
          <button
            type="button"
            onClick={() => void handleNativeShare()}
            style={{ borderColor: primaryColor, color: primaryColor }}
            className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-lg border bg-white hover:bg-slate-50 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Lainnya</span>
          </button>
        )}
      </div>
    </div>
  );
}
