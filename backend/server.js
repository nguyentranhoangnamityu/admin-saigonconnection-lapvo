import "dotenv/config";
import { app } from "./app.js";
import { ensureSchema } from "./db.js";

const port = Number(process.env.PORT || 4000);

await ensureSchema();

const server = app.listen(port, () => {
  console.log(`ECMS API listening on http://localhost:${port}`);
});

process.on("SIGTERM", () => server.close(() => process.exit(0)));
process.on("SIGINT", () => server.close(() => process.exit(0)));

setInterval(() => {}, 60_000);
