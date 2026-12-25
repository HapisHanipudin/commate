import { eq } from "drizzle-orm";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";
import { sign, verify } from "hono/jwt";
import { schema } from "../db";
import type { AppContext, AppEnv } from "../factory";

export const SESSION_COOKIE = "commate_session";
const SESSION_SECONDS = 7 * 24 * 60 * 60;

type Provider = "github" | "wakatime";

const cookieOptions = (c: AppContext) =>
  ({
    httpOnly: true,
    sameSite: "Lax",
    path: "/",
    // Browsers drop Secure cookies on http://localhost in some setups.
    secure: new URL(c.req.url).protocol === "https:",
  }) as const;

export const startSession = async (c: AppContext, userId: string) => {
  const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const token = await sign({ sub: userId, exp }, c.env.JWT_SECRET, "HS256");
  setCookie(c, SESSION_COOKIE, token, { ...cookieOptions(c), maxAge: SESSION_SECONDS });
};

export const endSession = (c: AppContext) => {
  deleteCookie(c, SESSION_COOKIE, cookieOptions(c));
};

/** Binds an OAuth round trip to this browser, so nobody can finish it for someone else. */
export const startOAuth = (c: AppContext, provider: Provider) => {
  const state = crypto.randomUUID();
  setCookie(c, `commate_${provider}_state`, state, { ...cookieOptions(c), maxAge: 600 });
  return state;
};

/** The authorization code, or null when the state does not belong to this browser. */
export const finishOAuth = (c: AppContext, provider: Provider) => {
  const expected = deleteCookie(c, `commate_${provider}_state`, cookieOptions(c));
  const { code, state } = c.req.query();
  return code && state && state === expected ? code : null;
};

export const callbackUrl = (c: AppContext, provider: Provider) =>
  `${new URL(c.req.url).origin}/api/auth/${provider}/callback`;

/** The signed-in user, read from the database so a deleted account loses access at once. */
export const currentUser = async (c: AppContext) => {
  const token = getCookie(c, SESSION_COOKIE);
  const session = token && (await verify(token, c.env.JWT_SECRET, "HS256").catch(() => null));
  if (!session || typeof session.sub !== "string") return undefined;
  return c.var.db.query.users.findFirst({ where: eq(schema.users.id, session.sub) });
};

export const requireUser = createMiddleware<AppEnv>(async (c, next) => {
  const user = await currentUser(c);
  if (!user) throw new HTTPException(401, { message: "Kamu belum masuk, atau sesimu sudah habis." });
  c.set("user", user);
  await next();
});

/** Protects the GitHub and Workers AI quota. Run it after `requireUser`. */
export const rateLimit = createMiddleware<AppEnv>(async (c, next) => {
  const { user } = c.var;
  // Demo visitors share one account, so only their address tells them apart.
  const key = (user.isDemo && c.req.header("CF-Connecting-IP")) || user.id;
  const { success } = await c.env.RATE_LIMITER.limit({ key });
  if (!success) {
    throw new HTTPException(429, { message: "Terlalu banyak permintaan. Coba lagi semenit lagi." });
  }
  await next();
});
