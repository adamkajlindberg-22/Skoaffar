import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const rot = join(__dirname, "../../../supabase");

/** Samma databas som Supabase kör, men i minnet. Kontrollerna står i supabase/test/grund.sql. */
it("databasen går att bygga från början, och skyddar kundens uppgifter", async () => {
  const db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role bypassrls;");
  for (const f of readdirSync(`${rot}/migrations`).sort()) await db.exec(readFileSync(`${rot}/migrations/${f}`, "utf8"));
  const svar = await db.exec(readFileSync(`${rot}/test/grund.sql`, "utf8"));
  expect(svar.at(-1)?.rows).toEqual([{ resultat: "databasen stämmer" }]);
  await db.close();
}, 40_000);
