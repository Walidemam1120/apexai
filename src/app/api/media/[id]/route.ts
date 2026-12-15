import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

/**
 * Serves a product photo stored in the database. Seeded images live in
 * public/uploads and keep their own URL, so this route only answers for rows
 * that carry bytes.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const image = await prisma.productImage.findUnique({
    where: { id },
    select: { data: true, mimeType: true },
  });
  if (!image?.data) return new Response('Not found', { status: 404 });

  return new Response(new Uint8Array(image.data), {
    headers: {
      'Content-Type': image.mimeType ?? 'image/jpeg',
      'Content-Length': String(image.data.byteLength),
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
