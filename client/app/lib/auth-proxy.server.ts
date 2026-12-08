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

export async function forwardAuthRequest(request: Request): Promise<Response> {
 
  const authBaseURL =
    process.env.BETTER_AUTH_URL || process.env.VITE_BETTER_AUTH_URL;

  if (!authBaseURL) {
    throw new Error(
      "BETTER_AUTH_URL or VITE_BETTER_AUTH_URL must be set for the auth proxy.",
    );
  }

  const upstreamOrigin = new URL(authBaseURL);
  if (upstreamOrigin.protocol !== "http:" && upstreamOrigin.protocol !== "https:") {
    throw new Error("The auth proxy URL must use HTTP or HTTPS.");
  }

  const incomingURL = new URL(request.url);
  const upstreamURL = new URL(
    `${incomingURL.pathname}${incomingURL.search}`,
    upstreamOrigin.origin,
  );


  const requestHeaders = new Headers(request.headers);

  for (const header of HOP_BY_HOP_HEADERS) {
    requestHeaders.delete(header);
  }

  const method = request.method.toUpperCase();
  const upstreamResponse = await fetch(upstreamURL, {
    method,
    headers: requestHeaders,
    body:
      method === "GET" || method === "HEAD"
        ? undefined
        : await request.arrayBuffer(),
    redirect: "manual",
  });

  const responseHeaders = new Headers(upstreamResponse.headers);
  for (const header of HOP_BY_HOP_HEADERS) {
    responseHeaders.delete(header);
  }
  responseHeaders.delete("content-encoding");
  responseHeaders.delete("content-length");
  responseHeaders.delete("set-cookie");
  responseHeaders.set("cache-control", "no-store");

  for (const cookie of upstreamResponse.headers.getSetCookie()) {
    responseHeaders.append("set-cookie", cookie);
  }

  return new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers: responseHeaders,
  });
}
