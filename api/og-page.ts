import type { VercelRequest, VercelResponse } from '@vercel/node';
import fs from 'fs';
import path from 'path';
import {
  buildOgInjectedHtml,
  resolveRequestBaseUrl,
} from './_lib/ogHtml.js';

const FALLBACK_HTML = `<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>HKBP Ressort Hutaraja — Distrik VI Dairi</title>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>`;

async function loadBaseHtml(req: VercelRequest): Promise<string> {
  const candidates = [
    path.resolve(process.cwd(), 'dist', 'index.html'),
    path.resolve(process.cwd(), 'index.html'),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf-8');
        if (content.includes('id="root"')) {
          return content;
        }
      }
    } catch {
      // Lanjut ke fallback berikutnya
    }
  }

  try {
    const baseUrl = resolveRequestBaseUrl(req);
    const resp = await fetch(`${baseUrl}/index.html`);
    if (resp.ok) {
      return await resp.text();
    }
  } catch {
    // Abaikan jika gagal fetch index.html
  }

  return FALLBACK_HTML;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const rawPathParam = Array.isArray(req.query.path)
    ? req.query.path[0]
    : req.query.path;
  const targetPath = rawPathParam
    ? rawPathParam.startsWith('/')
      ? rawPathParam
      : `/${rawPathParam}`
    : req.url || '/';

  // Simpan targetPath ke req.url agar resolveOgMetadata membaca slug artikel yang benar
  (req as { url?: string }).url = targetPath;

  const baseHtml = await loadBaseHtml(req);
  const finalHtml = await buildOgInjectedHtml(req, baseHtml);

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
  if (req.method === 'HEAD') {
    return res.status(200).end();
  }
  return res.status(200).send(finalHtml);
}
