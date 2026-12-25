import type { Request, Response } from "express";
import { getBearerToken, validateJWT } from "../auth.js";
import { config } from "../config.js";
import { createChirp, getChirp, getChirps } from "../db/queries/chirps.js";
import { BadRequestError, NotFoundError, UnauthorizedError } from "./errors.js";
import { readJsonBody } from "./json.js";

const maxChirpLength = 140;
const profaneWords = new Set(["kerfuffle", "sharbert", "fornax"]);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function handlerGetChirps(
  _req: Request,
  res: Response,
): Promise<void> {
  const chirps = await getChirps();
  res.status(200).json(chirps);
}

export async function handlerGetChirp(
  req: Request<{ chirpId: string }>,
  res: Response,
): Promise<void> {
  const { chirpId } = req.params;
  const chirp = uuidPattern.test(chirpId) ? await getChirp(chirpId) : undefined;
  if (!chirp) {
    throw new NotFoundError("Chirp not found");
  }

  res.status(200).json(chirp);
}

export async function handlerCreateChirp(
  req: Request,
  res: Response,
): Promise<void> {
  const userId = validateJWT(getBearerToken(req), config.api.jwtSecret);
  if (!uuidPattern.test(userId)) {
    throw new UnauthorizedError("Invalid token subject");
  }

  const chirp = await readJsonBody(req);

  if (
    typeof chirp !== "object" ||
    chirp === null ||
    !("body" in chirp) ||
    typeof chirp.body !== "string"
  ) {
    throw new BadRequestError("Chirp body must be a string");
  }

  if ([...chirp.body].length > maxChirpLength) {
    throw new BadRequestError(`Chirp is too long. Max length is ${maxChirpLength}`);
  }

  const cleanedBody = chirp.body.replace(/\S+/g, (word) =>
    profaneWords.has(word.toLowerCase()) ? "****" : word,
  );
  const created = await createChirp({ body: cleanedBody, userId });
  if (!created) {
    throw new UnauthorizedError("Invalid token subject");
  }

  res.status(201).json(created);
}
