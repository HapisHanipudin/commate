import type { MatchRequest, MatchResponse, Me } from "@commate/shared";

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://commate-api.hapishanipudin.workers.dev"
    : "http://localhost:8787")
).replace(/\/+$/, "");

/** OAuth starts with a normal link, because the browser has to leave the app. */
export const GITHUB_SIGN_IN = `${API_URL}/api/auth/github`;
export const WAKATIME_CONNECT = `${API_URL}/api/auth/wakatime`;

/** Every failure becomes an Error with a message that is ready to show. */
const request = async <T>(method: string, path: string, body?: MatchRequest): Promise<T> => {
  const response = await fetch(`${API_URL}/api${path}`, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body && JSON.stringify(body),
  }).catch(() => {
    throw new Error("Server Commate tidak bisa dihubungi. Cek koneksimu, lalu coba lagi.");
  });

  if (response.status === 401) {
    window.location.replace("/login?error=session");
    // Nothing left to show here, so callers keep waiting until the page changes.
    return new Promise(() => {});
  }
  if (response.status === 204) return undefined as T;

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message ?? "Server Commate sedang bermasalah. Tunggu sebentar, lalu coba lagi.");
  }
  return data;
};

export const startDemo = () => request<void>("POST", "/auth/demo");
export const logout = () => request<void>("POST", "/auth/logout");
export const disconnectWakatime = () => request<void>("DELETE", "/auth/wakatime");
export const getMe = () => request<Me>("GET", "/profile/me");
export const refreshProfile = () => request<Me>("POST", "/profile/refresh");
export const findMatches = (need: MatchRequest) => request<MatchResponse>("POST", "/match", need);
