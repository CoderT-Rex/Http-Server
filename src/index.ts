import express from "express";
import { handlerMetrics } from "./api/metrics.js";
import {
  middlewareErrorHandler,
  middlewareLogResponse,
  middlewareMetricsInc,
} from "./api/middleware.js";
import { handlerReadiness } from "./api/readiness.js";
import { handlerReset } from "./api/reset.js";
import { handlerValidateChirp } from "./api/validateChirp.js";

const app = express();
const port = 8080;

app.use(middlewareLogResponse);

app.get("/api/healthz", handlerReadiness);
app.post("/api/validate_chirp", handlerValidateChirp);

app.get("/admin/metrics", handlerMetrics);
app.post("/admin/reset", handlerReset);

app.use("/app", middlewareMetricsInc, express.static("./src/app"));

app.use(middlewareErrorHandler);

app.listen(port, "127.0.0.1", () => {
  console.log(`Chirpy is listening on http://localhost:${port}`);
});
