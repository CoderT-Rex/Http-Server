import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import express from "express";
import postgres from "postgres";
import {
  handlerCreateChirp,
  handlerDeleteChirp,
  handlerGetChirp,
  handlerGetChirps,
} from "./api/chirps.js";
import { handlerMetrics } from "./api/metrics.js";
import {
  middlewareErrorHandler,
  middlewareLogResponse,
  middlewareMetricsInc,
} from "./api/middleware.js";
import { handlerPolkaWebhook } from "./api/polka.js";
import { handlerReadiness } from "./api/readiness.js";
import { handlerRefresh, handlerRevoke } from "./api/refreshTokens.js";
import { handlerReset } from "./api/reset.js";
import { handlerCreateUser, handlerLogin, handlerUpdateUser } from "./api/users.js";
import { config } from "./config.js";

const migrationClient = postgres(config.db.url, { max: 1 });
try {
  await migrate(drizzle(migrationClient), config.db.migrationConfig);
} finally {
  await migrationClient.end();
}

const app = express();
const { port } = config.api;

app.use(middlewareLogResponse);

app.get("/api/healthz", handlerReadiness);
app.post("/api/users", handlerCreateUser);
app.put("/api/users", handlerUpdateUser);
app.post("/api/login", handlerLogin);
app.post("/api/refresh", handlerRefresh);
app.post("/api/revoke", handlerRevoke);
app.post("/api/polka/webhooks", handlerPolkaWebhook);
app.get("/api/chirps", handlerGetChirps);
app.get("/api/chirps/:chirpId", handlerGetChirp);
app.delete("/api/chirps/:chirpId", handlerDeleteChirp);
app.post("/api/chirps", handlerCreateChirp);

app.get("/admin/metrics", handlerMetrics);
app.post("/admin/reset", handlerReset);

app.use("/app", middlewareMetricsInc, express.static("./src/app"));

app.use(middlewareErrorHandler);

app.listen(port, "127.0.0.1", () => {
  console.log(`Chirpy is listening on http://localhost:${port}`);
});
