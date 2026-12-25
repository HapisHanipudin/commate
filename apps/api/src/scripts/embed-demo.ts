/**
 * Regenerates src/db/demo-embeddings.json. Run `bun run db:embed` after changing
 * the demo developers. The vectors are committed, so seeding needs no Cloudflare
 * account. This runs on Node, because remote bindings do not work in Bun.
 */
import { writeFile } from "node:fs/promises";
import { DEMO_DEVELOPERS, buildProfile, describeProfile } from "@commate/shared";
import { getPlatformProxy } from "wrangler";
import type { Env } from "../env";
import { embed } from "../lib/embedding";

const { env, dispose } = await getPlatformProxy<Env>();

const lines: string[] = [];
for (const { username, evidence } of DEMO_DEVELOPERS) {
  const vector = await embed(env.AI, describeProfile(buildProfile(evidence), evidence.repos));
  if (!vector) throw new Error(`Embedding untuk ${username} gagal.`);
  lines.push(`  "${username}": [${vector.map((value) => Number(value.toFixed(5))).join(",")}]`);
}
await writeFile("src/db/demo-embeddings.json", `{\n${lines.join(",\n")}\n}\n`);
await dispose();
console.log(`${lines.length} embedding tersimpan.`);
