import sharp from 'sharp';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { buildVCard, vcardFilename } from '@/lib/vcard';
import { profileUrl } from '@/lib/qr';
import { track } from '@/lib/analytics';

export const runtime = 'nodejs';

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;

  const p = await db.profile.findUnique({
    where: { id },
    include: { businesses: { where: { active: true }, orderBy: { position: 'asc' } } },
  });

  if (!p || (p.status !== 'PUBLISHED' && p.status !== 'DRAFT')) {
    return new NextResponse('Not found', { status: 404 });
  }

  // the card carries the person's main business, not every venture they run
  const biz = p.businesses.find((b) => b.isPrimary) ?? p.businesses[0] ?? null;

  // Embed real JPEG bytes, not a remote photo URL, for native contact import.
  let photoJpeg: Uint8Array | null = null;
  if (p.status === 'PUBLISHED' && p.photoId) {
    try {
      const photo = await db.mediaAsset.findUnique({ where: { id: p.photoId }, select: { data: true, mimeType: true, driver: true, externalUrl: true } });
      if (photo?.mimeType.startsWith('image/')) {
        let bytes = photo.data;
        if (!bytes && photo.driver === 's3' && photo.externalUrl) {
          const response = await fetch(photo.externalUrl, { signal: AbortSignal.timeout(5000), redirect: 'error' });
          if (response.ok && Number(response.headers.get('content-length') || 0) <= 4*1024*1024) {
            const reader = response.body?.getReader();
            const parts: Uint8Array[] = []; let length = 0;
            if (reader) {
              while (true) {
                const {done, value} = await reader.read();
                if (done) break;
                length += value.length;
                if (length > 4*1024*1024) { await reader.cancel(); throw new Error('Photo too large'); }
                parts.push(value);
              }
              bytes = Buffer.concat(parts);
            }
          }
        }
        if (bytes?.length) photoJpeg = await sharp(Buffer.from(bytes), { limitInputPixels: 20_000_000 }).rotate().resize(512,512,{fit:'inside',withoutEnlargement:true}).flatten({background:'#ffffff'}).jpeg({quality:82}).toBuffer();
      }
    } catch (err) { console.warn('Contact photo unavailable', err instanceof Error ? err.message : 'image error'); }
  }

  const vcf = buildVCard({
    photoJpeg,
    fullName: p.fullName,
    designation: p.designation,
    company: p.company ?? biz?.name ?? null,
    phone: p.phone ?? biz?.phone ?? null,
    whatsapp: p.whatsapp ?? biz?.whatsapp ?? null,
    email: p.email ?? biz?.email ?? null,
    website: p.website ?? biz?.website ?? null,
    address: p.address ?? biz?.address ?? null,
    bio: p.bio,
    birthday: p.showBirthday && p.dateOfBirth ? p.dateOfBirth.toISOString().slice(0, 10) : null,
    profileUrl: profileUrl(p.username),
  });

  if (p.status === 'PUBLISHED') {
    await track(req, { profileId: p.id, type: 'SAVE_CONTACT' });
  }

  return new NextResponse(vcf, {
    headers: {
      'content-type': 'text/vcard; charset=utf-8',
      'content-disposition': `attachment; filename="${vcardFilename(p.fullName)}"`,
      'cache-control': 'no-store',
    },
  });
}
