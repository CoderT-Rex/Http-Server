import express from "express";
import { middlewareLogResponse } from "./api/middleware.js";
import { handlerReadiness } from "./api/readiness.js";

const app = express();
const port = 8080;
const appDir = "./src/app";

app.use(middlewareLogResponse);

app.get("/healthz", handlerReadiness);

// Serve /app directly before express.static can redirect it to /app/.
app.get("/app", (_req, res) => {
  res.sendFile("index.html", { root: appDir });
});
app.use("/app", express.static(appDir));

app.listen(port, "127.0.0.1", () => {
  console.log(`Chirpy is listening on http://localhost:${port}`);
});
