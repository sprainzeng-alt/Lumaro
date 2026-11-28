/** Match the browser's Origin to the HTTP Host. Next can normalize req.url to localhost. */
export function sameOrigin(request: Request, loopback = false): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;
  try {
    const url = new URL(origin);
    return (
      url.origin === origin &&
      ["http:", "https:"].includes(url.protocol) &&
      url.host === host &&
      (!loopback || ["127.0.0.1", "localhost"].includes(url.hostname))
    );
  } catch {
    return false;
  }
}
