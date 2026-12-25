import { z } from "zod";
import { MAX_FILTER_SKILLS, MAX_PROMPT } from "./match";
import { ROLE_LABELS, type Role } from "./roles";

export const roleSchema = z.enum(
  Object.keys(ROLE_LABELS) as [Role, ...Role[]],
);

export const skillSchema = z.object({
  name: z.string(),
  /** 0-100, how much evidence backs this skill. */
  score: z.number(),
  /** Estimated commits in the last 12 months. */
  commits: z.number(),
  /** Up to three repositories with the most commits for this skill. */
  repos: z.array(z.string()),
  repoCount: z.number(),
  /** WakaTime hours in the last 30 days, null when not connected. */
  hours: z.number().nullable(),
});

export const profileSchema = z.object({
  role: roleSchema.nullable(),
  skills: z.array(skillSchema),
  /** Commits and repositories in the last 12 months. */
  commits: z.number(),
  repos: z.number(),
  /** Days with a contribution in the last 90 days. */
  activeDays: z.number(),
  /** Total WakaTime hours in the last 30 days, null when not connected. */
  hours: z.number().nullable(),
  /** 0-100 activity scores, see `buildProfile`. */
  githubScore: z.number(),
  wakatimeScore: z.number().nullable(),
});

export const userSchema = z.object({
  username: z.string(),
  name: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  isDemo: z.boolean(),
});

export const meSchema = z.object({
  user: userSchema,
  wakatime: z.object({
    /** False when the server has no WakaTime OAuth app configured. */
    available: z.boolean(),
    connected: z.boolean(),
  }),
  profile: profileSchema.extend({ updatedAt: z.string() }).nullable(),
});

export const matchRequestSchema = z.object({
  prompt: z.string().trim().max(MAX_PROMPT).optional(),
  role: roleSchema.optional(),
  skills: z.array(z.string().max(40)).max(MAX_FILTER_SKILLS).optional(),
});

export const candidateSchema = userSchema.extend({
  /** Null for demo profiles, which have no GitHub account. */
  githubUrl: z.string().nullable(),
  profile: profileSchema,
  /** 0-100. */
  score: z.number(),
  breakdown: z.object({
    /** Fit with the prompt and tech filter, null when neither is given. */
    need: z.number().nullable(),
    complement: z.number(),
    overlap: z.number(),
    activity: z.number(),
  }),
  /** Up to three skills that both have, and that only the candidate has. */
  sharedSkills: z.array(z.string()),
  newSkills: z.array(z.string()),
  /** Skills the viewer asked for, with and without evidence. */
  foundSkills: z.array(z.string()),
  missingSkills: z.array(z.string()),
  /** The candidate has a role the viewer asked for. */
  matchesRole: z.boolean(),
});

export const matchResponseSchema = z.object({
  results: z.array(candidateSchema),
  /** Every skill the viewer can filter by, most common first. */
  availableSkills: z.array(z.string()),
  /** False when Workers AI was unavailable and ranking used skills only. */
  semantic: z.boolean(),
});

export type Skill = z.infer<typeof skillSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type User = z.infer<typeof userSchema>;
export type Me = z.infer<typeof meSchema>;
export type MatchRequest = z.infer<typeof matchRequestSchema>;
export type Candidate = z.infer<typeof candidateSchema>;
export type MatchResponse = z.infer<typeof matchResponseSchema>;
