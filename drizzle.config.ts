import "dotenv/config";
import { defineConfig } from "drizzle-kit";

// L'URL vient de DATABASE_URL (fichier .env en local, variables d'environnement en production).
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
});
