/** A failed call to GitHub or WakaTime. */
export class UpstreamError extends Error {
  constructor(
    service: string,
    readonly status: number,
    detail = "",
  ) {
    super(`${service} responded with ${status} ${detail}`.trim());
  }
}

export const fetchJson = async <T>(service: string, url: string, init: RequestInit) => {
  const response = await fetch(url, {
    ...init,
    headers: { Accept: "application/json", "User-Agent": "commate", ...init.headers },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new UpstreamError(service, response.status);
  return (await response.json()) as T;
};
