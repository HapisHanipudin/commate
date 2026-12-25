import { buildProfile, describeProfile, meSchema, type Me, type Profile } from "@commate/shared";
import { createRoute } from "@hono/zod-openapi";
import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { saveProfile, schema } from "../db";
import type { UserRow } from "../db/schema";
import { createRouter, errorSchema, json, type AppContext } from "../factory";
import { decrypt } from "../lib/crypto";
import { embed } from "../lib/embedding";
import { fetchGithubEvidence } from "../lib/github";
import { rateLimit, requireUser } from "../lib/session";
import { UpstreamError } from "../lib/upstream";
import { fetchWakatimeHours } from "../lib/wakatime";

const { users, skillVectors } = schema;

const router = createRouter();

router.openapi(
  createRoute({
    method: "get",
    path: "/profile/me",
    tags: ["Profile"],
    security: [{ session: [] }],
    summary: "The signed-in user and their saved profile",
    middleware: requireUser,
    responses: {
      200: json("Profile, null before the first refresh", meSchema),
      401: json("Not signed in", errorSchema),
    },
  }),
  async (c) => {
    const { db, user } = c.var;
    const saved = await db.query.skillVectors.findFirst({
      columns: { profile: true, updatedAt: true },
      where: eq(skillVectors.userId, user.id),
    });
    return c.json(toMe(c, user, saved), 200);
  },
);

router.openapi(
  createRoute({
    method: "post",
    path: "/profile/refresh",
    tags: ["Profile"],
    security: [{ session: [] }],
    summary: "Rebuild the profile and embedding from GitHub and WakaTime",
    middleware: [requireUser, rateLimit] as const,
    responses: {
      200: json("The new profile", meSchema),
      401: json("Not signed in, or GitHub access was revoked", errorSchema),
      403: json("Demo profiles are read-only", errorSchema),
      429: json("Too many requests", errorSchema),
      502: json("GitHub is unavailable", errorSchema),
    },
  }),
  async (c) => {
    const { db, user } = c.var;
    if (user.isDemo) {
      throw new HTTPException(403, {
        message: "Profil demo tidak bisa diperbarui. Masuk dengan GitHub untuk memakai datamu sendiri.",
      });
    }

    const [github, wakatime] = await Promise.all([readGithub(c), readWakatime(c)]);
    const profile = buildProfile({ ...github.evidence, hours: wakatime.hours });
    const embedding = await embed(c.env.AI, describeProfile(profile, github.evidence.repos));

    const [updated] = await db
      .update(users)
      .set({
        ...github.user,
        wakatimeConnected: wakatime.connected,
        wakatimeToken: wakatime.connected ? user.wakatimeToken : null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning();
    const updatedAt = await saveProfile(db, user.id, profile, embedding);
    return c.json(toMe(c, updated!, { profile, updatedAt }), 200);
  },
);

const toMe = (
  c: AppContext,
  user: UserRow,
  saved: { profile: Profile; updatedAt: Date } | undefined,
): Me => ({
  user: {
    username: user.username,
    name: user.name,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    isDemo: user.isDemo,
  },
  wakatime: {
    available: Boolean(c.env.WAKATIME_CLIENT_ID && c.env.WAKATIME_CLIENT_SECRET),
    connected: user.wakatimeConnected,
  },
  profile: saved ? { ...saved.profile, updatedAt: saved.updatedAt.toISOString() } : null,
});

const readGithub = async (c: AppContext) => {
  const { githubToken } = c.var.user;
  const token = githubToken && (await decrypt(githubToken, c.env.JWT_SECRET));
  const expired = new HTTPException(401, { message: "Akses GitHub sudah berakhir. Masuk lagi." });
  if (!token) throw expired;
  try {
    return await fetchGithubEvidence(token);
  } catch (error) {
    if (error instanceof UpstreamError && error.status === 401) throw expired;
    console.error({ message: "github failed", error: String(error) });
    throw new HTTPException(502, { message: "GitHub sedang tidak bisa dihubungi. Coba lagi nanti." });
  }
};

/** WakaTime is a bonus: when it fails the profile is built from GitHub alone. */
const readWakatime = async (c: AppContext) => {
  const { wakatimeToken } = c.var.user;
  const token = wakatimeToken && (await decrypt(wakatimeToken, c.env.JWT_SECRET));
  if (!token) return { hours: null, connected: false };
  try {
    return { hours: await fetchWakatimeHours(token), connected: true };
  } catch (error) {
    console.error({ message: "wakatime failed", error: String(error) });
    // A revoked token never works again, so the dashboard offers to reconnect.
    const revoked = error instanceof UpstreamError && error.status === 401;
    return { hours: null, connected: !revoked };
  }
};

export { router as profileRoutes };
