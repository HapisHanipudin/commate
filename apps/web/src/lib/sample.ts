import { DEMO_DEVELOPERS, DEMO_VIEWER, buildProfile, rankCandidates } from "@commate/shared";

/** What Demo Mode returns without a request, computed at build time by the same code. */
const developers = DEMO_DEVELOPERS.map(({ evidence, ...user }) => ({
  ...user,
  avatarUrl: null,
  isDemo: true,
  similarity: null,
  profile: buildProfile(evidence),
}));

export const DEMO_COUNT = developers.length;

export const sampleViewer = developers.find(({ username }) => username === DEMO_VIEWER)!;

export const sampleMatches = rankCandidates(
  sampleViewer.profile,
  developers.filter((developer) => developer !== sampleViewer),
);
