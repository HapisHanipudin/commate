import { DEMO_VIEWER } from "@commate/shared";
import { createRoute } from "@hono/zod-openapi";
import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { schema } from "../db";
import { createRouter, errorSchema, json, type AppContext } from "../factory";
import { decrypt, encrypt } from "../lib/crypto";
import { exchangeGithubCode, fetchGithubUser, githubAuthorizeUrl } from "../lib/github";
import {
  callbackUrl,
  currentUser,
  endSession,
  finishOAuth,
  requireUser,
  startOAuth,
  startSession,
} from "../lib/session";
import { exchangeWakatimeCode, revokeWakatimeToken, wakatimeAuthorizeUrl } from "../lib/wakatime";

const { users } = schema;

const router = createRouter();

/** The browser is on an API page during OAuth, so every outcome goes back to the web app. */
const toWeb = (c: AppContext, path: string) =>
  c.redirect(new URL(path, c.env.WEB_URL).toString(), 302);

const logFailure = (provider: string, error: unknown) =>
  console.error({ message: `${provider} sign-in failed`, error: String(error) });

const tags = ["Auth"];
const security = [{ session: [] }];

router.openapi(
  createRoute({
    method: "get",
    path: "/auth/github",
    tags,
    summary: "Start GitHub sign-in",
    responses: { 302: { description: "Redirect to GitHub" } },
  }),
  (c) => {
    const { GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET } = c.env;
    if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) return toWeb(c, "/login?error=unavailable");
    return c.redirect(
      githubAuthorizeUrl(GITHUB_CLIENT_ID, callbackUrl(c, "github"), startOAuth(c, "github")),
      302,
    );
  },
);

router.openapi(
  createRoute({
    method: "get",
    path: "/auth/github/callback",
    tags,
    summary: "Finish GitHub sign-in and set the session cookie",
    responses: { 302: { description: "Redirect to the web app" } },
  }),
  async (c) => {
    const code = finishOAuth(c, "github");
    if (!code) {
      const denied = c.req.query("error") === "access_denied";
      return toWeb(c, `/login?error=${denied ? "denied" : "failed"}`);
    }
    try {
      const token = await exchangeGithubCode(c.env, code);
      const profile = await fetchGithubUser(token);
      const values = {
        ...profile,
        githubToken: await encrypt(token, c.env.JWT_SECRET),
        updatedAt: new Date(),
      };
      const [user] = await c.var.db
        .insert(users)
        .values({ id: profile.githubId, ...values })
        .onConflictDoUpdate({ target: users.githubId, set: values })
        .returning({ id: users.id });
      await startSession(c, user!.id);
      return toWeb(c, "/auth/callback");
    } catch (error) {
      logFailure("GitHub", error);
      return toWeb(c, "/login?error=failed");
    }
  },
);

router.openapi(
  createRoute({
    method: "post",
    path: "/auth/demo",
    tags,
    summary: "Start a session as the demo developer",
    responses: {
      204: { description: "Session cookie set" },
      503: json("Demo data has not been seeded", errorSchema),
    },
  }),
  async (c) => {
    const user = await c.var.db.query.users.findFirst({
      where: and(eq(users.isDemo, true), eq(users.username, DEMO_VIEWER)),
    });
    if (!user) throw new HTTPException(503, { message: "Data demo belum tersedia di server ini." });
    await startSession(c, user.id);
    return c.body(null, 204);
  },
);

router.openapi(
  createRoute({
    method: "post",
    path: "/auth/logout",
    tags,
    summary: "Clear the session cookie",
    responses: { 204: { description: "Signed out" } },
  }),
  (c) => {
    endSession(c);
    return c.body(null, 204);
  },
);

router.openapi(
  createRoute({
    method: "get",
    path: "/auth/wakatime",
    tags,
    security,
    summary: "Start connecting WakaTime",
    responses: { 302: { description: "Redirect to WakaTime" } },
  }),
  async (c) => {
    const user = await currentUser(c);
    if (!user) return toWeb(c, "/login?error=session");
    const { WAKATIME_CLIENT_ID, WAKATIME_CLIENT_SECRET } = c.env;
    if (user.isDemo || !WAKATIME_CLIENT_ID || !WAKATIME_CLIENT_SECRET) {
      return toWeb(c, "/dashboard?wakatime=unavailable");
    }
    return c.redirect(
      wakatimeAuthorizeUrl(
        WAKATIME_CLIENT_ID,
        callbackUrl(c, "wakatime"),
        startOAuth(c, "wakatime"),
      ),
      302,
    );
  },
);

router.openapi(
  createRoute({
    method: "get",
    path: "/auth/wakatime/callback",
    tags,
    security,
    summary: "Finish connecting WakaTime",
    responses: { 302: { description: "Redirect to the dashboard" } },
  }),
  async (c) => {
    const user = await currentUser(c);
    if (!user) return toWeb(c, "/login?error=session");
    const code = finishOAuth(c, "wakatime");
    if (!code) return toWeb(c, "/dashboard?wakatime=failed");
    try {
      const token = await exchangeWakatimeCode(c.env, code, callbackUrl(c, "wakatime"));
      await c.var.db
        .update(users)
        .set({
          wakatimeToken: await encrypt(token, c.env.JWT_SECRET),
          wakatimeConnected: true,
          wakatimeConnectedAt: new Date(),
        })
        .where(eq(users.id, user.id));
      return toWeb(c, "/dashboard?wakatime=connected");
    } catch (error) {
      logFailure("WakaTime", error);
      return toWeb(c, "/dashboard?wakatime=failed");
    }
  },
);

router.openapi(
  createRoute({
    method: "delete",
    path: "/auth/wakatime",
    tags,
    security,
    summary: "Disconnect WakaTime and revoke its token",
    middleware: requireUser,
    responses: {
      204: { description: "Disconnected" },
      401: json("Not signed in", errorSchema),
      403: json("Demo profiles are read-only", errorSchema),
    },
  }),
  async (c) => {
    const { db, user } = c.var;
    if (user.isDemo) throw new HTTPException(403, { message: "Profil demo tidak bisa diubah." });
    const token = user.wakatimeToken && (await decrypt(user.wakatimeToken, c.env.JWT_SECRET));
    // Forgetting the token matters more than the confirmation from WakaTime.
    if (token) {
      await revokeWakatimeToken(c.env, token).catch((error) => logFailure("WakaTime", error));
    }
    await db
      .update(users)
      .set({ wakatimeToken: null, wakatimeConnected: false, wakatimeConnectedAt: null })
      .where(eq(users.id, user.id));
    return c.body(null, 204);
  },
);

export { router as authRoutes };
