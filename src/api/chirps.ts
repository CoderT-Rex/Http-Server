import type { Request, Response } from "express";
import {
  createChirp,
  deleteChirp,
  getChirp,
  getChirps,
} from "../db/queries/chirps.js";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "./errors.js";
import { readJsonBody } from "./json.js";
import { getAuthenticatedUserId, uuidPattern } from "./validation.js";

const maxChirpLength = 140;
const profaneWords = new Set(["kerfuffle", "sharbert", "fornax"]);

export async function handlerGetChirps(
  req: Request,
  res: Response,
): Promise<void> {
  const { authorId, sort } = req.query;
  if (
    authorId !== undefined &&
    (typeof authorId !== "string" || !uuidPattern.test(authorId))
  ) {
    throw new BadRequestError("authorId must be a single UUID");
  }

  if (sort !== undefined && sort !== "asc" && sort !== "desc") {
    throw new BadRequestError("sort must be asc or desc");
  }

  const chirps = await getChirps(authorId, sort);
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

export async function handlerDeleteChirp(
  req: Request<{ chirpId: string }>,
  res: Response,
): Promise<void> {
  const userId = getAuthenticatedUserId(req);
  const { chirpId } = req.params;
  if (!uuidPattern.test(chirpId)) {
    throw new NotFoundError("Chirp not found");
  }

  if (await deleteChirp(chirpId, userId)) {
    res.status(204).end();
    return;
  }

  if (!(await getChirp(chirpId))) {
    throw new NotFoundError("Chirp not found");
  }
  throw new ForbiddenError("Only the author can delete this chirp");
}

export async function handlerCreateChirp(
  req: Request,
  res: Response,
): Promise<void> {
  const userId = getAuthenticatedUserId(req);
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
