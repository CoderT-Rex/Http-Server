import { and, asc, desc, DrizzleQueryError, eq } from "drizzle-orm";
import postgres from "postgres";
import { db } from "../index.js";
import { chirps, type NewChirp } from "../schema.js";

const foreignKeyViolation = "23503";

export async function getChirps(authorId?: string, sort: "asc" | "desc" = "asc") {
  const order = sort === "desc" ? desc : asc;
  return db
    .select()
    .from(chirps)
    .where(authorId === undefined ? undefined : eq(chirps.userId, authorId))
    .orderBy(order(chirps.createdAt));
}

export async function getChirp(chirpId: string) {
  return db.query.chirps.findFirst({ where: eq(chirps.id, chirpId) });
}

export async function deleteChirp(
  chirpId: string,
  userId: string,
): Promise<boolean> {
  const deleted = await db
    .delete(chirps)
    .where(and(eq(chirps.id, chirpId), eq(chirps.userId, userId)))
    .returning({ id: chirps.id });
  return deleted.length > 0;
}

export async function createChirp(chirp: NewChirp) {
  try {
    const [created] = await db.insert(chirps).values(chirp).returning();
    return created;
  } catch (error) {
    if (
      error instanceof DrizzleQueryError &&
      error.cause instanceof postgres.PostgresError &&
      error.cause.code === foreignKeyViolation
    ) {
      return undefined;
    }
    throw error;
  }
}
