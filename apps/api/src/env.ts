import { z } from "zod";

/** Plain variables and secrets. Bindings are typed in `Env` below. */
export const envSchema = z.object({
  /** Signs sessions and encrypts stored OAuth tokens. */
  JWT_SECRET: z.string().min(32),
  WEB_URL: z.url(),
  /** Extra origins that may call the API, comma separated. `*` matches one label. */
  CORS_ORIGINS: z.string().optional(),
  // Optional: without them that sign-in is off, and Demo Mode still works.
  GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_SECRET: z.string().optional(),
  WAKATIME_CLIENT_ID: z.string().optional(),
  WAKATIME_CLIENT_SECRET: z.string().optional(),
});

export type Env = z.infer<typeof envSchema> & {
  AI: Ai;
  HYPERDRIVE: Pick<Hyperdrive, "connectionString">;
  USER_LIMITER: RateLimit;
  ADDRESS_LIMITER: RateLimit;
};
