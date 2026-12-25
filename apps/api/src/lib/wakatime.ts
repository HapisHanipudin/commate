import type { Env } from "../env";
import { UpstreamError, fetchJson } from "./upstream";

/** False when this server has no WakaTime OAuth app. */
export const hasWakatime = (env: Env) =>
  Boolean(env.WAKATIME_CLIENT_ID && env.WAKATIME_CLIENT_SECRET);

export const wakatimeAuthorizeUrl = (env: Env, redirectUri: string, state: string) =>
  `https://wakatime.com/oauth/authorize?${new URLSearchParams({
    client_id: env.WAKATIME_CLIENT_ID ?? "",
    response_type: "code",
    redirect_uri: redirectUri,
    scope: "read_stats.languages",
    state,
  })}`;

export const exchangeWakatimeCode = async (env: Env, code: string, redirectUri: string) => {
  const { access_token } = await post<{ access_token?: string }>("token", env, {
    grant_type: "authorization_code",
    redirect_uri: redirectUri,
    code,
  });
  if (!access_token) throw new UpstreamError("WakaTime", 502, "without a token");
  return access_token;
};

export const revokeWakatimeToken = (env: Env, token: string) => post("revoke", env, { token });

/** Hours per language in the last 30 days, null while WakaTime is still counting. */
export const fetchWakatimeHours = async (token: string) => {
  const { data } = await fetchJson<{
    data?: { languages?: { name: string; total_seconds: number }[] };
  }>("WakaTime", "https://api.wakatime.com/api/v1/users/current/stats/last_30_days", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!data?.languages) return null;
  return Object.fromEntries(
    data.languages.map(({ name, total_seconds }) => [name, total_seconds / 3600]),
  );
};

const post = <T>(path: string, env: Env, fields: Record<string, string>) =>
  fetchJson<T>("WakaTime", `https://wakatime.com/oauth/${path}`, {
    method: "POST",
    body: new URLSearchParams({
      client_id: env.WAKATIME_CLIENT_ID ?? "",
      client_secret: env.WAKATIME_CLIENT_SECRET ?? "",
      ...fields,
    }),
  });
