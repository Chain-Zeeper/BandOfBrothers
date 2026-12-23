import express from "express";
import cors from "cors";
import { readFile } from "node:fs/promises";
import apiRoutes from "./routes/api.js";
import { configureModels, initializeDatabase, syncPrimaryAdminFromEnv } from "./models/store.js";

async function loadEnvironment() {
  try {
    const envFile = await readFile(".env", "utf8");
    for (const line of envFile.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2].replace(/^(\")(.*)\1$|^(')(.*)\3$/, "$2$4");
    }
  } catch { /* Environment variables may be provided by the host instead. */ }
}

await loadEnvironment();
configureModels();
await initializeDatabase();
await syncPrimaryAdminFromEnv();

const app = express();
app.use(cors({ origin: process.env.WEB_ORIGIN ?? "http://localhost:3000", credentials: true }));
app.use(express.json({ limit: "9mb" }));
app.get("/health", (_req, res) => res.json({ ok: true }));
app.use(apiRoutes);
app.listen(Number(process.env.PORT ?? 4000), () => console.log("API running"));
