import type { Role } from "./roles";

type Area = Exclude<Role, "fullstack">;

type CatalogEntry = {
  /** What the skill says about someone's role. Several areas split the weight. */
  areas: Area[];
  /** Other spellings in prompts and repository topics. */
  aliases?: string[];
  /** Names used by GitHub Linguist or WakaTime when they differ. */
  languages?: string[];
  /** npm and PyPI packages that prove the skill is used. */
  packages?: string[];
};

const CATALOG: Record<string, CatalogEntry> = {
  TypeScript: { areas: ["frontend", "backend"], aliases: ["ts"], languages: ["TSX"] },
  JavaScript: { areas: ["frontend", "backend"], aliases: ["js"], languages: ["JSX"] },
  HTML: { areas: ["frontend"] },
  CSS: { areas: ["frontend"], languages: ["SCSS", "Sass", "Less"] },
  Python: { areas: ["backend", "data"] },
  Go: { areas: ["backend"], aliases: ["golang"] },
  Java: { areas: ["backend"] },
  PHP: { areas: ["backend"] },
  Ruby: { areas: ["backend"] },
  Rust: { areas: ["backend"] },
  "C#": { areas: ["backend"], aliases: ["csharp"] },
  "C++": { areas: [], aliases: ["cpp"] },
  Kotlin: { areas: ["mobile"] },
  Swift: { areas: ["mobile"] },
  Dart: { areas: ["mobile"] },
  R: { areas: ["data"] },
  Jupyter: { areas: ["data"], languages: ["Jupyter Notebook"] },
  Shell: { areas: ["devops"], languages: ["Bash", "Shell Script", "PowerShell"] },

  React: { areas: ["frontend"], aliases: ["reactjs", "react.js"], packages: ["react"] },
  "Next.js": { areas: ["frontend"], aliases: ["nextjs"], packages: ["next"] },
  Vue: { areas: ["frontend"], aliases: ["vuejs", "vue.js"], languages: ["Vue.js"], packages: ["vue"] },
  Nuxt: { areas: ["frontend"], aliases: ["nuxtjs"], packages: ["nuxt"] },
  Svelte: { areas: ["frontend"], aliases: ["sveltekit"], packages: ["svelte"] },
  Angular: { areas: ["frontend"], packages: ["@angular/core"] },
  Astro: { areas: ["frontend"], packages: ["astro"] },
  "Tailwind CSS": { areas: ["frontend"], aliases: ["tailwind", "tailwindcss"], packages: ["tailwindcss"] },
  "Three.js": { areas: ["frontend"], aliases: ["threejs"], packages: ["three"] },

  "Node.js": { areas: ["backend"], aliases: ["nodejs", "node"] },
  Express: { areas: ["backend"], aliases: ["expressjs", "express.js"], packages: ["express"] },
  NestJS: { areas: ["backend"], packages: ["@nestjs/core"] },
  Hono: { areas: ["backend"], packages: ["hono"] },
  Laravel: { areas: ["backend"], languages: ["Blade", "Blade Template"] },
  Django: { areas: ["backend"], packages: ["django"] },
  FastAPI: { areas: ["backend"], packages: ["fastapi"] },
  Flask: { areas: ["backend"], packages: ["flask"] },
  Spring: { areas: ["backend"], aliases: ["spring boot", "spring-boot"] },
  GraphQL: { areas: ["backend"], packages: ["graphql"] },
  "Socket.IO": { areas: ["backend"], packages: ["socket.io"] },
  PostgreSQL: { areas: ["backend"], aliases: ["postgres"], languages: ["PLpgSQL"], packages: ["pg", "postgres", "psycopg2", "psycopg2-binary", "psycopg"] },
  MySQL: { areas: ["backend"], packages: ["mysql", "mysql2"] },
  MongoDB: { areas: ["backend"], aliases: ["mongo"], packages: ["mongodb", "mongoose", "pymongo"] },
  Redis: { areas: ["backend"], packages: ["redis", "ioredis"] },
  Prisma: { areas: ["backend"], packages: ["prisma", "@prisma/client"] },
  Drizzle: { areas: ["backend"], aliases: ["drizzle-orm"], packages: ["drizzle-orm"] },
  Supabase: { areas: ["backend"], packages: ["@supabase/supabase-js"] },
  Firebase: { areas: ["backend", "mobile"], packages: ["firebase", "firebase-admin", "firebase_core"] },

  Flutter: { areas: ["mobile"], packages: ["flutter"] },
  Android: { areas: ["mobile"] },
  "React Native": { areas: ["mobile"], aliases: ["react-native"], packages: ["react-native"] },
  Expo: { areas: ["mobile"], packages: ["expo"] },

  "Machine Learning": { areas: ["data"], aliases: ["machine-learning", "deep-learning", "ml"], packages: ["transformers"] },
  TensorFlow: { areas: ["data"], packages: ["tensorflow", "@tensorflow/tfjs"] },
  PyTorch: { areas: ["data"], packages: ["torch"] },
  Pandas: { areas: ["data"], packages: ["pandas"] },
  "scikit-learn": { areas: ["data"], aliases: ["sklearn"], packages: ["scikit-learn"] },
  OpenCV: { areas: ["data"], packages: ["opencv-python"] },
  Streamlit: { areas: ["data"], packages: ["streamlit"] },

  Docker: { areas: ["devops"], languages: ["Dockerfile"] },
  Kubernetes: { areas: ["devops"], aliases: ["k8s"] },
  Terraform: { areas: ["devops"], languages: ["HCL"] },
  AWS: { areas: ["devops"], aliases: ["amazon web services"], packages: ["boto3"] },
  "Google Cloud": { areas: ["devops"], aliases: ["gcp", "google-cloud"] },
  "Cloudflare Workers": { areas: ["backend", "devops"], aliases: ["cloudflare-workers", "cloudflare"], packages: ["wrangler"] },
  "GitHub Actions": { areas: ["devops"], aliases: ["github-actions"] },
};

/** Build files, markup, and config that say nothing about a skill. */
const IGNORED_LANGUAGES = new Set([
  "Batchfile", "CMake", "EJS", "GLSL", "Git Config", "Groff", "HLSL", "Handlebars",
  "INI", "JSON", "Makefile", "Mako", "Markdown", "MDX", "Other", "Procfile", "Roff",
  "ShaderLab", "Smarty", "TOML", "Text", "XML", "YAML",
]);

const index = (pick: (name: string, entry: CatalogEntry) => string[]) =>
  new Map(
    Object.entries(CATALOG).flatMap(([name, entry]) =>
      pick(name, entry).map((key) => [key.toLowerCase(), name] as const),
    ),
  );

const byLanguage = index((name, entry) => [name, ...(entry.languages ?? [])]);
const byPackage = index((_, entry) => entry.packages ?? []);
const byAlias = index((name, entry) => [name, ...(entry.aliases ?? [])]);

/** Languages outside the catalog keep their own name, so nothing real is lost. */
export const skillFromLanguage = (language: string): string | null =>
  IGNORED_LANGUAGES.has(language)
    ? null
    : (byLanguage.get(language.toLowerCase()) ?? language);

export const skillFromPackage = (name: string) => byPackage.get(name.toLowerCase());

export const skillFromTopic = (topic: string) => byAlias.get(topic.toLowerCase());

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Longest first, so "react native" is not read as "react". Single letters such
// as "R" are left to the semantic search: in a sentence they are mostly noise.
const mentionPattern = new RegExp(
  `(?<![\\w.+#-])(${[...byAlias.keys()]
    .filter((alias) => alias.length > 1)
    .sort((a, b) => b.length - a.length)
    .map(escape)
    .join("|")})(?![\\w+#-])`,
  "gi",
);

const ROLE_WORDS: [Role, RegExp][] = [
  ["fullstack", /\bfull[\s-]?stack\b/i],
  ["frontend", /\b(front[\s-]?end|ui\/?ux|web designer)\b/i],
  ["backend", /\b(back[\s-]?end|server[\s-]?side|database)\b/i],
  ["mobile", /\b(mobile|android|ios|aplikasi hp)\b/i],
  ["data", /\b(data (scientist|analyst|engineer|science)|machine learning|ml|ai engineer|analisis data)\b/i],
  ["devops", /\b(dev[\s-]?ops|infrastruktur|infrastructure|deployment|cloud)\b/i],
];

/** Skills and roles a prompt asks for by name. */
export const parseNeed = (prompt: string) => ({
  skills: [
    ...new Set(
      [...prompt.matchAll(mentionPattern)].map(
        (match) => byAlias.get(match[1]!.toLowerCase())!,
      ),
    ),
  ],
  roles: ROLE_WORDS.filter(([, pattern]) => pattern.test(prompt)).map(([role]) => role),
});

/** Picks the area with the most evidence, or null when nothing points anywhere. */
export const inferRole = (skills: { name: string; score: number }[]): Role | null => {
  const totals: Record<Area, number> = {
    frontend: 0,
    backend: 0,
    mobile: 0,
    data: 0,
    devops: 0,
  };
  for (const { name, score } of skills) {
    const areas = CATALOG[name]?.areas ?? [];
    for (const area of areas) totals[area] += score / areas.length;
  }

  const [top] = (Object.entries(totals) as [Area, number][]).sort((a, b) => b[1] - a[1]);
  if (!top || top[1] === 0) return null;

  const { frontend, backend } = totals;
  const webIsTop = top[0] === "frontend" || top[0] === "backend";
  return webIsTop && Math.min(frontend, backend) >= Math.max(frontend, backend) / 2
    ? "fullstack"
    : top[0];
};
