import type { Route } from "./+types/posthog.ingest";
import { forwardPostHogRequest } from "~/lib/posthog-proxy.server";

export function loader({ request }: Route.LoaderArgs) {
  return forwardPostHogRequest(request);
}

export function action({ request }: Route.ActionArgs) {
  return forwardPostHogRequest(request);
}

export function headers() {
  return { "Cache-Control": "no-store" };
}
