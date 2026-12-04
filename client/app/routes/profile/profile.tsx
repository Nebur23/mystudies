import { eq } from "drizzle-orm";
import { redirect } from "react-router";
import { db } from "~/db";
import { studentProfile } from "~/db/schema";
import { requireAuth } from "~/lib/auth-client";
import type { Route } from "./+types/profile";

export async function loader({ request }: Route.LoaderArgs) {

  const session = await requireAuth(request);

  // Fetch user's profile
  const profile = await db.query.studentProfile.findFirst({
    where: eq(studentProfile.userId, session.user.id),
  });

  // If no profile exists yet, redirect to onboarding
  if (!profile) {
    return redirect("/onboarding/profile");
  }

  return redirect(`/profile/${profile.username}`);

}

export default function MyProfile() {

  return null

}


