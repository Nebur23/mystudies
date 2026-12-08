import { useLoaderData } from "react-router";
import type { Route } from "./+types/admin.practice.new";
import { AdminPracticePaperPage } from "~/components/practice/AdminPracticePaperPage";
import { requireAuth } from "~/lib/auth-client";
import { savePracticePaper } from "~/lib/practice-paper-authoring.server";

export function headers() {
  return { "Cache-Control": "private, no-store" };
}

export async function loader({ request }: Route.LoaderArgs) {
  const session = await requireAuth(request);
  return { userId: session.user.id };
}

export async function action({ request }: Route.ActionArgs) {
  const session = await requireAuth(request);
  return savePracticePaper(request, session.user.id);
}

export default function Component() {
  const { userId } = useLoaderData<typeof loader>();
  return <AdminPracticePaperPage key={userId} userId={userId} />;
}
