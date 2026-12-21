import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { randomBytes } from 'crypto';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { filesDir } from '@/lib/localFiles';

export const dynamic = 'force-dynamic';

// Offline PC version: the file is streamed straight to a folder on the PC (works for big videos too).
// The browser sends the raw file as the body, with its name in the X-File-Name header.
export async function POST(req: Request) {
  if (process.env.LOCAL_MODE !== '1') return NextResponse.json({ error: 'Not available' }, { status: 404 });
  if (!req.body) return NextResponse.json({ error: 'Empty upload' }, { status: 400 });

  let original = 'file';
  try {
    original = decodeURIComponent(req.headers.get('x-file-name') || 'file');
  } catch {}
  const ext = path.extname(original).toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 10);
  const disk = `${Date.now().toString(36)}-${randomBytes(4).toString('hex')}${ext}`;

  const dir = filesDir();
  await fs.promises.mkdir(dir, { recursive: true });
  const file = path.join(dir, disk);
  try {
    await pipeline(Readable.fromWeb(req.body as any), fs.createWriteStream(file));
  } catch {
    await fs.promises.unlink(file).catch(() => {});
    return NextResponse.json({ error: 'Saving the file failed' }, { status: 500 });
  }
  return NextResponse.json({ url: `/api/local/file/${disk}`, name: original });
}
