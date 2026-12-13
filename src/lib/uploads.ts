import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

const ALLOWED: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const MAX_BYTES = 5 * 1024 * 1024;

export const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');

/** Saves an uploaded image to public/uploads and returns its public URL path. */
export async function saveUploadedImage(file: File): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (!file || typeof file === 'string') return { ok: false, error: 'missing' };
  const ext = ALLOWED[file.type];
  if (!ext) return { ok: false, error: 'type' };
  if (file.size > MAX_BYTES) return { ok: false, error: 'size' };
  await mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${Date.now()}-${randomBytes(4).toString('hex')}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(UPLOAD_DIR, name), bytes);
  return { ok: true, url: `/uploads/${name}` };
}
