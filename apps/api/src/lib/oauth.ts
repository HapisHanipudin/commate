import { deleteCookie, setCookie } from "hono/cookie";
import type { AppContext } from "../factory";
import { cookieOptions } from "./session";

type Provider = "github" | "wakatime";

const cookieName = (provider: Provider) => `commate_${provider}_oauth`;

export const callbackUrl = (c: AppContext, provider: Provider) =>
  `${new URL(c.req.url).origin}/api/auth/${provider}/callback`;

/**
 * Starts a round trip that nobody can finish for someone else. The browser keeps a random
 * secret, and the provider gets its hash as the `state`, and as the PKCE challenge.
 */
export const startOAuth = async (c: AppContext, provider: Provider) => {
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
  setCookie(c, cookieName(provider), verifier, { ...cookieOptions(c), maxAge: 600 });
  return hash(verifier);
};

/** The authorization code and its PKCE verifier, or null when this browser did not start this. */
export const finishOAuth = async (c: AppContext, provider: Provider) => {
  const verifier = deleteCookie(c, cookieName(provider), cookieOptions(c));
  const { code, state } = c.req.query();
  return code && verifier && state === (await hash(verifier)) ? { code, verifier } : null;
};

const hash = async (text: string) =>
  base64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))));

const base64url = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64url");
