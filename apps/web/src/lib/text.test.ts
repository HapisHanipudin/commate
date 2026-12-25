import { expect, test } from "bun:test";
import { evidenceFor, firstName } from "./text";

const skill = { name: "Go", score: 80, commits: 1200, repos: ["api", "bot", "cli"], repoCount: 5 };

test("evidence names the repositories and counts the rest", () => {
  expect(evidenceFor({ ...skill, hours: null })).toBe("1.200 commit di api, bot, cli, dan 2 repo lain");
  expect(evidenceFor({ ...skill, repos: ["api"], repoCount: 1, hours: 38.5 })).toBe(
    "1.200 commit di api. 38,5 jam di WakaTime",
  );
  // Hours from private work, without a public commit.
  expect(evidenceFor({ ...skill, commits: 0, repos: [], repoCount: 0, hours: 12 })).toBe(
    "12 jam di WakaTime",
  );
});

test("the short name is the first word, or the username", () => {
  expect(firstName({ name: "Raka Pratama", username: "raka" })).toBe("Raka");
  expect(firstName({ name: null, username: "octodev" })).toBe("octodev");
});
