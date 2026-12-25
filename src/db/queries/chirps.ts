import { asc, DrizzleQueryError, eq } from "drizzle-orm";
import postgres from "postgres";
import { db } from "../index.js";
import { chirps, type NewChirp } from "../schema.js";

const foreignKeyViolation = "23503";

export async function getChirps() {
  return db.select().from(chirps).orderBy(asc(chirps.createdAt));
}

export async function getChirp(chirpId: string) {
  return db.query.chirps.findFirst({ where: eq(chirps.id, chirpId) });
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
