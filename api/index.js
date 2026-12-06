/**
 * Single Vercel Serverless Function entrypoint for the Hono API.
 * All server modules live in src/server/ so Vercel compiles only this file.
 */

import app from "../src/server/index.js";

export default app;
