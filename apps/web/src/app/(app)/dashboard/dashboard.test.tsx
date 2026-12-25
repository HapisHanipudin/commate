import { beforeEach, expect, test } from "bun:test";
import { fireEvent, render, screen } from "@testing-library/react";
import { Session } from "@/components/session";
import { api, reply, visit, visited } from "@/test/browser";
import { me, profile } from "@/test/people";
import { Dashboard } from "./dashboard";

const connected = { available: true, connected: true };

const open = (path = "/dashboard") => {
  visit(path);
  render(
    <Session>
      <Dashboard />
    </Session>,
  );
};

beforeEach(() => {
  api["GET /profile/me"] = () => reply(me());
});

test("a failed refresh says why and leaves the profile as it was", async () => {
  const { promise, resolve } = Promise.withResolvers<Response>();
  let requests = 0;
  api["POST /profile/refresh"] = () => {
    requests++;
    return promise;
  };
  open();
  const refresh = await screen.findByRole("button", { name: "Perbarui profil" });
  refresh.focus();
  fireEvent.click(refresh);
  // Impatient clicks do not queue up behind the first one.
  await screen.findByRole("button", { name: /^Membaca GitHub/ });
  fireEvent.click(refresh);

  resolve(reply({ message: "GitHub sedang tidak bisa dihubungi." }, 502));
  expect((await screen.findByRole("alert")).textContent).toBe("GitHub sedang tidak bisa dihubungi.");
  expect(requests).toBe(1);
  expect(document.activeElement?.textContent).toBe("Perbarui profil");
  screen.getByRole("heading", { name: profile.skills[0]!.name });
});

test("a new WakaTime connection counts the hours and tidies the address", async () => {
  api["POST /profile/refresh"] = () => reply(me({ wakatime: connected, profile }));
  open("/dashboard?wakatime=connected");
  await screen.findByText("Jam ngodingmu ikut dihitung.", { exact: false });
  screen.getByText(/^Baru saja diperbarui/);
  expect(visited()).toBe("/dashboard");
});

test("a failed WakaTime connection can be tried again", async () => {
  open("/dashboard?wakatime=failed");
  expect((await screen.findByRole("alert")).textContent).toContain("WakaTime gagal terhubung");
  screen.getByRole("link", { name: "Hubungkan WakaTime" });
});

test("WakaTime without statistics yet is not a zero", async () => {
  api["GET /profile/me"] = () => reply(me({ wakatime: connected }));
  open();
  await screen.findByText("WakaTime masih menyiapkan statistikmu.", { exact: false });
  expect(screen.queryByText(/menurut WakaTime/)).toBeNull();
});

test("disconnecting WakaTime reads the profile again", async () => {
  api["GET /profile/me"] = () => reply(me({ wakatime: connected, profile }));
  api["DELETE /auth/wakatime"] = () => new Response(null, { status: 204 });
  api["POST /profile/refresh"] = () => reply(me());
  open();
  const disconnect = await screen.findByRole("button", { name: "Putuskan WakaTime" });
  disconnect.focus();
  fireEvent.click(disconnect);
  await screen.findByText("Belum terhubung.");
  expect(document.activeElement?.getAttribute("aria-labelledby")).toBe("sumber");
});

test("a profile without commits says what to do", async () => {
  api["GET /profile/me"] = () => reply(me({ profile: { ...profile, skills: [], role: null } }));
  open();
  await screen.findByText(/belum ada skill yang bisa dibuktikan/);
});

test("the first visit makes the profile", async () => {
  api["GET /profile/me"] = () => reply(me({ profile: null }));
  api["POST /profile/refresh"] = () => reply(me());
  open();
  fireEvent.click(await screen.findByRole("button", { name: "Buat profil dari GitHub" }));
  await screen.findByRole("heading", { name: "Skill dan buktinya" });
});

test("a demo profile cannot be changed", async () => {
  const user = { username: "raka_pratama", name: "Raka Pratama", avatarUrl: null, isDemo: true };
  api["GET /profile/me"] = () => reply(me({ user, wakatime: connected, profile }));
  open();
  const refresh = await screen.findByRole<HTMLButtonElement>("button", { name: "Perbarui profil" });
  expect(refresh.disabled).toBe(true);
  expect(screen.queryByRole("button", { name: "Putuskan WakaTime" })).toBeNull();
});
