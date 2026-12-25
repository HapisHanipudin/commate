import type { Profile, Role } from "@commate/shared";
import { boolean, jsonb, pgTable, real, text, timestamp, vector } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  /** The identity. Usernames can change hands on GitHub, so they are not unique here. */
  githubId: text("github_id").notNull().unique(),
  username: text("username").notNull(),
  name: text("name"),
  avatarUrl: text("avatar_url"),
  bio: text("bio"),
  isDemo: boolean("is_demo").notNull().default(false),
  /** OAuth tokens, encrypted with `lib/crypto.ts`. */
  githubToken: text("github_token"),
  wakatimeToken: text("wakatime_token"),
  wakatimeConnected: boolean("wakatime_connected").notNull().default(false),
  wakatimeConnectedAt: timestamp("wakatime_connected_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const skillVectors = pgTable("skill_vectors", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  /**
   * bge-m3 embedding, null when Workers AI was down during the refresh. There is
   * no index: an exact scan is fast enough until there are tens of thousands of
   * profiles, and an approximate index on a small table loses results.
   */
  embedding: vector("embedding", { dimensions: 1024 }),
  profile: jsonb("profile").$type<Profile>().notNull(),
  // Copies of `profile` fields that queries filter or sort on.
  role: text("role").$type<Role>(),
  topSkills: text("top_skills").array().notNull().default([]),
  githubScore: real("github_score").notNull(),
  wakatimeScore: real("wakatime_score"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type UserRow = typeof users.$inferSelect;
