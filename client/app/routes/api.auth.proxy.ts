import type { Route } from "./+types/api.auth.proxy";
import { forwardAuthRequest } from "~/lib/auth-proxy.server";

export function loader({ request }: Route.LoaderArgs) {
  return forwardAuthRequest(request);
}

export function action({ request }: Route.ActionArgs) {
  return forwardAuthRequest(request);
}

export function headers({
  actionHeaders,
  loaderHeaders,
  parentHeaders,
}: Route.HeadersArgs) {
  const headers = new Headers(parentHeaders);
  for (const source of [loaderHeaders, actionHeaders]) {
    for (const [name, value] of source) {
      if (name.toLowerCase() !== "set-cookie") {
        headers.set(name, value);
      }
    }
  }

  headers.delete("set-cookie");
  for (const cookie of [
    ...parentHeaders.getSetCookie(),
    ...loaderHeaders.getSetCookie(),
    ...actionHeaders.getSetCookie(),
  ]) {
    headers.append("set-cookie", cookie);
  }
  headers.set("cache-control", "no-store");

  return headers;
}
