// Switches the app between the local Docker Supabase and a remote one.
// Usage: node scripts/db-switch.mjs local|remote
import { existsSync, renameSync } from "node:fs";

const target = process.argv[2];
const active = ".env.local";
const parked = ".env.local.off";

if (target === "remote") {
  if (existsSync(active)) renameSync(active, parked);
  console.log("Using the remote database from .env. Restart `npm run dev`.");
} else if (target === "local") {
  if (!existsSync(active) && existsSync(parked)) renameSync(parked, active);
  if (!existsSync(active)) {
    console.error("No local config. Run `npx supabase start` and create .env.local (see README).");
    process.exit(1);
  }
  console.log("Using the local database from .env.local. Restart `npm run dev`.");
} else {
  console.error("Usage: node scripts/db-switch.mjs local|remote");
  process.exit(1);
}
