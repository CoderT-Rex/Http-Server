import { and, DrizzleQueryError, eq } from "drizzle-orm";
import postgres from "postgres";
import { ConflictError } from "../../api/errors.js";
import { db } from "../index.js";
import { type NewUser, type User, users } from "../schema.js";

export async function createUser(user: NewUser): Promise<User | undefined> {
  const [result] = await db
    .insert(users)
    .values(user)
    .onConflictDoNothing()
    .returning();
  return result;
}

export async function getUserByEmail(email: string) {
  return db.query.users.findFirst({ where: eq(users.email, email) });
}

export async function updateUser(
  userId: string,
  { email, hashedPassword }: Pick<User, "email" | "hashedPassword">,
): Promise<User | undefined> {
  try {
    const [user] = await db
      .update(users)
      .set({ email, hashedPassword })
      .where(eq(users.id, userId))
      .returning();
    return user;
  } catch (error) {
    if (
      error instanceof DrizzleQueryError &&
      error.cause instanceof postgres.PostgresError &&
      error.cause.constraint_name === "users_email_unique"
    ) {
      throw new ConflictError("Email is already in use");
    }
    throw error;
  }
}

export async function upgradeUserToChirpyRed(userId: string): Promise<boolean> {
  const [upgraded] = await db
    .update(users)
    .set({ isChirpyRed: true })
    .where(and(eq(users.id, userId), eq(users.isChirpyRed, false)))
    .returning({ id: users.id });

  if (upgraded) {
    return true;
  }

  // A retry for an existing member succeeds without changing updatedAt.
  const user = await db.query.users.findFirst({
    columns: { isChirpyRed: true },
    where: eq(users.id, userId),
  });
  return user?.isChirpyRed ?? false;
}

export async function deleteAllUsers(): Promise<void> {
  await db.delete(users);
}
