import type { Skill } from "@commate/shared";

export const list = new Intl.ListFormat("id");
export const number = new Intl.NumberFormat("id");
export const dateTime = new Intl.DateTimeFormat("id", { dateStyle: "long", timeStyle: "short" });

/** Short enough for buttons and chart labels. */
export const firstName = ({ name, username }: { name: string | null; username: string }) =>
  (name ?? username).split(" ")[0]!;

/** The proof behind a skill as one sentence. */
export const evidenceFor = ({ commits, hours, repos, repoCount }: Skill) => {
  const more = repoCount - repos.length;
  const places = list.format(more > 0 ? [...repos, `${more} repo lain`] : repos);
  return [
    repos.length > 0 && `${number.format(commits)} commit di ${places}`,
    hours && `${number.format(hours)} jam di WakaTime`,
  ]
    .filter(Boolean)
    .join(". ");
};
