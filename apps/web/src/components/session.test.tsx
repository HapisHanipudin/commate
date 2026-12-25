import { expect, spyOn, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { api, reply, visit, visited } from "@/test/browser";
import { me } from "@/test/people";
import { Session, useSession } from "./session";

const Page = () => <h1>{useSession().me.user.name}</h1>;

const open = () => {
  visit("/dashboard");
  render(
    <Session>
      <Page />
    </Session>,
  );
};

test("an expired session leads to the sign-in page", async () => {
  const replace = spyOn(window.location, "replace").mockImplementation(() => {});
  api["GET /profile/me"] = () => reply({ message: "Kamu belum masuk." }, 401);
  open();
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/login?error=session"));
  // The page is about to change, so there is no error to read in the meantime.
  expect(screen.queryByRole("alert")).toBeNull();
  replace.mockRestore();
});

test.each([
  ["no connection", () => Promise.reject(new TypeError("Failed to fetch")), "Cek koneksimu"],
  ["no JSON", () => new Response("<h1>502</h1>", { status: 502 }), "sedang bermasalah"],
])("a failed start says why and can run again: %s", async (_, fails, reason) => {
  api["GET /profile/me"] = fails;
  open();
  await screen.findByRole("heading", { name: "Datamu belum bisa dimuat" });
  expect(screen.getByRole("alert").textContent).toContain(reason);

  api["GET /profile/me"] = () => reply(me());
  const again = screen.getByRole("button", { name: "Coba lagi" });
  again.focus();
  fireEvent.click(again);
  await screen.findByRole("heading", { name: "Octo Dev" });
  expect(document.activeElement?.id).toBe("isi");
});

test("a failed sign-out keeps the page and offers another try", async () => {
  api["GET /profile/me"] = () => reply(me());
  api["POST /auth/logout"] = () => reply({ message: "Server sibuk." }, 500);
  open();
  fireEvent.click(await screen.findByRole("button", { name: "Keluar" }));
  const again = await screen.findByRole("button", { name: "Coba keluar lagi" });
  expect(screen.getByRole("alert").textContent).toBe("Server sibuk.");
  expect(visited()).toBe("/dashboard");

  api["POST /auth/logout"] = () => new Response(null, { status: 204 });
  fireEvent.click(again);
  await waitFor(() => expect(visited()).toBe("/"));
});
