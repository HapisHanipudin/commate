import { describe, expect, test } from "bun:test";
import {
  DEMO_DEVELOPERS,
  DEMO_VIEWER,
  WEIGHTS,
  buildProfile,
  compareSkills,
  parseNeed,
  profileSchema,
  rankCandidates,
  type Evidence,
} from ".";

const evidence = (overrides: Partial<Evidence> = {}): Evidence => ({
  repos: [
    {
      name: "toko",
      commits: 60,
      languages: { TypeScript: 75, CSS: 25, Makefile: 0 },
      tech: ["React"],
      description: null,
    },
  ],
  activeDays: 30,
  hours: null,
  ...overrides,
});

const skill = (profile: ReturnType<typeof buildProfile>, name: string) =>
  profile.skills.find((item) => item.name === name);

const demo = DEMO_DEVELOPERS.map(({ evidence: raw, ...user }) => ({
  ...user,
  avatarUrl: null,
  isDemo: true,
  profile: buildProfile(raw),
  similarity: null,
}));
const viewer = demo.find((user) => user.username === DEMO_VIEWER)!;
const others = demo.filter((user) => user !== viewer);

describe("buildProfile", () => {
  test("spreads commits over languages and counts frameworks for half", () => {
    const profile = buildProfile(evidence());
    expect(skill(profile, "TypeScript")?.commits).toBe(45);
    expect(skill(profile, "CSS")?.commits).toBe(15);
    expect(skill(profile, "React")?.commits).toBe(30);
    expect(skill(profile, "Makefile")).toBeUndefined();
    expect(profile.role).toBe("frontend");
  });

  test("works without WakaTime", () => {
    const profile = buildProfile(evidence());
    expect(profile.wakatimeScore).toBeNull();
    expect(profile.hours).toBeNull();
    expect(profile.githubScore).toBe(67);
  });

  test("WakaTime raises scores, adds skills, and never lowers anything", () => {
    const before = buildProfile(evidence());
    const after = buildProfile(evidence({ hours: { TypeScript: 40, Go: 30 } }));
    expect(skill(after, "TypeScript")!.score).toBeGreaterThan(skill(before, "TypeScript")!.score);
    expect(skill(after, "CSS")!.score).toBe(skill(before, "CSS")!.score);
    expect(skill(after, "Go")).toMatchObject({ commits: 0, hours: 30 });
    expect(after.wakatimeScore).toBe(100);
  });

  test("survives an account with no public activity", () => {
    const profile = buildProfile({ repos: [], activeDays: 0, hours: null });
    expect(profile).toMatchObject({ role: null, skills: [], commits: 0, githubScore: 0 });
  });
});

describe("parseNeed", () => {
  test("finds skills and roles in Indonesian prompts", () => {
    expect(parseNeed("Cari anak mobile yang jago Flutter sama firebase")).toEqual({
      skills: ["Flutter", "Firebase"],
      roles: ["mobile"],
    });
    expect(parseNeed("butuh backend node.js + postgres, paham C++")).toEqual({
      skills: ["Node.js", "PostgreSQL", "C++"],
      roles: ["backend"],
    });
  });

  test("prefers the longest name and ignores lookalikes", () => {
    expect(parseNeed("react native").skills).toEqual(["React Native"]);
    expect(parseNeed("reaction buat golongan javanese").skills).toEqual([]);
  });
});

describe("rankCandidates", () => {
  test("returns three explained results that complement the viewer", () => {
    const results = rankCandidates(viewer.profile, others);
    expect(results).toHaveLength(3);
    for (const result of results) {
      expect(result.newSkills.length).toBeGreaterThan(0);
      expect(result.reasons.length).toBeGreaterThan(1);
      expect(result.breakdown.need).toBeNull();
    }
    const scores = results.map((result) => result.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  test("puts the developer who has the requested skill first", () => {
    const top = (prompt: string) =>
      rankCandidates(viewer.profile, others, parseNeed(prompt))[0]!.username;
    expect(top("cari yang bisa Flutter dan Firebase")).toBe("bima_saputra");
    expect(top("machine learning pakai PyTorch")).toBe("salsa_maharani");
    expect(top("devops yang paham Kubernetes dan Terraform")).toBe("dimas_nugroho");
  });

  test("names requested skills that have no evidence", () => {
    const [result] = rankCandidates(viewer.profile, others, {
      skills: ["Flutter", "Ruby"],
      roles: [],
    });
    expect(result!.missingSkills).toEqual(["Ruby"]);
    expect(result!.reasons[0]).toBe("Punya Flutter yang kamu cari");
  });

  // The match cards tell the reasons about the request apart by this order.
  test("gives the reasons about the request before the others", () => {
    const [result] = rankCandidates(viewer.profile, others, parseNeed("fullstack yang bisa React"));
    expect(result!.reasons.map((reason) => reason.split(" ")[0])).toEqual([
      "Punya",
      "Perannya",
      "Melengkapi",
      "Sama-sama",
      "Aktif",
    ]);
  });

  // The landing page shows this sum for the best match.
  test("the rounded points of the demo match add up to its score", () => {
    const [result] = rankCandidates(viewer.profile, others);
    const { complement, overlap, activity } = result!.breakdown;
    const points = [
      complement * WEIGHTS.complement,
      overlap * WEIGHTS.overlap,
      activity * WEIGHTS.activity,
    ].map(Math.round);
    expect(points).toEqual([45, 18, 20]);
    expect(result!.score).toBe(45 + 18 + 20);
  });
});

test("compareSkills runs from what only you bring to what only they bring", () => {
  const mate = others.find((user) => user.username === "dimas_nugroho")!;
  const rows = compareSkills(viewer.profile.skills, mate.profile.skills, 3);

  expect(rows.map(({ name }) => name)).toEqual([
    "PostgreSQL",
    "Go",
    "Docker",
    "Kubernetes",
    "Terraform",
  ]);
  expect(rows[0]!.mate).toBe(0);
  expect(rows.at(-1)!.you).toBe(0);
});

describe("demo developers", () => {
  test("are varied, valid, and cannot be real GitHub accounts", () => {
    expect(demo).toHaveLength(15);
    expect(new Set(demo.map((user) => user.profile.role)).size).toBe(6);
    for (const user of demo) {
      expect(user.username).toContain("_");
      profileSchema.parse(user.profile);
    }
  });
});
