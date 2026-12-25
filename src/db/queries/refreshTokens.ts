import { db } from "../index.js";
import { type NewRefreshToken, refreshTokens } from "../schema.js";

export async function createRefreshToken(token: NewRefreshToken): Promise<void> {
  await db.insert(refreshTokens).values(token);
}
