import { KNOWN_SCORE, type Profile } from "@commate/shared";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

/** One lazy connection. Workers cannot share sockets, so every request opens its own. */
export const createPool = (connectionString: string) => new Pool({ connectionString, max: 1 });

export const createDb = (pool: Pool) => drizzle(pool, { schema });

export type Db = ReturnType<typeof createDb>;

export const saveProfile = async (
  db: Db,
  userId: string,
  profile: Profile,
  embedding: number[] | null,
) => {
  const values = {
    embedding,
    profile,
    role: profile.role,
    topSkills: profile.skills
      .filter((skill) => skill.score >= KNOWN_SCORE)
      .map((skill) => skill.name),
    githubScore: profile.githubScore,
    wakatimeScore: profile.wakatimeScore,
    updatedAt: new Date(),
  };
  await db
    .insert(schema.skillVectors)
    .values({ id: `${userId}-vector`, userId, ...values })
    .onConflictDoUpdate({ target: schema.skillVectors.id, set: values });
  return values.updatedAt;
};

export { schema };
