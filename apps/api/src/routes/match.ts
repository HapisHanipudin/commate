import {
  matchRequestSchema,
  matchResponseSchema,
  parseNeed,
  rankCandidates,
  rolesFor,
} from "@commate/shared";
import { createRoute } from "@hono/zod-openapi";
import { and, arrayContains, cosineDistance, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { schema } from "../db";
import { createRouter, errorSchema, json } from "../factory";
import { embed } from "../lib/embedding";
import { limitUser } from "../lib/rate-limit";
import { requireUser } from "../lib/session";

const { users, skillVectors } = schema;

/** Rows that get the full score. Postgres sorts by similarity first, so these are the best. */
const SHORTLIST = 200;

/** The most common skills win when there are more than this. */
const MAX_SKILL_OPTIONS = 100;

const router = createRouter();

router.openapi(
  createRoute({
    method: "post",
    path: "/match",
    tags: ["Match"],
    security: [{ session: [] }],
    summary: "Top 3 teammates for the signed-in user",
    middleware: [requireUser, limitUser] as const,
    request: { body: { content: { "application/json": { schema: matchRequestSchema } } } },
    responses: {
      200: json("Ranked candidates with a score breakdown and reasons", matchResponseSchema),
      400: json("Invalid filters", errorSchema),
      401: json("Not signed in", errorSchema),
      409: json("The user has no profile yet", errorSchema),
      429: json("Too many requests", errorSchema),
    },
  }),
  async (c) => {
    const { db, user } = c.var;
    const { prompt, role, skills = [] } = c.req.valid("json");

    const viewer = await db.query.skillVectors.findFirst({
      columns: { profile: true },
      where: eq(skillVectors.userId, user.id),
    });
    if (!viewer) {
      throw new HTTPException(409, { message: "Profilmu belum dianalisis. Perbarui profil dulu." });
    }

    const embedding = prompt ? await embed(c.env.AI, prompt) : null;
    const similarity = embedding
      ? sql<number | null>`1 - (${cosineDistance(skillVectors.embedding, embedding)})`
      : sql<null>`null`;

    // Demo visitors only see demo profiles, never the people who signed up.
    const visible = and(ne(users.id, user.id), user.isDemo ? eq(users.isDemo, true) : undefined);

    const candidates = await db
      .select({
        username: users.username,
        name: users.name,
        avatarUrl: users.avatarUrl,
        bio: users.bio,
        isDemo: users.isDemo,
        profile: skillVectors.profile,
        similarity: similarity.as("similarity"),
      })
      .from(skillVectors)
      .innerJoin(users, eq(users.id, skillVectors.userId))
      .where(
        and(
          visible,
          role && inArray(skillVectors.role, rolesFor(role)),
          skills.length ? arrayContains(skillVectors.topSkills, skills) : undefined,
        ),
      )
      .orderBy(sql`similarity desc nulls last`, desc(skillVectors.githubScore))
      .limit(SHORTLIST);

    const available = await db
      .select({ name: sql<string>`unnest(${skillVectors.topSkills})` })
      .from(skillVectors)
      .innerJoin(users, eq(users.id, skillVectors.userId))
      .where(visible)
      .groupBy(sql`1`)
      .orderBy(sql`count(*) desc, 1`)
      .limit(MAX_SKILL_OPTIONS);

    const asked = parseNeed(prompt ?? "");
    const need = { skills: [...new Set([...skills, ...asked.skills])], roles: asked.roles };

    return c.json(
      {
        results: rankCandidates(viewer.profile, candidates, need),
        availableSkills: available.map(({ name }) => name).sort((a, b) => a.localeCompare(b)),
        semantic: !prompt || embedding !== null,
      },
      200,
    );
  },
);

export { router as matchRoutes };
