import express from "express";
import { handlerMetrics } from "./api/metrics.js";
import { middlewareLogResponse, middlewareMetricsInc } from "./api/middleware.js";
import { handlerReadiness } from "./api/readiness.js";
import { handlerReset } from "./api/reset.js";

const app = express();
const port = 8080;
const appDir = "./src/app";

app.use(middlewareLogResponse);

app.get("/healthz", handlerReadiness);
app.get("/metrics", handlerMetrics);
app.get("/reset", handlerReset);

app.use("/app", middlewareMetricsInc);

// Serve /app directly before express.static can redirect it to /app/.
app.get("/app", (_req, res) => {
  res.sendFile("index.html", { root: appDir });
});
app.use("/app", express.static(appDir));

app.listen(port, "127.0.0.1", () => {
  console.log(`Chirpy is listening on http://localhost:${port}`);
});
