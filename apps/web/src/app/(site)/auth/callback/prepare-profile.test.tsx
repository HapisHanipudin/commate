import { expect, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { api, reply, visit, visited } from "@/test/browser";
import { me } from "@/test/people";
import { PrepareProfile } from "./prepare-profile";

test("the first sign-in makes the profile, also on a second try", async () => {
  api["GET /profile/me"] = () => reply(me({ profile: null }));
  api["POST /profile/refresh"] = () => reply({ message: "GitHub sedang sibuk." }, 502);
  visit("/auth/callback");
  render(<PrepareProfile />);
  expect((await screen.findByRole("alert")).textContent).toContain("GitHub sedang sibuk.");
  expect(visited()).toBe("/auth/callback");

  api["POST /profile/refresh"] = () => reply(me());
  fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
  await waitFor(() => expect(visited()).toBe("/dashboard"));
});

test("a later sign-in does not read GitHub again", async () => {
  api["GET /profile/me"] = () => reply(me());
  visit("/auth/callback");
  render(<PrepareProfile />);
  await waitFor(() => expect(visited()).toBe("/dashboard"));
});
