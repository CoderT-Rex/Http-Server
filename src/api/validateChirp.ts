import type { Request, Response } from "express";

const maxChirpLength = 140;
const profaneWords = new Set(["kerfuffle", "sharbert", "fornax"]);

export async function handlerValidateChirp(
  req: Request,
  res: Response,
): Promise<void> {
  let chirp: unknown;
  try {
    let data = "";
    req.setEncoding("utf8");
    for await (const chunk of req) {
      data += chunk;
    }
    chirp = JSON.parse(data);
  } catch {
    res.status(400).json({ error: "Invalid JSON" });
    return;
  }

  if (
    typeof chirp !== "object" ||
    chirp === null ||
    !("body" in chirp) ||
    typeof chirp.body !== "string"
  ) {
    res.status(400).json({ error: "Chirp body must be a string" });
    return;
  }

  if ([...chirp.body].length > maxChirpLength) {
    res.status(400).json({ error: "Chirp is too long" });
    return;
  }

  const cleanedBody = chirp.body.replace(/\S+/g, (word) =>
    profaneWords.has(word.toLowerCase()) ? "****" : word,
  );
  res.json({ cleanedBody });
}
