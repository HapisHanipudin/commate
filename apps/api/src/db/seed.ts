import { DEMO_DEVELOPERS, buildProfile } from "@commate/shared";
import { config } from "dotenv";
import { createDb, createPool, saveProfile, schema, type Db } from ".";
import embeddings from "./demo-embeddings.json";

/** Adds the demo developers, or updates them when they exist. Real users are untouched. */
export const seedDemo = async (db: Db) => {
  for (const { username, name, bio, evidence } of DEMO_DEVELOPERS) {
    const id = `demo:${username}`;
    const values = {
      username,
      name,
      bio,
      isDemo: true,
      wakatimeConnected: evidence.hours !== null,
      updatedAt: new Date(),
    };
    await db
      .insert(schema.users)
      .values({ id, githubId: id, ...values })
      .onConflictDoUpdate({ target: schema.users.id, set: values });
    await saveProfile(
      db,
      id,
      buildProfile(evidence),
      embeddings[username as keyof typeof embeddings] ?? null,
    );
  }
};

if (import.meta.main) {
  config({ path: ".dev.vars", quiet: true });
  if (!process.env.NEON_DATABASE_URL) throw new Error("NEON_DATABASE_URL belum diisi.");
  const pool = createPool(process.env.NEON_DATABASE_URL);
  await seedDemo(createDb(pool));
  await pool.end();
  console.log(`${DEMO_DEVELOPERS.length} profil demo tersimpan.`);
}
