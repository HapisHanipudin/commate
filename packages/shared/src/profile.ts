import { inferRole, skillFromLanguage } from "./catalog";
import { ROLE_LABELS } from "./roles";
import type { Profile } from "./schemas";

export type RepoEvidence = {
  name: string;
  /** Commits by this developer in the last 12 months. */
  commits: number;
  /** Size per language. Only the ratio matters, so any unit works. */
  languages: Record<string, number>;
  /** Skills proven by repository topics or package manifests. */
  tech: string[];
  description: string | null;
};

export type Evidence = {
  repos: RepoEvidence[];
  /** Days with a contribution in the last 90 days. */
  activeDays: number;
  /** WakaTime hours per language in the last 30 days, null when not connected. */
  hours: Record<string, number> | null;
};

const MAX_SKILLS = 12;
const MIN_SCORE = 5;

/** Turns raw GitHub and WakaTime evidence into scored skills. */
export const buildProfile = ({ repos, activeDays, hours }: Evidence): Profile => {
  const found = new Map<string, { repos: [name: string, commits: number][]; hours: number }>();
  const entry = (skill: string) => {
    const existing = found.get(skill) ?? { repos: [], hours: 0 };
    found.set(skill, existing);
    return existing;
  };

  for (const repo of repos) {
    for (const [skill, commits] of commitsPerSkill(repo)) {
      entry(skill).repos.push([repo.name, commits]);
    }
  }
  for (const [language, value] of Object.entries(hours ?? {})) {
    const skill = skillFromLanguage(language);
    if (skill) entry(skill).hours += value;
  }

  const skills = [...found]
    .map(([name, evidence]) => {
      const commits = sum(evidence.repos.map(([, count]) => count));
      const github = saturate(commits, 60);
      // WakaTime can raise a score but never lower it: private or offline work
      // is missing from both sources, and connecting must not be a penalty.
      const score = Math.max(github, 0.7 * github + 0.3 * saturate(evidence.hours, 20));
      return {
        name,
        score: Math.round(score),
        commits: Math.round(commits),
        repos: evidence.repos
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([repo]) => repo),
        repoCount: evidence.repos.length,
        hours: hours && Math.round(evidence.hours * 10) / 10,
      };
    })
    .filter((skill) => skill.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, MAX_SKILLS);

  const totalHours = hours && sum(Object.values(hours));

  return {
    role: inferRole(skills),
    skills,
    commits: sum(repos.map((repo) => repo.commits)),
    repos: repos.length,
    activeDays,
    hours: totalHours && Math.round(totalHours * 10) / 10,
    // Active every other day, or 60 coding hours a month, is already full marks.
    githubScore: Math.min(100, Math.round((activeDays / 45) * 100)),
    wakatimeScore:
      totalHours === null ? null : Math.min(100, Math.round((totalHours / 60) * 100)),
  };
};

/** The text that gets embedded for semantic search. */
export const describeProfile = (profile: Profile, repos: RepoEvidence[]) =>
  [
    profile.role && `${ROLE_LABELS[profile.role]} developer`,
    profile.skills.map((skill) => skill.name).join(", "),
    ...repos
      .filter((repo) => repo.description)
      .sort((a, b) => b.commits - a.commits)
      .slice(0, 8)
      .map((repo) => `${repo.name}: ${repo.description}`),
  ]
    .filter(Boolean)
    .join("\n");

/**
 * Commits spread over the skills of one repository. Languages get their share of
 * the code. A framework cannot be measured in bytes, so it counts for half of
 * the commits.
 */
const commitsPerSkill = ({ commits, languages, tech }: RepoEvidence) => {
  const size = sum(Object.values(languages)) || 1;
  const result = new Map<string, number>();
  for (const [language, bytes] of Object.entries(languages)) {
    const skill = skillFromLanguage(language);
    if (skill) result.set(skill, (result.get(skill) ?? 0) + (commits * bytes) / size);
  }
  for (const skill of tech) {
    result.set(skill, Math.max(result.get(skill) ?? 0, commits / 2));
  }
  return result;
};

/** Rises fast, then flattens towards 100, so one huge repository cannot dominate. */
const saturate = (value: number, scale: number) =>
  100 * (1 - Math.exp(-value / scale));

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
