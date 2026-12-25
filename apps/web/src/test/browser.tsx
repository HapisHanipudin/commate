/*
 * A page for component tests: a DOM, an address that links and forms change, and an API whose
 * answers each test writes itself. `bunfig.toml` loads this before every test file.
 */
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { afterEach, mock } from "bun:test";
import { useSyncExternalStore } from "react";

GlobalRegistrator.register({ url: "http://localhost:3000/" });
// happy-dom has no popovers.
HTMLElement.prototype.togglePopover ??= () => false;
const { cleanup } = await import("@testing-library/react");

let address = new URL(location.href);
const listeners = new Set<() => void>();
const useAddress = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => address,
  );

export const visit = (path: string) => {
  address = new URL(path, address);
  for (const listener of listeners) listener();
};
export const visited = () => address.pathname + address.search;

const router = { push: visit, replace: visit };
await mock.module("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => useAddress().pathname,
  useSearchParams: () => useAddress().searchParams,
}));

type LinkProps = React.ComponentProps<"a"> & { href: string; scroll?: boolean };
await mock.module("next/link", () => ({
  default: ({ scroll, ...props }: LinkProps) => (
    <a
      {...props}
      onClick={(event) => {
        event.preventDefault();
        visit(props.href);
      }}
    />
  ),
}));

type FormProps = React.ComponentProps<"form"> & { action: string; scroll?: boolean };
await mock.module("next/form", () => ({
  default: ({ scroll, action, onSubmit, ...props }: FormProps) => (
    <form
      {...props}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.(event);
        const fields = [...new FormData(event.currentTarget)] as [string, string][];
        visit(`${action}?${new URLSearchParams(fields)}`);
      }}
    />
  ),
}));

/** What the API answers, by method and path: `api["GET /profile/me"] = () => reply(me)`. */
export let api: Record<string, (body: unknown) => Response | Promise<Response>> = {};
export const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

globalThis.fetch = (async (url: string, { method, body }: { method: string; body?: string }) => {
  const request = `${method} ${new URL(url).pathname.replace(/^\/api/, "")}`;
  if (!api[request]) throw new Error(`No answer for ${request}`);
  return api[request](body && JSON.parse(body));
}) as typeof fetch;

afterEach(() => {
  cleanup();
  api = {};
  visit("/");
});
