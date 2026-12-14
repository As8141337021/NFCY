import { db } from '@/lib/db';
import { handler, ok, rateLimit } from '@/lib/api';
import { currentUser, HttpError, isStaff, requireProfileAccess, requireUser } from '@/lib/auth';
import { INTRO_CHUNK_BYTES, INTRO_FORMAT_HINT, MAX_INTRO_BYTES, MAX_INTRO_CHUNKS, MAX_INTRO_MB, MAX_INTRO_SECONDS } from '@/lib/intro-video';
import { inspectMp4 } from '@/lib/mp4-duration';
import { webmDuration } from '@/lib/webm-duration';
import type { Prisma } from '@prisma/client';

export const runtime = 'nodejs';
export const maxDuration = 60;

const videoDriver = 'intro-video';
const chunkDriver = 'intro-video-chunk';
type Context = { params: Promise<{ id: string }> };

async function currentVideo(tx: Prisma.TransactionClient, id: string) {
  const [profile] = await tx.$queryRaw<Array<{ introVideoId: string | null }>>`
    SELECT "introVideoId" FROM "Profile" WHERE id = ${id} FOR UPDATE
  `;
  if (!profile) throw new HttpError(404, 'Profile not found.');
  return profile.introVideoId;
}

export const POST = handler(async (request, context: Context) => {
  const user = await requireUser();
  const { id } = await context.params;
  await requireProfileAccess(id, user);
  await rateLimit(`intro-video:${user.id}`, 80, 3600);
  const scope = { ownerId: user.id, driver: chunkDriver, checksum: id };

  if (request.headers.get('content-type')?.startsWith('application/json')) {
    const body = await request.json().catch(() => null);
    const ids: unknown = body?.ids;
    if (!Array.isArray(ids) || !ids.length || ids.length > MAX_INTRO_CHUNKS ||
        new Set(ids).size !== ids.length || ids.some((part) => typeof part !== 'string' || !/^[a-f0-9-]{36}$/i.test(part))) {
      throw new HttpError(400, 'The upload is incomplete. Please upload the video again.');
    }
    const where = { ...scope, id: { in: ids } };
    const chunks = await db.mediaAsset.findMany({ where, select: { id: true, bytes: true, data: true } });
    if (chunks.length !== ids.length || chunks.some((chunk) => !chunk.data) ||
        chunks.reduce((total, chunk) => total + chunk.bytes, 0) > MAX_INTRO_BYTES) {
      throw new HttpError(400, `The upload is incomplete or exceeds ${MAX_INTRO_MB} MB.`);
    }
    const byId = new Map(chunks.map((chunk) => [chunk.id, chunk.data!]));
    const video = Buffer.concat(ids.map((part) => byId.get(part)!));
    const webm = video.length >= 4 && video.readUInt32BE(0) === 0x1a45dfa3;
    const mimeType = webm ? 'video/webm' : 'video/mp4';
    const mp4 = webm ? null : inspectMp4(video);
    const issue = mp4 && 'issue' in mp4 ? mp4.issue : null;
    const mp4Info = mp4 && 'seconds' in mp4 ? mp4 : null;
    const duration = webm ? webmDuration(video) : mp4Info?.seconds ?? null;
    if (duration === null || duration > MAX_INTRO_SECONDS) {
      await db.mediaAsset.deleteMany({ where });
      if (issue === 'fragmented') {
        throw new HttpError(422, 'This is a fragmented MP4. Export it as a standard MP4, then upload again.', 'fragmented_mp4');
      }
      if (issue === 'codec') {
        throw new HttpError(422, 'This video uses an unsupported encoding. Export as H.264 MP4 for the widest playback support.', 'unsupported_codec');
      }
      if (duration === null) {
        throw new HttpError(422, `The server could not read this video. Try ${INTRO_FORMAT_HINT}.`, 'invalid_video');
      }
      throw new HttpError(422, `This video is ${duration.toFixed(3)} seconds. Trim it to ${MAX_INTRO_SECONDS} seconds or less.`, 'video_too_long');
    }

    const assetId = await db.$transaction(async (tx) => {
      const oldId = await currentVideo(tx, id);
      const consumed = await tx.mediaAsset.deleteMany({ where });
      if (consumed.count !== ids.length) throw new HttpError(409, 'The upload was already used. Refresh to see your saved video.');
      const asset = await tx.mediaAsset.create({
        data: { ownerId: user.id, driver: videoDriver, mimeType, bytes: video.length, data: video },
        select: { id: true },
      });
      await tx.profile.update({ where: { id }, data: { introVideoId: asset.id } });
      if (oldId) await tx.mediaAsset.deleteMany({ where: { id: oldId, driver: videoDriver } });
      return asset.id;
    }, { timeout: 25000 });
    return ok({ introVideoUrl: `/api/profile/${id}/intro-video?v=${assetId}`, hevc: mp4Info?.hevc ?? false });
  }

  const form = await request.formData().catch(() => null);
  const part = form?.get('file');
  if (!(part instanceof File) || !part.size || part.size > INTRO_CHUNK_BYTES) {
    throw new HttpError(413, 'That part of the video could not be uploaded. Try again.');
  }
  await db.mediaAsset.deleteMany({
    where: { ownerId: user.id, driver: chunkDriver, createdAt: { lt: new Date(Date.now() - 86400000) } },
  });
  const staged = await db.mediaAsset.aggregate({
    where: { ownerId: user.id, driver: chunkDriver },
    _sum: { bytes: true },
  });
  if ((staged._sum.bytes ?? 0) + part.size > MAX_INTRO_BYTES * 3) {
    throw new HttpError(429, 'Too many unfinished video uploads. Try again later.');
  }
  const chunk = await db.mediaAsset.create({
    data: {
      ...scope, mimeType: 'application/octet-stream', bytes: part.size,
      data: Buffer.from(await part.arrayBuffer()),
    },
    select: { id: true },
  });
  return ok(chunk);
});

export const DELETE = handler(async (_request, context: Context) => {
  const user = await requireUser();
  const { id } = await context.params;
  await requireProfileAccess(id, user);
  await db.$transaction(async (tx) => {
    const oldId = await currentVideo(tx, id);
    if (!oldId) return;
    await tx.profile.update({ where: { id }, data: { introVideoId: null } });
    await tx.mediaAsset.deleteMany({ where: { id: oldId, driver: videoDriver } });
  });
  return ok({ introVideoUrl: null });
});

function byteRange(header: string | null, size: number) {
  if (!header) return { start: 0, end: size - 1 };
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  return Number.isSafeInteger(start) && Number.isSafeInteger(end) && start <= end ? { start, end } : null;
}

const serve = handler(async (request, context: Context) => {
  const { id } = await context.params;
  const profile = await db.profile.findUnique({
    where: { id },
    select: { status: true, userId: true, introVideo: { select: { id: true, bytes: true, driver: true, mimeType: true } } },
  });
  const asset = profile?.introVideo;
  if (!profile || !asset || asset.driver !== videoDriver) return new Response(null, { status: 404 });
  if (profile.status !== 'PUBLISHED') {
    const user = await currentUser();
    if (!user || (user.id !== profile.userId && !isStaff(user.role))) return new Response(null, { status: 404 });
  }
  const version = new URL(request.url).searchParams.get('v');
  if (version && version !== asset.id) return new Response(null, { status: 404 });

  const rangeHeader = request.headers.get('range');
  const range = byteRange(rangeHeader, asset.bytes);
  if (!range) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${asset.bytes}` } });

  const length = range.end - range.start + 1;
  const headers = new Headers({
    'content-type': asset.mimeType === 'video/webm' ? 'video/webm' : 'video/mp4',
    'content-length': String(length),
    'accept-ranges': 'bytes',
    'cache-control': 'private, no-store',
    'x-content-type-options': 'nosniff',
  });
  if (rangeHeader) headers.set('content-range', `bytes ${range.start}-${range.end}/${asset.bytes}`);
  const status = rangeHeader ? 206 : 200;
  if (request.method === 'HEAD') return new Response(null, { status, headers });

  let offset = range.start;
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const count = Math.min(1024 * 1024, range.end - offset + 1);
      const [part] = await db.$queryRaw<Array<{ data: Uint8Array }>>`
        SELECT substring("data" FROM ${offset + 1}::int FOR ${count}::int) AS data
        FROM "MediaAsset" WHERE id = ${asset.id}
      `;
      if (!part?.data?.length) {
        controller.error(new Error('Video is unavailable'));
        return;
      }
      controller.enqueue(part.data);
      offset += part.data.length;
      if (offset > range.end) controller.close();
    },
  });
  return new Response(stream, { status, headers });
});

export const GET = serve;
export const HEAD = serve;
