import type { VercelRequest, VercelResponse } from '@vercel/node';
import sharp from 'sharp';
import {
  getGoogleDriveClient,
  getGoogleDriveOAuthRefreshClient,
  getSupabaseAdmin,
} from '../_lib/serverClients.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({ error: 'Metode tidak diizinkan.' });
  }

  const rawId = Array.isArray(req.query.id) ? req.query.id[0] : req.query.id;
  if (!rawId || !UUID_REGEX.test(rawId)) {
    return res.status(400).json({ error: 'ID media tidak valid.' });
  }

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return res.status(500).json({ error: 'Layanan database belum dikonfigurasi.' });
  }

  const driveClient =
    getGoogleDriveOAuthRefreshClient() || getGoogleDriveClient();

  try {
    const { data: media, error } = await supabaseAdmin
      .from('media')
      .select('id, drive_file_id, nama, mime, thumbnails')
      .eq('id', rawId)
      .maybeSingle();

    if (error || !media) {
      return res.status(404).json({ error: 'Media tidak ditemukan.' });
    }

    const reqWidthParam = Array.isArray(req.query.w) ? req.query.w[0] : req.query.w;
    const reqWidth = reqWidthParam ? Number(reqWidthParam) : 0;
    const downloadFlag = req.query.download === '1';
    const ogFlag = req.query.og === '1' || req.query['amp;og'] === '1';

    let targetFileId = media.drive_file_id as string;
    let targetMime = media.mime as string;

    if (
      (reqWidth > 0 || ogFlag) &&
      media.thumbnails &&
      typeof media.thumbnails === 'object' &&
      !downloadFlag
    ) {
      const effectiveWidth = reqWidth > 0 ? reqWidth : 768;
      const thumbs = media.thumbnails as Record<string, string>;
      const sizes = Object.keys(thumbs)
        .map(Number)
        .filter((n) => !Number.isNaN(n))
        .sort((a, b) => a - b);

      const bestSize = sizes.find((s) => s >= effectiveWidth) ?? sizes[sizes.length - 1];
      if (bestSize && thumbs[String(bestSize)]) {
        targetFileId = thumbs[String(bestSize)];
        targetMime = 'image/webp';
      }
    }

    const safeFilename = encodeURIComponent(String(media.nama || 'berkas'));

    if (req.method === 'HEAD') {
      res.setHeader('Content-Type', ogFlag ? 'image/jpeg' : targetMime);
      res.setHeader(
        'Content-Disposition',
        `${downloadFlag ? 'attachment' : 'inline'}; filename*=UTF-8''${safeFilename}`
      );
      res.setHeader(
        'Cache-Control',
        'public, max-age=31536000, s-maxage=31536000, immutable'
      );
      return res.status(200).end();
    }

    let buffer: Buffer;
    if (driveClient) {
      const driveRes = await driveClient.drive.files.get(
        { fileId: targetFileId, alt: 'media', supportsAllDrives: true },
        { responseType: 'arraybuffer' }
      );
      buffer = Buffer.from(driveRes.data as ArrayBuffer);
    } else {
      const publicRes = await fetch(
        `https://drive.google.com/uc?export=download&id=${encodeURIComponent(targetFileId)}`
      );
      if (!publicRes.ok) {
        return res.status(502).json({ error: 'Layanan pembaca Google Drive belum dikonfigurasi.' });
      }
      buffer = Buffer.from(await publicRes.arrayBuffer());
    }

    // WhatsApp dan crawler medsos membutuhkan baseline JPEG/PNG ringkas (< 300 KB)
    if (ogFlag && !downloadFlag && targetMime.startsWith('image/')) {
      try {
        const shouldConvert =
          (targetMime !== 'image/jpeg' && targetMime !== 'image/png') ||
          buffer.length > 250 * 1024;
        if (shouldConvert) {
          let jpegBuf = await sharp(buffer)
            .rotate()
            .resize({ width: 768, withoutEnlargement: true })
            .flatten({ background: '#ffffff' })
            .jpeg({ quality: 82, progressive: false })
            .toBuffer();
          if (jpegBuf.length > 250 * 1024) {
            jpegBuf = await sharp(buffer)
              .rotate()
              .resize({ width: 768, withoutEnlargement: true })
              .flatten({ background: '#ffffff' })
              .jpeg({ quality: 70, progressive: false })
              .toBuffer();
          }
          buffer = jpegBuf;
          targetMime = 'image/jpeg';
        }
      } catch (convErr) {
        console.warn('OG JPEG conversion fallback:', convErr);
      }
    }

    res.setHeader('Content-Type', targetMime);
    res.setHeader('Content-Length', String(buffer.length));
    res.setHeader(
      'Content-Disposition',
      `${downloadFlag ? 'attachment' : 'inline'}; filename*=UTF-8''${safeFilename}`
    );
    res.setHeader(
      'Cache-Control',
      'public, max-age=31536000, s-maxage=31536000, immutable'
    );

    return res.status(200).send(buffer);
  } catch (err) {
    console.error('Proxy media error:', err);
    return res.status(502).json({ error: 'Gagal mengambil berkas dari Google Drive.' });
  }
}
