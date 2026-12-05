import { isSupabaseConfigured, supabase } from './supabase';
import {
  disconnectGoogleDrive,
  getGoogleDriveAccessToken,
} from './googleDriveAuth';
import type { MediaItem } from '../types/cms';

const SUPABASE_REQUIRED_ERROR =
  'Penyimpanan lokal dinonaktifkan. Hubungkan Supabase (VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY) untuk mengelola pustaka media.';

export function getMediaProxyUrl(
  mediaId: string,
  options?: { width?: 150 | 300 | 768 | 1024; download?: boolean }
): string {
  const params = new URLSearchParams();
  if (options?.width) params.set('w', String(options.width));
  if (options?.download) params.set('download', '1');
  const qs = params.toString();
  return qs ? `/api/media/${mediaId}?${qs}` : `/api/media/${mediaId}`;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function fetchMediaLibrary(): Promise<{
  items: MediaItem[];
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { items: [], error: SUPABASE_REQUIRED_ERROR };
  }

  const { data, error } = await supabase
    .from('media')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return { items: [], error: error.message };
  }

  return { items: (data as MediaItem[]) || [], error: null };
}

export async function uploadMediaFile(
  file: File,
  meta?: { alt?: string; caption?: string; deskripsi?: string; preserveAspect?: boolean }
): Promise<{ media: MediaItem | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { media: null, error: SUPABASE_REQUIRED_ERROR };
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) {
    return { media: null, error: 'Sesi login tidak ditemukan. Silakan masuk kembali.' };
  }

  const formData = new FormData();
  formData.append('file', file);
  if (meta?.alt) formData.append('alt', meta.alt);
  if (meta?.caption) formData.append('caption', meta.caption);
  if (meta?.deskripsi) formData.append('deskripsi', meta.deskripsi);

  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
  };
  const googleToken = getGoogleDriveAccessToken();
  if (googleToken) {
    headers['X-Google-Access-Token'] = googleToken;
  }

  const response = await fetch('/api/media/upload', {
    method: 'POST',
    headers,
    body: formData,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (payload.code === 'GOOGLE_REAUTH_REQUIRED') {
      await disconnectGoogleDrive().catch(() => undefined);
    }
    return {
      media: null,
      error: payload.error || `Gagal mengunggah berkas (HTTP ${response.status}).`,
    };
  }

  return { media: payload.media as MediaItem, error: null };
}

export async function updateMediaMeta(
  id: string,
  updates: { nama: string; alt: string; caption: string; deskripsi: string }
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: SUPABASE_REQUIRED_ERROR };
  }

  const { error } = await supabase.from('media').update(updates).eq('id', id);
  return { error: error ? error.message : null };
}

export async function deleteMediaItems(ids: string[]): Promise<{ error: string | null }> {
  if (ids.length === 0) return { error: null };

  if (!isSupabaseConfigured || !supabase) {
    return { error: SUPABASE_REQUIRED_ERROR };
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) {
    return { error: 'Sesi login tidak ditemukan.' };
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };
  const googleToken = getGoogleDriveAccessToken();
  if (googleToken) {
    headers['X-Google-Access-Token'] = googleToken;
  }

  const response = await fetch('/api/media/delete', {
    method: 'POST',
    headers,
    body: JSON.stringify({ ids }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (payload.code === 'GOOGLE_REAUTH_REQUIRED') {
      await disconnectGoogleDrive().catch(() => undefined);
    }
    return { error: payload.error || 'Gagal menghapus media.' };
  }

  return { error: null };
}
