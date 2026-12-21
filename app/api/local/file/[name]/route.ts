import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import { filesDir, mimeOf, parseRange } from '@/lib/localFiles';

export const dynamic = 'force-dynamic';

// Offline PC version: serves an uploaded file. Supports Range requests so audio/video can be seeked.
export async function GET(req: Request, { params }: { params: { name: string } }) {
  if (process.env.LOCAL_MODE !== '1') return new Response('Not found', { status: 404 });
  const name = params.name;
  if (!/^[A-Za-z0-9._-]+$/.test(name) || name.includes('..')) return new Response('Bad name', { status: 400 });

  const file = path.join(filesDir(), name);
  let size = 0;
  try {
    size = (await fs.promises.stat(file)).size;
  } catch {
    return new Response('Not found', { status: 404 });
  }

  const headers: Record<string, string> = {
    'Content-Type': mimeOf(name),
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=31536000, immutable',
  };
  const range = parseRange(req.headers.get('range'), size);
  if (range === 'bad') return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  if (range) {
    const stream = fs.createReadStream(file, { start: range.start, end: range.end });
    return new Response(Readable.toWeb(stream) as any, {
      status: 206,
      headers: { ...headers, 'Content-Range': `bytes ${range.start}-${range.end}/${size}`, 'Content-Length': String(range.end - range.start + 1) },
    });
  }
  return new Response(Readable.toWeb(fs.createReadStream(file)) as any, { status: 200, headers: { ...headers, 'Content-Length': String(size) } });
}
