import type { Request, Response } from "express";
import { BadRequestError } from "./errors.js";

const maxChirpLength = 140;
const profaneWords = new Set(["kerfuffle", "sharbert", "fornax"]);

export async function handlerValidateChirp(
  req: Request,
  res: Response,
): Promise<void> {
  let data = "";
  req.setEncoding("utf8");
  for await (const chunk of req) {
    data += chunk;
  }

  let chirp: unknown;
  try {
    chirp = JSON.parse(data);
  } catch {
    throw new BadRequestError("Invalid JSON");
  }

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
  res.json({ cleanedBody });
}
