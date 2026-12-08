import { eq } from "drizzle-orm";
import { redirect, useLoaderData } from "react-router";
import type { Route } from "./+types/settings";
import { db } from "~/db";
import { studentProfile } from "~/db/schema";
import { requireAuth } from "~/lib/auth-client";
import { calculateProfileCompletion } from "~/utils/profileCompletion";
import { SettingsScreen } from "~/components/profile/settings/settings-screen";

export function headers() {
  return { "Cache-Control": "private, no-store" };
}

export async function loader({ request }: Route.LoaderArgs) {
  const session = await requireAuth(request);
  const profile = await db.query.studentProfile.findFirst({
    where: eq(studentProfile.userId, session.user.id),
    columns: {
      displayName: true,
      username: true,
      bio: true,
      school: true,
      region: true,
      subjects: true,
      level: true,
      avatarUrl: true,
      isPublic: true,
      showStats: true,
      showSubjects: true,
      showBadges: true,
      allowDirectMessages: true,
      allowFriendRequests: true,
    },
  });

  if (!profile) {
    return redirect("/onboarding/profile");
  }

  const { score } = calculateProfileCompletion(profile);

  return {
    user: {
      email: session.user.email,
    },
    profile,
    completion: { score },
  };
}

export default function SettingsRoute() {
  const data = useLoaderData<typeof loader>();

  return <SettingsScreen {...data} />;
}
