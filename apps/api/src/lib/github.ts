import {
  skillFromPackage,
  skillFromTopic,
  type Evidence,
  type RepoEvidence,
} from "@commate/shared";
import type { Env } from "../env";
import { UpstreamError, fetchJson } from "./upstream";

export const githubAuthorizeUrl = (clientId: string, redirectUri: string, challenge: string) =>
  // No scope: Commate only reads public data.
  `https://github.com/login/oauth/authorize?${new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    state: challenge,
    code_challenge: challenge,
    code_challenge_method: "S256",
  })}`;

export const exchangeGithubCode = async (
  env: Env,
  { code, verifier }: { code: string; verifier: string },
  redirectUri: string,
) => {
  // GitHub answers 200 with an `error` field when the code is wrong.
  const { access_token, error } = await fetchJson<{ access_token?: string; error?: string }>(
    "GitHub",
    "https://github.com/login/oauth/access_token",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code,
        code_verifier: verifier,
        redirect_uri: redirectUri,
      }),
    },
  );
  if (!access_token) throw new UpstreamError("GitHub", 400, error);
  return access_token;
};

export const fetchGithubUser = async (token: string) =>
  toUser(await queryViewer(token, `{ viewer { ${VIEWER} } }`));

export const fetchGithubEvidence = async (token: string) => {
  const viewer = await queryViewer<ContributionViewer>(token, EVIDENCE_QUERY);
  return { user: toUser(viewer), evidence: toEvidence(viewer) };
};

// The web shows avatars at 48 pixels, so 96 is sharp on every screen.
const VIEWER = "databaseId login name avatarUrl(size: 96)";

/** Files that prove a framework is used. Each path adds about 0.4 s to a refresh. */
export const MANIFESTS = [
  "package.json",
  "apps/web/package.json",
  "apps/api/package.json",
  "frontend/package.json",
  "backend/package.json",
  "requirements.txt",
  "pubspec.yaml",
];

const EVIDENCE_QUERY = `{
  viewer {
    ${VIEWER}
    contributionsCollection {
      contributionCalendar { weeks { contributionDays { contributionCount } } }
      commitContributionsByRepository(maxRepositories: 30) {
        contributions { totalCount }
        repository {
          nameWithOwner
          description
          isPrivate
          languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
            edges { size node { name } }
          }
          repositoryTopics(first: 10) { nodes { topic { name } } }
          ${MANIFESTS.map(
            (path, i) => `m${i}: object(expression: "HEAD:${path}") { ... on Blob { text } }`,
          ).join("\n")}
        }
      }
    }
  }
}`;

type Viewer = {
  databaseId: number;
  login: string;
  name: string | null;
  avatarUrl: string;
};

export type ContributionViewer = Viewer & {
  contributionsCollection: {
    contributionCalendar: {
      weeks: { contributionDays: { contributionCount: number }[] }[];
    };
    commitContributionsByRepository: {
      contributions: { totalCount: number };
      repository: {
        nameWithOwner: string;
        description: string | null;
        isPrivate: boolean;
        languages: { edges: { size: number; node: { name: string } }[] };
        repositoryTopics: { nodes: { topic: { name: string } }[] };
        [manifest: `m${number}`]: { text?: string | null } | null;
      };
    }[];
  };
};

const queryViewer = async <T extends Viewer>(token: string, query: string) => {
  const { data, errors } = await fetchJson<{
    data?: { viewer?: T | null };
    errors?: { message: string }[];
  }>("GitHub", "https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  if (!data?.viewer) throw new UpstreamError("GitHub", 502, errors?.[0]?.message);
  return data.viewer;
};

const toUser = ({ databaseId, login, name, avatarUrl }: Viewer) => ({
  githubId: String(databaseId),
  username: login,
  // A blank name would leave the profile without a heading.
  name: name?.trim() || null,
  avatarUrl,
});

export const toEvidence = (viewer: ContributionViewer): Omit<Evidence, "hours"> => {
  const { contributionCalendar, commitContributionsByRepository } = viewer.contributionsCollection;

  const repos = commitContributionsByRepository
    .filter(({ repository }) => !repository.isPrivate)
    .map(({ contributions, repository }): RepoEvidence => {
      const topics = repository.repositoryTopics.nodes.map(({ topic }) => skillFromTopic(topic.name));
      const packages = MANIFESTS.flatMap((path, i) =>
        packagesIn(path, repository[`m${i}`]?.text ?? ""),
      ).map(skillFromPackage);
      return {
        name: repository.nameWithOwner.replace(`${viewer.login}/`, ""),
        commits: contributions.totalCount,
        languages: Object.fromEntries(
          repository.languages.edges.map(({ size, node }) => [node.name, size]),
        ),
        tech: [...new Set([...topics, ...packages])].filter((skill) => skill !== undefined),
        description: repository.description,
      };
    });

  return {
    repos,
    activeDays: contributionCalendar.weeks
      .flatMap((week) => week.contributionDays)
      .slice(-90)
      .filter((day) => day.contributionCount > 0).length,
  };
};

const packagesIn = (path: string, text: string): string[] => {
  if (!path.endsWith(".json")) {
    // `name==1.0` in requirements.txt and `name: ^1.0` in pubspec.yaml.
    return [...text.matchAll(/^\s*([\w.-]+)/gm)].map((match) => match[1]!);
  }
  try {
    const { dependencies, devDependencies } = JSON.parse(text);
    return Object.keys({ ...dependencies, ...devDependencies });
  } catch {
    return [];
  }
};
