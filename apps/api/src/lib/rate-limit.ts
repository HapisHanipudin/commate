import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";
import type { AppContext, AppEnv } from "../factory";

/** Protects the GitHub and Workers AI quota. Run it after `requireUser`. */
export const limitUser = createMiddleware<AppEnv>(async (c, next) => {
  const { user } = c.var;
  // Demo visitors share one account, so only their address tells them apart.
  await (user.isDemo ? limitAddress(c) : spend(c.env.USER_LIMITER, user.id));
  await next();
});

/** For visitors without an account. A whole campus can share one address, so this limit is higher. */
export const limitAddress = (c: AppContext) =>
  spend(c.env.ADDRESS_LIMITER, c.req.header("CF-Connecting-IP") ?? "unknown");

const spend = async (limiter: RateLimit, key: string) => {
  const { success } = await limiter.limit({ key });
  if (!success) {
    throw new HTTPException(429, { message: "Terlalu banyak permintaan. Tunggu semenit, lalu coba lagi." });
  }
};
