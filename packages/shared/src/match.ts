import { ROLE_LABELS, type Role } from "./roles";
import type { Candidate, Profile, Skill, User } from "./schemas";

/** Skills and roles the viewer asks for, from the prompt and the filters. */
export type Need = { skills: string[]; roles: Role[] };

export type CandidateInput = User & {
  profile: Profile;
  /** Cosine similarity with the prompt, null without a prompt or an embedding. */
  similarity: number | null;
};

/** What they add to the viewer, common ground, and recent activity. */
export const WEIGHTS = { complement: 0.6, overlap: 0.2, activity: 0.2 };

/** From this score on, there is enough evidence to say someone knows a skill. */
export const KNOWN_SCORE = 15;

/** A skill at this score answers a request in full. */
const SOLID_SCORE = 60;

/**
 * The useful band of bge-m3 similarities, measured with the demo profiles:
 * unrelated prompts stay below 0.41 and clear hits land between 0.5 and 0.65.
 */
const SIMILARITY = { min: 0.42, max: 0.58 };

/**
 * Scores every candidate against the viewer with `WEIGHTS` and returns the best
 * ones. When the viewer asks for something, how well they answer it counts for half.
 */
export const rankCandidates = (
  viewer: Profile,
  candidates: CandidateInput[],
  need: Need = { skills: [], roles: [] },
  limit = 3,
): Candidate[] =>
  candidates
    .map((candidate) => scoreCandidate(viewer, candidate, need))
    .sort((a, b) => b.score - a.score || a.result.username.localeCompare(b.result.username))
    .slice(0, limit)
    .map(({ result }) => result);

/**
 * The strongest skills of two people, ordered from what only you bring to what
 * only they bring.
 */
export const compareSkills = (yours: Skill[], theirs: Skill[], perPerson = 4) => {
  const names = [...yours.slice(0, perPerson), ...theirs.slice(0, perPerson)].map(
    ({ name }) => name,
  );
  const scoreIn = (skills: Skill[], name: string) =>
    skills.find((skill) => skill.name === name)?.score ?? 0;

  return [...new Set(names)]
    .map((name) => ({ name, you: scoreIn(yours, name), mate: scoreIn(theirs, name) }))
    .sort((a, b) => b.you - b.mate - (a.you - a.mate));
};

/** Fullstack developers also answer a search for frontend or backend. */
export const rolesFor = (role: Role): Role[] =>
  role === "frontend" || role === "backend" ? [role, "fullstack"] : [role];

const scoreCandidate = (viewer: Profile, candidate: CandidateInput, need: Need) => {
  const { profile, similarity } = candidate;
  const viewerScores = new Map(viewer.skills.map(({ name, score }) => [name, score]));
  const scores = new Map(profile.skills.map(({ name, score }) => [name, score]));
  const skills = profile.skills.map(({ name, score }) => ({
    name,
    score,
    own: viewerScores.get(name) ?? 0,
  }));

  const gained = skills.reduce((sum, { score, own }) => sum + Math.max(0, score - own), 0);
  const shared = skills.reduce((sum, { score, own }) => sum + Math.min(score, own), 0);
  const parts = {
    complement: 1 - Math.exp(-gained / 300),
    overlap: 1 - Math.exp(-shared / 80),
    activity:
      (profile.wakatimeScore === null
        ? profile.githubScore
        : 0.7 * profile.githubScore + 0.3 * profile.wakatimeScore) / 100,
  };
  const base =
    WEIGHTS.complement * parts.complement +
    WEIGHTS.overlap * parts.overlap +
    WEIGHTS.activity * parts.activity;

  const matchedRoles = need.roles.filter(
    (role) => profile.role && rolesFor(role).includes(profile.role),
  );
  const askedFor = need.skills.length + need.roles.length;
  const named = askedFor
    ? (need.skills.reduce(
        (sum, name) => sum + clamp((scores.get(name) ?? 0) / SOLID_SCORE),
        0,
      ) +
        matchedRoles.length) /
      askedFor
    : null;
  const semantic =
    similarity === null
      ? null
      : clamp((similarity - SIMILARITY.min) / (SIMILARITY.max - SIMILARITY.min));
  const needScore =
    named !== null && semantic !== null ? (named + semantic) / 2 : (named ?? semantic);
  const score = needScore === null ? base : (needScore + base) / 2;

  const sharedSkills = skills
    .filter((skill) => skill.own >= KNOWN_SCORE && skill.score >= KNOWN_SCORE)
    .sort((a, b) => Math.min(b.score, b.own) - Math.min(a.score, a.own))
    .slice(0, 4)
    .map((skill) => skill.name);
  const newSkills = skills
    .filter((skill) => skill.own < KNOWN_SCORE && skill.score >= KNOWN_SCORE)
    .slice(0, 4)
    .map((skill) => skill.name);
  const wanted = need.skills.filter((name) => scores.has(name));

  const reasons = [
    wanted.length > 0 && `Punya ${listOf(wanted)} yang kamu cari`,
    matchedRoles.length > 0 &&
      profile.role &&
      `Perannya ${ROLE_LABELS[profile.role]}, sesuai kebutuhanmu`,
    newSkills.length > 0 && `Melengkapi kamu di ${listOf(newSkills.slice(0, 3))}`,
    sharedSkills.length > 0 && `Sama-sama pakai ${listOf(sharedSkills.slice(0, 3))}`,
    `Aktif di GitHub ${profile.activeDays} dari 90 hari terakhir`,
  ].filter((reason): reason is string => Boolean(reason));

  const result: Candidate = {
    username: candidate.username,
    name: candidate.name,
    avatarUrl: candidate.avatarUrl,
    githubUrl: candidate.isDemo ? null : `https://github.com/${candidate.username}`,
    isDemo: candidate.isDemo,
    profile,
    score: percent(score),
    breakdown: {
      need: needScore === null ? null : percent(needScore),
      complement: percent(parts.complement),
      overlap: percent(parts.overlap),
      activity: percent(parts.activity),
    },
    sharedSkills,
    newSkills,
    missingSkills: need.skills.filter((name) => !scores.has(name)),
    reasons,
  };
  return { score, result };
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const percent = (value: number) => Math.round(value * 100);

const listOf = (names: string[]) =>
  new Intl.ListFormat("id", { type: "conjunction" }).format(names);
