import { eq } from "drizzle-orm";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";
import { sign, verify } from "hono/jwt";
import { schema } from "../db";
import type { AppContext, AppEnv } from "../factory";

export const SESSION_COOKIE = "commate_session";
const SESSION_SECONDS = 7 * 24 * 60 * 60;

/** Only this server reads these cookies, and on HTTPS no other host can set them. */
export const cookieOptions = (c: AppContext) => {
  const shared = { httpOnly: true, sameSite: "Lax", path: "/" } as const;
  // Browsers want HTTPS for the rest, and local development runs without it.
  return new URL(c.req.url).protocol === "https:"
    ? ({ ...shared, secure: true, prefix: "host" } as const)
    : { ...shared, prefix: undefined };
};

export const startSession = async (c: AppContext, userId: string) => {
  const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const token = await sign({ sub: userId, exp }, c.env.JWT_SECRET, "HS256");
  setCookie(c, SESSION_COOKIE, token, { ...cookieOptions(c), maxAge: SESSION_SECONDS });
};

export const endSession = (c: AppContext) => {
  deleteCookie(c, SESSION_COOKIE, cookieOptions(c));
};

/** The signed-in user, read from the database so a deleted account loses access at once. */
export const currentUser = async (c: AppContext) => {
  const token = getCookie(c, SESSION_COOKIE, cookieOptions(c).prefix);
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
