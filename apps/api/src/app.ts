import { cors } from "hono/cors";
import { csrf } from "hono/csrf";
import { HTTPException } from "hono/http-exception";
import { createDb, createPool } from "./db";
import { envSchema } from "./env";
import { createRouter, type AppContext } from "./factory";
import { SESSION_COOKIE } from "./lib/session";
import { authRoutes } from "./routes/auth";
import { matchRoutes } from "./routes/match";
import { profileRoutes } from "./routes/profile";

const app = createRouter();

app.onError((error, c) => {
  if (error instanceof HTTPException) {
    return c.json({ message: error.message || "Permintaan ditolak." }, error.status);
  }
  // Drizzle puts the real reason in `cause`. Its own message lists every query value, tokens included.
  const reason = error.cause instanceof Error ? error.cause : error;
  console.error({
    message: "unhandled error",
    path: c.req.path,
    error: String(reason),
    stack: reason.stack,
  });
  return c.json({ message: "Terjadi kesalahan di server. Coba lagi sebentar lagi." }, 500);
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

app.use("/api/*", async (c, next) => {
  const parsed = envSchema.safeParse(c.env);
  if (!parsed.success) {
    // Names only: the values are secrets.
    const invalid = parsed.error.issues.map((issue) => issue.path.join("."));
    console.error({ message: "invalid environment", invalid });
    return c.json({ message: "Server belum dikonfigurasi dengan benar." }, 500);
  }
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

app.openAPIRegistry.registerComponent("securitySchemes", "session", {
  type: "apiKey",
  in: "cookie",
  name: SESSION_COOKIE,
});

export const openApiConfig = {
  openapi: "3.1.0",
  info: { title: "Commate API", version: "1.0.0" },
};

app.doc31("/doc", openApiConfig);

app.get("/reference", (c) =>
  c.html(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Commate API Reference</title>
  </head>
  <body>
    <script id="api-reference" data-url="/doc"></script>
    <script
      src="https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.89.0/dist/browser/standalone.js"
      integrity="sha256-Ai3OecS0N3GsPMHi4ljGxiZ+q2g6qgA2npo1iqe6Hs0="
      crossorigin="anonymous"
    ></script>
  </body>
</html>`),
);

app.get("/", (c) => c.redirect("/reference"));

export { app };
