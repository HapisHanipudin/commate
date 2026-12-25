import { beforeEach, expect, test } from "bun:test";
import type { MatchRequest, MatchResponse } from "@commate/shared";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Session } from "@/components/session";
import { api, reply, visit, visited } from "@/test/browser";
import { me, topThree } from "@/test/people";
import { MatchFinder } from "./match-finder";

let searches: MatchRequest[];

const answer = (response: Partial<MatchResponse>) =>
  reply({ results: topThree, availableSkills: ["React", "CSS"], semantic: true, ...response });

const open = (path: string) => {
  visit(path);
  render(
    <Session>
      <MatchFinder />
    </Session>,
  );
};

beforeEach(() => {
  searches = [];
  api["GET /profile/me"] = () => reply(me());
  api["POST /match"] = (need) => {
    searches.push(need as MatchRequest);
    return answer((need as MatchRequest).role === "devops" ? { results: [] } : {});
  };
});

test("an empty result offers to drop the filters and keeps the sentence", async () => {
  open("/match?prompt=bikin+tampilan&role=devops&skill=CSS");
  await screen.findByRole("heading", { name: "Belum ada yang cocok" });
  screen.getByText(/Kurangi filternya/);

  const clear = screen.getAllByRole("link", { name: "Hapus filter" }).at(-1)!;
  clear.focus();
  fireEvent.click(clear);
  await screen.findByRole("heading", { name: /^Top 3 teman/ });
  expect(visited()).toBe("/match?prompt=bikin+tampilan");
  expect(searches.at(-1)).toEqual({ prompt: "bikin tampilan", skills: [] });
  expect(screen.queryByRole("link", { name: "Hapus filter" })).toBeNull();
  // The link is gone, so the results hold the focus.
  expect(document.activeElement?.getAttribute("aria-label")).toBe("Hasil");
});

test("an empty result without filters does not blame a filter", async () => {
  api["POST /match"] = () => answer({ results: [] });
  open("/match?prompt=apa+saja");
  await screen.findByText(/Belum ada developer lain di Commate/);
  expect(screen.queryByRole("link", { name: "Hapus filter" })).toBeNull();
});

test("a failed search says why and can run again", async () => {
  const { "POST /match": works } = api;
  api["POST /match"] = () => reply({ message: "Terlalu banyak permintaan." }, 429);
  open("/match");
  expect((await screen.findByRole("alert")).textContent).toContain("Terlalu banyak permintaan.");

  api["POST /match"] = works!;
  const again = screen.getByRole("button", { name: "Coba lagi" });
  again.focus();
  fireEvent.click(again);
  await screen.findByRole("heading", { name: /^Top 3 teman/ });
  expect(screen.queryByRole("alert")).toBeNull();
  expect(document.activeElement?.getAttribute("aria-label")).toBe("Hasil");
});

test("a new search uses the sentence, the role and the skills of the form", async () => {
  open("/match");
  await screen.findByRole("heading", { name: /^Top 3 teman/ });
  fireEvent.change(screen.getByLabelText("Kamu butuh siapa?"), { target: { value: " API " } });
  fireEvent.change(screen.getByLabelText("Peran"), { target: { value: "backend" } });
  fireEvent.click(screen.getByLabelText("React"));
  fireEvent.click(screen.getByRole("button", { name: "Cari teman tim" }));
  await screen.findByRole("heading", { name: /^Top 3 teman/ });
  expect(searches.at(-1)).toEqual({ prompt: "API", role: "backend", skills: ["React"] });
});

test("without a profile there is nothing to compare, so nothing is searched", async () => {
  api["GET /profile/me"] = () => reply(me({ profile: null }));
  open("/match");
  const link = await screen.findByRole("link", { name: "Buat profil" });
  expect(link.getAttribute("href")).toBe("/dashboard");
  await act(async () => {}); // A search would start now.
  expect(searches).toEqual([]);
});

test("long names stay whole in the title and short in the buttons", async () => {
  const [first, second] = topThree;
  const name = `Aleksandra ${"Konstantinopolitanska ".repeat(5).trim()}`;
  const username = "w".repeat(39);
  api["POST /match"] = () =>
    answer({ results: [{ ...first!, name }, { ...second!, name: null, username }] });
  open("/match");
  await screen.findByRole("heading", { name: `1. ${name}` });
  screen.getByRole("link", { name: "Buka GitHub Aleksandra" });
  // Without a name, the username takes its place.
  screen.getByRole("heading", { name: `2. ${username}` });
});

test("says when the sentence could not be understood", async () => {
  api["POST /match"] = () => answer({ semantic: false });
  open("/match?prompt=teman+hackathon");
  await screen.findByText(/sedang tidak bisa memahami kalimatmu/);
});
