import { db } from '@/lib/db';
import { handler, ok, readJson, rateLimit, clientKey } from '@/lib/api';
import { resetSchema } from '@/lib/validate';
import { hashPassword, createSession, setSessionCookie, HttpError } from '@/lib/auth';
import { sha256 } from '@/lib/ids';

export const runtime = 'nodejs';

export const POST = handler(async (req) => {
  await rateLimit(clientKey(req, 'reset'), 10, 900);
  const input = await readJson(req, resetSchema);

  const row = await db.verificationToken.findUnique({
    where: { tokenHash: sha256(input.token) },
    include: { user: true },
  });

  if (!row || row.user.status !== 'ACTIVE' || row.purpose !== 'PASSWORD_RESET' || row.usedAt || row.expiresAt < new Date()) {
    throw new HttpError(
      400,
      'That reset link has expired or has already been used. Ask for a new one.',
      'bad_token',
    );
  }

  const passwordHash = await hashPassword(input.password);
  await db.$transaction(async (tx) => {
    // Atomically claim the token: concurrent submissions cannot both reset it.
    const claimed = await tx.verificationToken.updateMany({
      where: { id: row.id, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    if (claimed.count !== 1) {
      throw new HttpError(400, 'That reset link has expired or has already been used.', 'bad_token');
    }
    const updated = await tx.user.updateMany({
      where: { id: row.userId, status: 'ACTIVE' },
      data: { passwordHash },
    });
    if (updated.count !== 1) {
      throw new HttpError(400, 'That reset link is no longer valid.', 'bad_token');
    }
    await tx.session.deleteMany({ where: { userId: row.userId } });
  });

  const token = await createSession(row.userId);
  await setSessionCookie(token);

  return ok({ reset: true, name: row.user.name });
});
