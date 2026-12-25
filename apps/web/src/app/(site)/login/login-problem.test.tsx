import { expect, test } from "bun:test";
import { render, screen } from "@testing-library/react";
import { visit } from "@/test/browser";
import { LoginProblem } from "./login-problem";

test.each([
  ["denied", "Kamu membatalkan izin"],
  ["failed", "Masuk lewat GitHub gagal"],
  ["session", "sesimu sudah habis"],
  ["unavailable", "belum aktif di server ini"],
])("explains why sign-in stopped: %s", (code, message) => {
  visit(`/login?error=${code}`);
  render(<LoginProblem />);
  expect(screen.getByRole("alert").textContent).toContain(message);
});

test.each(["", "?error=", "?error=lain", "?error=__proto__", "?error=constructor"])(
  "shows nothing for /login%s",
  (query) => {
    visit(`/login${query}`);
    expect(render(<LoginProblem />).container.innerHTML).toBe("");
  },
);
