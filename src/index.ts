import express from "express";

const app = express();
const port = 8080;

app.use(express.static("."));

app.listen(port, "127.0.0.1", () => {
  console.log(`Chirpy is listening on http://localhost:${port}`);
});
