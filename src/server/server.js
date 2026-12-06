import { serve } from "@hono/node-server";
import app from "./index.js";
import { closeAllPools } from "./lib/db-client.js";

const port = Number(process.env.PORT) || 3000;

if (!process.env.DATABASE_URL) {
  console.warn(
    "⚠️  DATABASE_URL is not set. Add it to .env.local (e.g., via `vercel env pull .env.local`) for local API requests to connect to Neon PostgreSQL.",
  );
}

console.log(`🚀 Server is running on http://localhost:${port}`);

const server = serve({
  fetch: app.fetch,
  port,
});

const shutdown = async () => {
  await closeAllPools();
  server?.close?.();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
