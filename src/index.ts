import express from "express";
import { handlerMetrics } from "./api/metrics.js";
import { middlewareLogResponse, middlewareMetricsInc } from "./api/middleware.js";
import { handlerReadiness } from "./api/readiness.js";
import { handlerReset } from "./api/reset.js";

const app = express();
const port = 8080;

app.use(middlewareLogResponse);

app.get("/api/healthz", handlerReadiness);

app.get("/admin/metrics", handlerMetrics);
app.post("/admin/reset", handlerReset);

app.use("/app", middlewareMetricsInc, express.static("./src/app"));

app.listen(port, "127.0.0.1", () => {
  console.log(`Chirpy is listening on http://localhost:${port}`);
});
