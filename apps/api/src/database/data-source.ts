import "reflect-metadata";
import "dotenv/config";
import { join } from "node:path";
import { DataSource } from "typeorm";
import { ENTITIES } from "./entities";

/** Standalone DataSource used by the migrate and seed scripts (run from dist/). */
export const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,
  entities: ENTITIES,
  migrations: [join(__dirname, "migrations", "*.js")],
  synchronize: false,
  logging: ["error", "warn"],
});
