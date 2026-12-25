import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { csrf } from "hono/csrf";
import { HTTPException } from "hono/http-exception";
import { secureHeaders } from "hono/secure-headers";
import { createDb, createPool } from "./db";
import { addDocs } from "./docs";
import { envSchema } from "./env";
import { createRouter, type AppContext } from "./factory";
import { logError } from "./lib/log";
import { authRoutes } from "./routes/auth";
import { matchRoutes } from "./routes/match";
import { profileRoutes } from "./routes/profile";

const app = createRouter();

app.onError((error, c) => {
  if (error instanceof HTTPException) {
    return c.json({ message: error.message || "Permintaan ditolak." }, error.status);
  }
  logError(`${c.req.method} ${c.req.path} failed`, error);
  return c.json({ message: "Server Commate sedang bermasalah. Tunggu sebentar, lalu coba lagi." }, 500);
});

const toPattern = (origin: string) =>
  new RegExp(
    `^${origin.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replaceAll("*", "[a-z0-9-]+")}$`,
  );

const isAllowedOrigin = (origin: string, c: AppContext) =>
  origin === new URL(c.env.WEB_URL).origin ||
  (c.env.CORS_ORIGINS ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .some((item) => toPattern(item).test(origin));

app.use(secureHeaders());

app.use("/api/*", async (c, next) => {
  const parsed = envSchema.safeParse(c.env);
  if (!parsed.success) {
    // Names only: the values are secrets.
    const invalid = parsed.error.issues.map((issue) => issue.path.join("."));
    console.error({ message: "invalid environment", invalid });
    return c.json({ message: "Server belum dikonfigurasi dengan benar." }, 500);
  }
  // Every answer belongs to one person.
  c.header("Cache-Control", "no-store");
  await next();
});

app.use(
  "/api/*",
  cors({
    origin: (origin, c) => (isAllowedOrigin(origin, c) ? origin : null),
    credentials: true,
    allowMethods: ["GET", "POST", "DELETE"],
    allowHeaders: ["Content-Type"],
    maxAge: 600,
  }),
  csrf({ origin: isAllowedOrigin }),
  // The longest valid search is far below this.
  bodyLimit({ maxSize: 10 * 1024 }),
);

app.use("/api/*", async (c, next) => {
  const pool = createPool(c.env.HYPERDRIVE.connectionString);
  c.set("db", createDb(pool));
  await next();
  await pool.end();
});

app.route("/api", authRoutes);
app.route("/api", profileRoutes);
app.route("/api", matchRoutes);
addDocs(app);

export { app };
