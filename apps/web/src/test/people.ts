import { DEMO_DEVELOPERS, buildProfile, rankCandidates, type Me } from "@commate/shared";

const developers = DEMO_DEVELOPERS.map(({ username, name, evidence }) => ({
  username,
  name,
  avatarUrl: null,
  isDemo: false,
  similarity: null,
  profile: buildProfile(evidence),
}));

export const profile = { ...developers[0]!.profile, updatedAt: "2026-12-25T08:00:00.000Z" };

/** Signed in with GitHub, without WakaTime. */
export const me = (overrides: Partial<Me> = {}): Me => ({
  user: { username: "octodev", name: "Octo Dev", avatarUrl: null, isDemo: false },
  wakatime: { available: true, connected: false },
  profile: { ...profile, hours: null },
  ...overrides,
});

export const topThree = rankCandidates(profile, developers.slice(1));
