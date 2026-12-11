import { handler, ok, rateLimit, clientKey } from '@/lib/api';
import { requireUser, HttpError } from '@/lib/auth';
import { db } from '@/lib/db';
import { storeDocument, MAX_DOCUMENT_BYTES } from '@/lib/storage';

export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * A PDF a business hands out: a catalogue, a price list, a brochure.
 * Separate from the image upload so neither can be talked into accepting what
 * the other is for.
 */
export const POST = handler(async (req) => {
  const user = await requireUser();
  await rateLimit(clientKey(req, 'upload-doc'), 30, 600);
  await rateLimit(`upload-doc-user:${user.id}`, 60, 3600);

  if (req.headers.get('content-type')?.includes('application/json')) {
    const body = await req.json().catch(() => null);
    const ids: unknown = body?.ids;
    if (!Array.isArray(ids) || !ids.length || ids.length > 17 || new Set(ids).size !== ids.length || ids.some(id => typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id))) {
      throw new HttpError(400, 'Invalid upload parts.', 'bad_parts');
    }
    const chunks = await db.mediaAsset.findMany({ where: { id: { in: ids }, ownerId: user.id, driver: 'pdf-chunk' } });
    if (chunks.length !== ids.length || chunks.some(c=>!c.data) || chunks.reduce((n,c)=>n+c.bytes,0)>MAX_DOCUMENT_BYTES) {
      throw new HttpError(400, 'Missing parts or PDF exceeds 50MB.', 'bad_parts');
    }
    const bytes = Buffer.concat(ids.map(id => Buffer.from(chunks.find(c=>c.id===id)!.data!)));
    const asset = await storeDocument(new File([bytes], 'document.pdf', { type: 'application/pdf' }), user.id);
    await db.mediaAsset.deleteMany({ where: { id: { in: ids }, ownerId: user.id, driver: 'pdf-chunk' } });
    return ok(asset);
  }
  const form = await req.formData().catch(() => null);
  if (!form) throw new HttpError(400, 'That upload was not readable. Please try again.', 'bad_form');

  const file = form.get('file');
  if (!(file instanceof File)) throw new HttpError(400, 'No file was attached.', 'no_file');

  if (form.get('mode') === 'chunk') {
    if (!file.size || file.size > 3 * 1024 * 1024) throw new HttpError(413, 'Invalid part size.', 'bad_parts');
    await db.mediaAsset.deleteMany({ where: { ownerId: user.id, driver: 'pdf-chunk', createdAt: { lt: new Date(Date.now()-86400000) } } });
    const staged = await db.mediaAsset.aggregate({ where: { ownerId: user.id, driver: 'pdf-chunk' }, _sum: { bytes: true } });
    if ((staged._sum.bytes ?? 0) + file.size > 150 * 1024 * 1024) throw new HttpError(429, 'Too many unfinished uploads. Please try later.', 'limit');
    const chunk = await db.mediaAsset.create({ data: { ownerId: user.id, driver: 'pdf-chunk', mimeType: 'application/octet-stream', bytes: file.size, data: Buffer.from(await file.arrayBuffer()) }, select: { id: true } });
    return ok(chunk);
  }
  const asset = await storeDocument(file, user.id);
  return ok(asset);
});
