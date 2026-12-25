import { saturate, sum } from "./math";
import type { Role } from "./roles";
import type { Candidate, Profile, Skill, User } from "./schemas";

/** Skills and roles the viewer asks for, from the prompt and the filters. */
export type Need = { skills: string[]; roles: Role[] };

export type CandidateInput = User & {
  profile: Profile;
  /** Cosine similarity with the prompt, null without a prompt or an embedding. */
  similarity: number | null;
};

/** The longest prompt and the most skills in one search. */
export const MAX_PROMPT = 300;
export const MAX_FILTER_SKILLS = 5;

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
 * three. When the viewer asks for something, how well they answer it counts for half.
 */
export const rankCandidates = (
  viewer: Profile,
  candidates: CandidateInput[],
  need: Need = { skills: [], roles: [] },
): Candidate[] =>
  candidates
    .map((candidate) => scoreCandidate(viewer, candidate, need))
    .sort((a, b) => b.exact - a.exact || a.result.username.localeCompare(b.result.username))
    .slice(0, 3)
    .map(({ result }) => result);

/**
 * The strongest skills of two people, ordered from what only you bring to what
 * only they bring.
 */
export const compareSkills = (yours: Skill[], theirs: Skill[], perPerson = 4) => {
  const names = [...yours.slice(0, perPerson), ...theirs.slice(0, perPerson)].map(
    ({ name }) => name,
  );
  return [...new Set(names)]
    .map((name) => ({ name, you: scoreOf(yours, name), mate: scoreOf(theirs, name) }))
    .sort((a, b) => b.you - b.mate - (a.you - a.mate));
};

/** Fullstack developers also answer a search for frontend or backend. */
export const rolesFor = (role: Role): Role[] =>
  role === "frontend" || role === "backend" ? [role, "fullstack"] : [role];

/** One of the candidate's skills, next to the viewer's own score for it. */
type PairedSkill = { name: string; score: number; own: number };

/** The result, and the score before rounding, because rounded scores often tie. */
const scoreCandidate = (viewer: Profile, candidate: CandidateInput, need: Need) => {
  const { username, name, avatarUrl, isDemo, profile, similarity } = candidate;
  const skills = profile.skills.map(
    (skill): PairedSkill => ({
      name: skill.name,
      score: skill.score,
      own: scoreOf(viewer.skills, skill.name),
    }),
  );

  const fit = scoreFit(skills, profile);
  const base =
    WEIGHTS.complement * fit.complement +
    WEIGHTS.overlap * fit.overlap +
    WEIGHTS.activity * fit.activity;
  const answer = scoreAnswer(need, profile, similarity);
  const exact = answer === null ? base : (answer + base) / 2;

  const known = skills.filter(({ score }) => score >= KNOWN_SCORE);
  const has = (wanted: string) => skills.some((skill) => skill.name === wanted);
  const result: Candidate = {
    username,
    name,
    avatarUrl,
    isDemo,
    githubUrl: isDemo ? null : `https://github.com/${username}`,
    profile,
    score: percent(exact),
    breakdown: {
      need: answer === null ? null : percent(answer),
      complement: percent(fit.complement),
      overlap: percent(fit.overlap),
      activity: percent(fit.activity),
    },
    sharedSkills: topNames(
      known
        .filter(({ own }) => own >= KNOWN_SCORE)
        .sort((a, b) => Math.min(b.score, b.own) - Math.min(a.score, a.own)),
    ),
    newSkills: topNames(known.filter(({ own }) => own < KNOWN_SCORE)),
    foundSkills: need.skills.filter(has),
    missingSkills: need.skills.filter((wanted) => !has(wanted)),
    matchesRole: need.roles.some((role) => fillsRole(profile, role)),
  };
  return { exact, result };
};

/** The parts of `WEIGHTS`, each from 0 to 1. */
const scoreFit = (skills: PairedSkill[], { githubScore, wakatimeScore }: Profile) => ({
  complement: saturate(sum(skills.map(({ score, own }) => Math.max(0, score - own))), 300),
  overlap: saturate(sum(skills.map(({ score, own }) => Math.min(score, own))), 80),
  activity:
    (wakatimeScore === null ? githubScore : 0.7 * githubScore + 0.3 * wakatimeScore) / 100,
});

/**
 * How well someone answers the request, from 0 to 1, or null when nothing is asked.
 * What the request names and what it means count the same.
 */
const scoreAnswer = ({ skills, roles }: Need, profile: Profile, similarity: number | null) => {
  const named = [
    ...skills.map((name) => clamp(scoreOf(profile.skills, name) / SOLID_SCORE)),
    ...roles.map((role) => Number(fillsRole(profile, role))),
  ];
  const parts = [
    ...(named.length > 0 ? [average(named)] : []),
    ...(similarity === null
      ? []
      : [clamp((similarity - SIMILARITY.min) / (SIMILARITY.max - SIMILARITY.min))]),
  ];
  return parts.length > 0 ? average(parts) : null;
};

const fillsRole = (profile: Profile, role: Role) =>
  profile.role !== null && rolesFor(role).includes(profile.role);

const scoreOf = (skills: Skill[], name: string) =>
  skills.find((skill) => skill.name === name)?.score ?? 0;

const topNames = (skills: PairedSkill[]) => skills.slice(0, 3).map(({ name }) => name);

const average = (values: number[]) => sum(values) / values.length;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const percent = (value: number) => Math.round(value * 100);
