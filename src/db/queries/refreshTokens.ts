import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { db } from "../index.js";
import { type NewRefreshToken, refreshTokens } from "../schema.js";

export async function createRefreshToken(token: NewRefreshToken): Promise<void> {
  await db.insert(refreshTokens).values(token);
}

export async function getUserIdForRefreshToken(
  token: string,
): Promise<string | undefined> {
  const [session] = await db
    .select({ userId: refreshTokens.userId })
    .from(refreshTokens)
    .where(
      and(
        eq(refreshTokens.token, token),
        isNull(refreshTokens.revokedAt),
        gt(refreshTokens.expiresAt, sql`now()`),
      ),
    );
  return session?.userId;
}

export async function revokeRefreshToken(token: string): Promise<void> {
  await db
    .update(refreshTokens)
    .set({ revokedAt: sql`now()`, updatedAt: sql`now()` })
    .where(and(eq(refreshTokens.token, token), isNull(refreshTokens.revokedAt)));
}
