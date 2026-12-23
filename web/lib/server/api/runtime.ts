import { configureModels, initializeDatabase, syncPrimaryAdminFromEnv } from "./store";

let initialization: Promise<void> | undefined;

export function ensureApiInitialized() {
  if (!initialization) {
    const attempt = (async () => {
      if (process.env.NODE_ENV === "production" && !process.env.DATABASE_URL) {
        throw new Error("DATABASE_URL must be configured for the production deployment.");
      }
      configureModels();
      await initializeDatabase();
      await syncPrimaryAdminFromEnv();
    })();
    initialization = attempt.catch((error: unknown) => {
      initialization = undefined;
      throw error;
    });
  }
  return initialization;
}
