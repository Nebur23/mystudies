import { Outlet, useLocation, useNavigation } from "react-router";
import { Navbar1 } from "~/components/navbar1";
import { db } from "~/db";
import { userNotification } from "../db/schema";
import { and, eq, sql } from "drizzle-orm";
import type { Route } from "./+types/appLayout";
import { useLoaderData } from "react-router";
import { cn } from "~/lib/utils";
import { PwaInstallPrompt } from "~/components/pwa/PwaInstallPrompt";
import { getSafeSession } from "~/lib/auth-client";

const LANDING_NAVIGATION = [
  { title: "Courses", url: "/courses" },
  { title: "Practice", url: "/practice" },
  { title: "Library", url: "/library" },
];

export async function loader({ request }: Route.LoaderArgs) {
  const session = await getSafeSession(request);


  if (!session?.user) {
    return { unreadCount : 0 }
    //    throw redirect(`/sign-in?redirect=${new URL(request.url).pathname}`);
  }

  const [{ unreadCount }] = await db
    .select({ unreadCount: sql<number>`COUNT(*)::int` })
    .from(userNotification)
    .where(and(
      eq(userNotification.userId, session?.user.id as string),
      eq(userNotification.read, false),
    ));

  return { unreadCount, currentUser: session?.user };
}

export default function AppLayout() {
  const { unreadCount, currentUser } = useLoaderData<typeof loader>();
  const navigation = useNavigation();
  const isLandingPage = useLocation().pathname === "/";
  const isNavigating = navigation.state !== "idle";

  return (
    <div>
      <div className={cn(
        "bg-background border-b-2 border-muted/50 px-4 md:px-12",
        isLandingPage && "home-nav-shell",
      )}>
        <Navbar1
          unreadCount={unreadCount}
          currentUser={currentUser}
          className={isLandingPage ? "home-navbar" : undefined}
          menu={isLandingPage ? LANDING_NAVIGATION : undefined}
        />
      </div>
      <div
        className={cn(
          "transition-opacity duration-200",
          isNavigating ? "opacity-60 pointer-events-none" : "opacity-100"
        )}
      >
        <Outlet />
      </div>
      <PwaInstallPrompt />
    </div>
  );
}
