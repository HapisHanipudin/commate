import { DEMO_DEVELOPERS, matchResponseSchema, meSchema } from "@commate/shared";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import { afterAll, beforeAll, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { sign } from "hono/jwt";
import { app } from "./app";
import { createDb, createPool, schema, type Db } from "./db";
import embeddings from "./db/demo-embeddings.json";
import { startLocalDb } from "./db/local";
import { seedDemo } from "./db/seed";
import type { Env } from "./env";
import { MANIFESTS, type ContributionViewer } from "./lib/github";

// Real Postgres with pgvector over a real socket. Only GitHub, WakaTime, and
// Workers AI are replaced.
const API = "https://api.test";
const WEB = "https://web.test";
const MIGRATIONS = `${import.meta.dir}/../drizzle`;
const SESSION = "__Host-commate_session";

let server: Awaited<ReturnType<typeof startLocalDb>>;
let pool: ReturnType<typeof createPool>;
let db: Db;
let env: Env;

/** A prompt about Salsa's work: her embedding without what all profiles share. */
const promptVector = embeddings.salsa_maharani.map((value, i) => {
  const all = Object.values(embeddings).map((embedding) => embedding[i]!);
  return value - all.reduce((sum, item) => sum + item, 0) / all.length;
});

/** Workers AI without any quota left. */
const AI_DOWN = { AI: { run: () => Promise.reject(new Error("quota")) } as unknown as Ai };

/** Answers for outgoing requests, by URL. A number is an error status. */
let upstream: Record<string, unknown>;
let sent: { url: string; init: RequestInit }[];
let logged: unknown[];

const manifests = (texts: Record<string, string>) =>
  Object.fromEntries(MANIFESTS.map((path, i) => [`m${i}`, path in texts ? { text: texts[path] } : null]));

const viewer = (overrides: Partial<ContributionViewer> = {}): ContributionViewer => ({
  databaseId: 42,
  login: "octodev",
  name: "Octo Dev",
  avatarUrl: "https://avatars.test/42",
  contributionsCollection: {
    contributionCalendar: {
      weeks: [
        { contributionDays: Array.from({ length: 120 }, (_, i) => ({ contributionCount: i % 2 })) },
      ],
    },
    commitContributionsByRepository: [
      {
        contributions: { totalCount: 80 },
        repository: {
          nameWithOwner: "octodev/toko",
          description: "Toko online",
          isPrivate: false,
          languages: { edges: [{ size: 900, node: { name: "TypeScript" } }] },
          repositoryTopics: { nodes: [{ topic: { name: "postgresql" } }] },
          ...manifests({
            "package.json": JSON.stringify({ devDependencies: { tailwindcss: "4" } }),
            "apps/web/package.json": JSON.stringify({ dependencies: { react: "19" } }),
          }),
        },
      },
      {
        contributions: { totalCount: 40 },
        repository: {
          nameWithOwner: "komunitas/model",
          description: null,
          isPrivate: false,
          languages: { edges: [{ size: 500, node: { name: "Python" } }] },
          repositoryTopics: { nodes: [] },
          ...manifests({
            "package.json": "not json",
            "requirements.txt": "# deps\ntorch==2.4\npandas>=2\n",
          }),
        },
      },
      {
        contributions: { totalCount: 500 },
        repository: {
          nameWithOwner: "octodev/rahasia",
          description: "Private work",
          isPrivate: true,
          languages: { edges: [{ size: 900, node: { name: "Ruby" } }] },
          repositoryTopics: { nodes: [] },
        },
      },
    ],
  },
  ...overrides,
});

const call = (path: string, init: RequestInit & { cookie?: string } = {}) => {
  const headers = new Headers(init.headers);
  headers.set("Origin", WEB);
  if (init.cookie) headers.set("Cookie", init.cookie);
  if (init.body) headers.set("Content-Type", "application/json");
  return app.request(`${API}${path}`, { ...init, headers }, env);
};

/** Runs with other settings, then puts the old ones back. */
const withEnv = async <T>(overrides: Partial<Env>, run: () => T | Promise<T>) => {
  const before = env;
  env = { ...env, ...overrides };
  try {
    return await run();
  } finally {
    env = before;
  }
};

const cookieOf = (response: Response, name: string) =>
  response.headers
    .getSetCookie()
    .find((cookie) => cookie.startsWith(`${name}=`))
    ?.split(";")[0];

/** Runs a whole OAuth round trip and returns the redirect that ends it. */
const oauth = async (provider: "github" | "wakatime", cookie = "") => {
  const start = await call(`/api/auth/${provider}`, { cookie });
  const target = new URL(start.headers.get("Location")!);
  const state = target.searchParams.get("state")!;
  const jar = [cookie, cookieOf(start, `__Host-commate_${provider}_oauth`)].filter(Boolean).join("; ");
  const end = await call(`/api/auth/${provider}/callback?code=ok&state=${state}`, { cookie: jar });
  return { target, end };
};

const signIn = async () => cookieOf((await oauth("github")).end, SESSION)!;

const signInDemo = async () =>
  cookieOf(await call("/api/auth/demo", { method: "POST" }), SESSION)!;

const refresh = (cookie: string) => call("/api/profile/refresh", { method: "POST", cookie });

const match = async (cookie: string, body: object = {}) => {
  const response = await call("/api/match", { method: "POST", cookie, body: JSON.stringify(body) });
  expect(response.status).toBe(200);
  return matchResponseSchema.parse(await response.json());
};

beforeAll(async () => {
  server = await startLocalDb({ port: 0 });
  pool = createPool(server.url);
  db = createDb(pool);
  await migrate(db, { migrationsFolder: MIGRATIONS });

  env = {
    JWT_SECRET: "test-secret-that-is-at-least-32-chars",
    WEB_URL: WEB,
    CORS_ORIGINS: "https://*.preview.test",
    GITHUB_CLIENT_ID: "gh-id",
    GITHUB_CLIENT_SECRET: "gh-secret",
    WAKATIME_CLIENT_ID: "waka-id",
    WAKATIME_CLIENT_SECRET: "waka-secret",
    HYPERDRIVE: { connectionString: server.url },
    USER_LIMITER: { limit: async () => ({ success: true }) },
    ADDRESS_LIMITER: { limit: async () => ({ success: true }) },
    AI: { run: async () => ({ data: [promptVector] }) } as unknown as Ai,
  };

  spyOn(console, "error").mockImplementation((entry) => void logged.push(entry));
  spyOn(globalThis, "fetch").mockImplementation((async (url: string, init: RequestInit) => {
    sent.push({ url, init });
    const answer = upstream[url];
    if (answer === undefined) throw new Error(`Unexpected request to ${url}`);
    return typeof answer === "number"
      ? new Response("{}", { status: answer })
      : Response.json(answer);
  }) as typeof fetch);
  // Postgres starts slowly on a busy computer, and hooks get only 5 seconds by default.
}, 30_000);

beforeEach(async () => {
  await db.delete(schema.users);
  sent = [];
  logged = [];
  upstream = {
    "https://github.com/login/oauth/access_token": { access_token: "gho_secret" },
    "https://api.github.com/graphql": { data: { viewer: viewer() } },
    "https://wakatime.com/oauth/token": { access_token: "waka_secret" },
    "https://wakatime.com/oauth/revoke": {},
    "https://api.wakatime.com/api/v1/users/current/stats/last_30_days": {
      data: { languages: [{ name: "TypeScript", total_seconds: 108_000 }] },
    },
  };
});

afterAll(async () => {
  await pool.end();
  await server.stop();
});

describe("GitHub sign-in", () => {
  test("sets an httpOnly session and stores the token encrypted", async () => {
    const { target, end } = await oauth("github");
    expect(target.origin).toBe("https://github.com");
    expect(target.searchParams.get("redirect_uri")).toBe(`${API}/api/auth/github/callback`);
    expect(target.searchParams.has("scope")).toBe(false);
    expect(end.headers.get("Location")).toBe(`${WEB}/auth/callback`);

    const session = end.headers.getSetCookie().find((item) => item.startsWith(SESSION));
    for (const flag of ["HttpOnly", "Secure", "SameSite=Lax", "Path=/"]) {
      expect(session).toContain(flag);
    }

    const [user] = await db.select().from(schema.users);
    expect(user).toMatchObject({ id: "42", username: "octodev", name: "Octo Dev" });
    expect(user!.githubToken).not.toContain("gho_secret");
  });

  test("proves with PKCE that the same browser came back", async () => {
    const { searchParams } = (await oauth("github")).target;
    const { body } = sent.find(({ url }) => url.endsWith("/login/oauth/access_token"))!.init;
    const { code_verifier } = JSON.parse(body as string) as { code_verifier: string };
    const challenge = new Bun.CryptoHasher("sha256").update(code_verifier).digest("base64url");
    expect(searchParams.get("code_challenge")).toBe(challenge);
    expect(searchParams.get("code_challenge_method")).toBe("S256");
    expect(searchParams.get("state")).toBe(challenge);
  });

  test("rejects a callback this browser did not start", async () => {
    for (const cookie of ["", "__Host-commate_github_oauth=other"]) {
      const response = await call("/api/auth/github/callback?code=ok&state=forged", { cookie });
      expect(response.headers.get("Location")).toBe(`${WEB}/login?error=failed`);
      expect(cookieOf(response, SESSION)).toBeUndefined();
    }
  });

  test("returns to the login page when GitHub refuses", async () => {
    upstream["https://github.com/login/oauth/access_token"] = { error: "bad_verification_code" };
    expect((await oauth("github")).end.headers.get("Location")).toBe(`${WEB}/login?error=failed`);
    const denied = await call("/api/auth/github/callback?error=access_denied");
    expect(denied.headers.get("Location")).toBe(`${WEB}/login?error=denied`);
    const off = await withEnv({ GITHUB_CLIENT_ID: "" }, () => call("/api/auth/github"));
    expect(off.headers.get("Location")).toBe(`${WEB}/login?error=unavailable`);
  });

  test("follows the GitHub ID, not the username", async () => {
    await signIn();
    upstream["https://api.github.com/graphql"] = { data: { viewer: viewer({ login: "renamed" }) } };
    await signIn();
    // Someone else registers the username that was released.
    upstream["https://api.github.com/graphql"] = { data: { viewer: viewer({ databaseId: 7 }) } };
    await signIn();
    const users = await db.select().from(schema.users).orderBy(schema.users.id);
    expect(users.map(({ id, username }) => [id, username])).toEqual([
      ["42", "renamed"],
      ["7", "octodev"],
    ]);
  });

  test("stores a blank name as no name", async () => {
    upstream["https://api.github.com/graphql"] = { data: { viewer: viewer({ name: "  " }) } };
    await signIn();
    const [user] = await db.select().from(schema.users);
    expect(user!.name).toBeNull();
  });

  test("keeps personal data out of the logs when the database refuses it", async () => {
    // Postgres has no way to store this character.
    upstream["https://api.github.com/graphql"] = { data: { viewer: viewer({ name: "Octo\0" }) } };
    const { end } = await oauth("github");
    expect(end.headers.get("Location")).toBe(`${WEB}/login?error=failed`);
    expect(logged).toHaveLength(1);
    expect(JSON.stringify(logged)).toContain("invalid byte sequence");
    expect(JSON.stringify(logged)).not.toContain("octodev");
  });

  test("and the demo are rate limited per address", async () => {
    await seedDemo(db);
    const keys: string[] = [];
    const limit = async ({ key }: { key: string }) => ({ success: keys.push(key) > 99 });
    const headers = { "CF-Connecting-IP": "203.0.113.9" };
    await withEnv({ ADDRESS_LIMITER: { limit } }, async () => {
      expect((await call("/api/auth/demo", { method: "POST", headers })).status).toBe(429);
      expect((await oauth("github")).end.headers.get("Location")).toBe(`${WEB}/login?error=failed`);
    });
    expect(keys).toEqual(["203.0.113.9", "unknown"]);
    expect(sent).toHaveLength(0);
  });
});

describe("sessions", () => {
  test("are required, and forged ones are refused", async () => {
    await signIn();
    const forged = await sign({ sub: "42", exp: 9_999_999_999 }, "another-secret", "HS256");
    const expired = await sign({ sub: "42", exp: 1 }, env.JWT_SECRET, "HS256");
    for (const cookie of ["", `${SESSION}=${forged}`, `${SESSION}=${expired}`]) {
      for (const [method, path] of [
        ["GET", "/api/profile/me"],
        ["POST", "/api/profile/refresh"],
        ["POST", "/api/match"],
        ["DELETE", "/api/auth/wakatime"],
      ] as const) {
        expect((await call(path, { method, cookie })).status).toBe(401);
      }
    }
  });

  test("end on logout", async () => {
    const response = await call("/api/auth/logout", { method: "POST", cookie: await signIn() });
    expect(response.status).toBe(204);
    expect(cookieOf(response, SESSION)).toBe(`${SESSION}=`);
  });

  test("only answer the web app, and block cross-site forms", async () => {
    const from = (origin: string, init: RequestInit = {}) =>
      app.request(`${API}/api/auth/logout`, { ...init, headers: { ...init.headers, Origin: origin } }, env);
    const allowed = async (origin: string) =>
      (await from(origin, { method: "POST" })).headers.get("Access-Control-Allow-Origin");
    expect(await allowed(WEB)).toBe(WEB);
    expect(await allowed("https://pr-1.preview.test")).toBe("https://pr-1.preview.test");
    expect(await allowed("https://evil.test")).toBeNull();
    expect(await allowed("https://preview.test.evil.test")).toBeNull();
    expect((await from("https://evil.test", { method: "POST" })).status).toBe(403);
  });
});

describe("profile", () => {
  test("is empty before the first refresh, then built from public repositories", async () => {
    const cookie = await signIn();
    const before = meSchema.parse(await (await call("/api/profile/me", { cookie })).json());
    expect(before.profile).toBeNull();

    const response = await refresh(cookie);
    const { profile, wakatime } = meSchema.parse(await response.json());
    const skills = profile!.skills.map((skill) => skill.name);
    expect(skills).toEqual(
      expect.arrayContaining([
        "TypeScript",
        "React",
        "Tailwind CSS",
        "PostgreSQL",
        "Python",
        "PyTorch",
        "Pandas",
      ]),
    );
    expect(skills).not.toContain("Ruby");
    expect(profile).toMatchObject({ commits: 120, repos: 2, activeDays: 45, githubScore: 100 });
    expect(profile!.skills.find((skill) => skill.name === "Python")!.repos).toEqual(["komunitas/model"]);
    expect(profile!.wakatimeScore).toBeNull();
    expect(wakatime).toEqual({ available: true, connected: false });

    const after = meSchema.parse(await (await call("/api/profile/me", { cookie })).json());
    expect(after.profile).toEqual(profile);
    const [saved] = await db.select().from(schema.skillVectors);
    expect(saved!.embedding).toHaveLength(1024);
  });

  test("still works when Workers AI is down", async () => {
    const cookie = await signIn();
    expect((await withEnv(AI_DOWN, () => refresh(cookie))).status).toBe(200);
    const [saved] = await db.select().from(schema.skillVectors);
    expect(saved!.embedding).toBeNull();
  });

  test("reports GitHub failures without losing the saved profile", async () => {
    const cookie = await signIn();
    await refresh(cookie);
    upstream["https://api.github.com/graphql"] = 503;
    expect((await refresh(cookie)).status).toBe(502);
    upstream["https://api.github.com/graphql"] = 401;
    expect((await refresh(cookie)).status).toBe(401);
    expect(await db.select().from(schema.skillVectors)).toHaveLength(1);
  });
});

describe("WakaTime", () => {
  const stats = "https://api.wakatime.com/api/v1/users/current/stats/last_30_days";

  test("adds real hours after connecting, and is revoked on disconnect", async () => {
    const cookie = await signIn();
    const { target, end } = await oauth("wakatime", cookie);
    expect(target.searchParams.get("scope")).toBe("read_stats.languages");
    expect(end.headers.get("Location")).toBe(`${WEB}/dashboard?wakatime=connected`);

    const { profile, wakatime } = meSchema.parse(await (await refresh(cookie)).json());
    expect(wakatime.connected).toBe(true);
    expect(profile).toMatchObject({ hours: 30, wakatimeScore: 50 });
    expect(profile!.skills.find((skill) => skill.name === "TypeScript")!.hours).toBe(30);
    const { headers } = sent.find(({ url }) => url === stats)!.init;
    expect(new Headers(headers).get("Authorization")).toBe("Bearer waka_secret");

    expect((await call("/api/auth/wakatime", { method: "DELETE", cookie })).status).toBe(204);
    expect(sent.at(-1)!.url).toBe("https://wakatime.com/oauth/revoke");
    const after = meSchema.parse(await (await refresh(cookie)).json());
    expect(after.wakatime.connected).toBe(false);
    expect(after.profile!.wakatimeScore).toBeNull();
  });

  test("falls back to GitHub when it fails, and disconnects a revoked token", async () => {
    const cookie = await signIn();
    await oauth("wakatime", cookie);
    for (const [answer, connected] of [
      [500, true],
      [{ data: {} }, true],
      [401, false],
    ] as const) {
      upstream[stats] = answer;
      const { profile, wakatime } = meSchema.parse(await (await refresh(cookie)).json());
      expect(profile!.wakatimeScore).toBeNull();
      expect(profile!.githubScore).toBe(100);
      expect(wakatime.connected).toBe(connected);
    }
  });

  test("stays disconnected when WakaTime gives no token", async () => {
    const cookie = await signIn();
    for (const answer of [400, {}]) {
      upstream["https://wakatime.com/oauth/token"] = answer;
      const { end } = await oauth("wakatime", cookie);
      expect(end.headers.get("Location")).toBe(`${WEB}/dashboard?wakatime=failed`);
    }
    const [user] = await db.select().from(schema.users);
    expect(user!.wakatimeConnected).toBe(false);
  });
});

describe("Demo Mode", () => {
  test("says so when the data is missing", async () => {
    expect((await call("/api/auth/demo", { method: "POST" })).status).toBe(503);
  });

  test("is a read-only session on a seeded profile", async () => {
    await seedDemo(db);
    await seedDemo(db);
    expect(await db.select().from(schema.skillVectors)).toHaveLength(DEMO_DEVELOPERS.length);

    const cookie = await signInDemo();
    const { user, profile, wakatime } = meSchema.parse(
      await (await call("/api/profile/me", { cookie })).json(),
    );
    expect(user).toMatchObject({ username: "raka_pratama", isDemo: true });
    expect(profile!.skills[0]!.name).toBe("Go");
    expect(wakatime.connected).toBe(true);
    expect((await refresh(cookie)).status).toBe(403);
    expect((await call("/api/auth/wakatime", { method: "DELETE", cookie })).status).toBe(403);
    const connect = await call("/api/auth/wakatime", { cookie });
    expect(connect.headers.get("Location")).toBe(`${WEB}/dashboard?wakatime=unavailable`);
    expect(sent).toHaveLength(0);
  });
});

describe("matching", () => {
  test("needs a profile first", async () => {
    const response = await call("/api/match", { method: "POST", cookie: await signIn(), body: "{}" });
    expect(response.status).toBe(409);
  });

  test("returns the top three, never the viewer, and hides real users from the demo", async () => {
    await seedDemo(db);
    const real = await signIn();
    await refresh(real);

    const demo = await match(await signInDemo());
    expect(demo.results).toHaveLength(3);
    expect(demo.results.every((result) => result.isDemo && result.githubUrl === null)).toBe(true);
    expect(demo.results.map((result) => result.username)).not.toContain("raka_pratama");
    // Only one demo developer knows Vue, so it is the last name on the list.
    expect(demo.availableSkills.at(-1)).toBe("Vue");

    const mine = await match(real);
    expect(mine.results.map((result) => result.username)).not.toContain("octodev");
  });

  test("links real users to GitHub", async () => {
    const first = await signIn();
    await refresh(first);
    upstream["https://api.github.com/graphql"] = {
      data: { viewer: viewer({ databaseId: 7, login: "teman" }) },
    };
    await refresh(await signIn());
    const { results } = await match(first);
    expect(results.map((result) => result.githubUrl)).toEqual(["https://github.com/teman"]);
  });

  test("filters by role and by every selected skill", async () => {
    await seedDemo(db);
    const cookie = await signInDemo();
    const mobile = await match(cookie, { role: "mobile" });
    expect(mobile.results.map((result) => result.profile.role)).toEqual(["mobile", "mobile", "mobile"]);
    const frontend = await match(cookie, { role: "frontend", skills: ["React", "TypeScript"] });
    expect(frontend.results.map((result) => result.username).sort()).toEqual([
      "nadia_putri",
      "yoga_firmansyah",
    ]);
    const none = await match(cookie, { role: "data", skills: ["Kotlin"] });
    expect(none.results).toEqual([]);
    expect(none.availableSkills.length).toBeGreaterThan(10);
  });

  test("ranks by meaning, and falls back to skills without Workers AI", async () => {
    await seedDemo(db);
    const cookie = await signInDemo();
    // No skill is named, so only the embedding can find the right person.
    const semantic = await match(cookie, { prompt: "butuh yang bisa bikin prediksi" });
    expect(semantic.semantic).toBe(true);
    expect(semantic.results[0]!.username).toBe("salsa_maharani");
    expect(semantic.results[0]!.breakdown.need).toBeGreaterThan(50);

    const lexical = await withEnv(AI_DOWN, () => match(cookie, { prompt: "cari yang bisa Flutter" }));
    expect(lexical.semantic).toBe(false);
    expect(lexical.results[0]!.username).toBe("bima_saputra");
  });

  test("rejects invalid filters", async () => {
    const cookie = await signIn();
    for (const body of [{ role: "ceo" }, { prompt: "x".repeat(301) }, { skills: Array(6).fill("Go") }]) {
      const response = await call("/api/match", { method: "POST", cookie, body: JSON.stringify(body) });
      expect(response.status).toBe(400);
    }
  });

  test("is rate limited per user, and per address in Demo Mode", async () => {
    await seedDemo(db);
    const cookies = [await signInDemo(), await signIn()];
    const keys: string[] = [];
    const limiter = (name: string): RateLimit => ({
      limit: async ({ key }) => ({ success: keys.push(`${name} ${key}`) > 99 }),
    });
    const options = { method: "POST", body: "{}", headers: { "CF-Connecting-IP": "203.0.113.9" } };
    await withEnv({ USER_LIMITER: limiter("user"), ADDRESS_LIMITER: limiter("address") }, async () => {
      for (const cookie of cookies) {
        expect((await call("/api/match", { ...options, cookie })).status).toBe(429);
      }
    });
    expect(keys).toEqual(["address 203.0.113.9", "user 42"]);
  });
});

describe("the app", () => {
  test("reports a bad configuration without leaking it", async () => {
    await withEnv({ JWT_SECRET: "short-secret" }, async () => {
      const response = await call("/api/profile/me");
      expect(response.status).toBe(500);
      expect(await response.text()).not.toContain("short-secret");
      expect((await call("/doc")).status).toBe(200);
    });
  });

  test("sends security headers, and lets no browser store an answer", async () => {
    const { headers } = await call("/api/profile/me");
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("X-Frame-Options")).toBe("SAMEORIGIN");
    expect(headers.get("Strict-Transport-Security")).toContain("max-age=");
    expect(headers.get("Cache-Control")).toBe("no-store");
  });

  test("refuses a body that is far too long", async () => {
    const body = JSON.stringify({ prompt: "x".repeat(20_000) });
    const response = await call("/api/match", { method: "POST", cookie: await signIn(), body });
    expect(response.status).toBe(413);
  });

  test("documents every endpoint", async () => {
    const { paths } = (await (await call("/doc")).json()) as { paths: object };
    expect(Object.keys(paths).sort()).toEqual([
      "/api/auth/demo",
      "/api/auth/github",
      "/api/auth/github/callback",
      "/api/auth/logout",
      "/api/auth/wakatime",
      "/api/auth/wakatime/callback",
      "/api/match",
      "/api/profile/me",
      "/api/profile/refresh",
    ]);
  });
});

test("migrating a database with old rows keeps the users", async () => {
  const old = await PGlite.create({ extensions: { vector } });
  const run = async (file: string) => old.exec(await Bun.file(`${MIGRATIONS}/${file}.sql`).text());
  await run("0000_misty_quentin_quire");
  await run("0001_remarkable_dakota_north");
  await old.exec(`
    INSERT INTO users (id, github_id, username, avatar_url) VALUES ('1', '1', 'lama', 'x');
    INSERT INTO skill_vectors (id, user_id, embedding, github_score)
    VALUES ('1-vector', '1', array_fill(0.1, ARRAY[768])::vector, 5);
  `);
  for (const file of ["0002_profiles", "0003_drop_apprentice_mode", "0004_drop_unused_columns"]) {
    await run(file);
  }
  const { rows } = await old.query("SELECT username, is_demo FROM users");
  expect(rows).toEqual([{ username: "lama", is_demo: false }]);
  await old.close();
  // This starts a second Postgres.
}, 30_000);
