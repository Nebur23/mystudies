const HOP_BY_HOP_HEADERS = [
  "connection",
  "content-length",
  "host",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
];

export async function forwardPostHogRequest(request: Request): Promise<Response> {
  const configuredHost =
    process.env.VITE_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";
  const upstreamOrigin = new URL(configuredHost);

  if (
    (upstreamOrigin.protocol !== "https:" &&
      upstreamOrigin.protocol !== "http:") ||
    upstreamOrigin.username ||
    upstreamOrigin.password ||
    upstreamOrigin.pathname !== "/" ||
    upstreamOrigin.search ||
    upstreamOrigin.hash
  ) {
    throw new Error("VITE_PUBLIC_POSTHOG_HOST must be an HTTP(S) origin.");
  }

  const incomingUrl = new URL(request.url);
  const upstreamPath = incomingUrl.pathname.replace(/^\/ingest(?=\/|$)/, "");
  const upstreamUrl = new URL(
    `${upstreamPath}${incomingUrl.search}`,
    upstreamOrigin.origin,
  );

  const requestHeaders = new Headers(request.headers);
  for (const header of HOP_BY_HOP_HEADERS) {
    requestHeaders.delete(header);
  }
  requestHeaders.delete("cookie");
  requestHeaders.delete("authorization");

  const method = request.method.toUpperCase();
  if (!["GET", "HEAD", "POST", "OPTIONS"].includes(method)) {
    return new Response("Method not allowed", {
      status: 405,
      headers: { Allow: "GET, HEAD, POST, OPTIONS" },
    });
  }

  const upstreamResponse = await fetch(upstreamUrl, {
    method,
    headers: requestHeaders,
    body:
      method === "GET" || method === "HEAD"
        ? undefined
        : await request.arrayBuffer(),
    signal: request.signal,
  });

  const responseHeaders = new Headers(upstreamResponse.headers);
  for (const header of HOP_BY_HOP_HEADERS) {
    responseHeaders.delete(header);
  }
  responseHeaders.delete("content-encoding");
  responseHeaders.delete("content-length");
  responseHeaders.delete("set-cookie");
  responseHeaders.set("cache-control", "no-store");

  return new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers: responseHeaders,
  });
}
