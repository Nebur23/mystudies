import { eq } from "drizzle-orm";
import { useLoaderData, Link, redirect } from "react-router";
import {
  ArrowLeft,
  CalendarDays,
  GraduationCap,
  LockKeyhole,
  MapPin,
  School,
  SquarePen,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { ConnectButton } from "~/components/connections/ConnectButton";
import { MutualConnections } from "~/components/connections/MutualConnections";
import { db } from "~/db";
import { studentProfile } from "~/db/schema/social";
import { requireAuth, isProfileOwner } from "~/lib/auth-client";
import { ConnectionStatus } from "~/utils/connection.status";
import type { Route } from "./+types/profile.username";
import "./profile.css";

export function headers() {
  return { "Cache-Control": "private, no-store" };
}

export async function loader({ params, request }: Route.LoaderArgs) {
  const { username } = params;

  if (username === "me") {
    return redirect("/profile/me");
  }

  const profile = await db.query.studentProfile.findFirst({
    where: eq(studentProfile.username, username),
    with: {
      user: {
        columns: {
          id: true,
          name: true,
          email: false,
          image: false,
        },
      },
    },
  });

  if (!profile) {
    return Response.json({ error: "Profile not found" }, { status: 404 });
  }

  const session = await requireAuth(request);
  const isOwner = isProfileOwner(profile, session);
  const connectionStatus = await ConnectionStatus({ params, request });

  if (!profile.isPublic && !isOwner) {
    return {
      id: profile.id,
      username: profile.username,
      displayName: profile.displayName,
      avatarUrl: profile.avatarUrl as string,
      level: profile.level,
      privacy: {
        isPublic: false,
        showStats: false,
        showSubjects: false,
        showBadges: false,
        allowDirectMessages: false,
        allowFriendRequests: false,
      },
      isOwner: false,
      canEdit: false,
      connectionStatus,
      message: "This profile is private",
    };
  }

  return {
    id: profile.id,
    userId: profile.userId,
    username: profile.username,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl as string,
    coverImageUrl: profile.coverImageUrl as string,
    bio: profile.bio as string,
    level: profile.level,
    school: profile.school as string,
    location: profile.location,
    region: profile.region as string,
    subjects: profile.subjects,
    targetExamYear: profile.targetExamYear,
    studyGoals: profile.studyGoals,
    socialLinks: profile.socialLinks,
    joinDate: profile.createdAt.toISOString().split("T")[0],
    lastActiveAt: profile.lastActiveAt?.toISOString(),
    privacy: {
      isPublic: profile.isPublic,
      showStats: profile.showStats,
      showSubjects: profile.showSubjects,
      showBadges: profile.showBadges,
      allowDirectMessages: profile.allowDirectMessages,
      allowFriendRequests: profile.allowFriendRequests,
    },
    isOwner,
    canEdit: isOwner,
    connectionStatus,
  };
}

export default function PublicProfile() {
  const profile = useLoaderData<typeof loader>();

  if (!profile || (!profile.privacy?.isPublic && !profile.isOwner)) {
    return (
      <div className="karatu-profile-empty flex min-h-[70vh] items-center justify-center p-4">
        <Card className="profile-empty-card w-full max-w-md rounded-xl text-center shadow-none">
          <CardHeader className="items-center">
            <div className="profile-empty-icon mb-2 flex size-12 items-center justify-center rounded-full bg-muted">
              <LockKeyhole className="size-5 text-muted-foreground" />
            </div>
            <CardTitle>{profile ? "This profile is private" : "Profile not found"}</CardTitle>
            <CardDescription>
              {profile
                ? "This student has chosen to keep their profile private."
                : "We couldn’t find a profile with that username."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link to="/discover">Discover students</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const joinDate = "joinDate" in profile && profile.joinDate
    ? new Intl.DateTimeFormat("en", { month: "short", year: "numeric" }).format(new Date(profile.joinDate))
    : null;
  const connectionStatus = "connectionStatus" in profile
    ? profile.connectionStatus
    : null;
  const userId = "userId" in profile ? profile.userId : null;

  return (
    <main className="karatu-profile-page min-h-[calc(100vh-3rem)] px-4 py-6 sm:px-6 lg:py-8">
      <div className="profile-content mx-auto flex max-w-6xl flex-col gap-5">
        <Button asChild variant="ghost" size="sm" className="profile-back-link -ml-2">
          <Link to={profile.isOwner ? "/students" : "/discover"}>
            <ArrowLeft />
            {profile.isOwner ? "Back to dashboard" : "Discover students"}
          </Link>
        </Button>

        <Card className="profile-identity-card overflow-hidden rounded-xl py-0 shadow-sm">
          <div className="profile-cover relative h-36 overflow-hidden bg-primary/10 sm:h-52">
            {"coverImageUrl" in profile && profile.coverImageUrl ? (
              <img src={profile.coverImageUrl} alt="" className="size-full object-cover" />
            ) : (
              <>
                <div className="profile-cover-orbit profile-cover-orbit--one" />
                <div className="profile-cover-orbit profile-cover-orbit--two" />
                <div className="profile-cover-sun" />
                <div className="profile-cover-note" aria-hidden="true">
                  <span>{profile.level === "olevel" ? "O-Level" : "A-Level"}</span>
                  <strong>{"targetExamYear" in profile && profile.targetExamYear ? profile.targetExamYear : "GCE"}</strong>
                </div>
              </>
            )}
          </div>

          <CardContent className="profile-identity-content relative px-5 pb-6 sm:px-8 sm:pb-8">
            <div className="profile-identity-row -mt-12 flex flex-col gap-5 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">
              <Avatar className="profile-avatar size-24 border-4 border-background shadow-sm sm:size-28">
                <AvatarImage
                  src={profile.avatarUrl || undefined}
                  alt={profile.displayName}
                />
                <AvatarFallback className="profile-avatar-fallback text-2xl font-semibold">
                  {profile.displayName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>

              <div className="profile-actions flex gap-2 sm:pb-1" role="group" aria-label="Profile actions">
                {profile.canEdit ? (
                  <Button asChild>
                    <Link to="/profile/settings">
                      <SquarePen />
                      Edit profile
                    </Link>
                  </Button>
                ) : connectionStatus && userId ? (
                  <ConnectButton
                    targetUsername={profile.username}
                    isOwner={profile.isOwner}
                    targetUserId={userId}
                    initialStatus={connectionStatus as {
                      status: "none" | "pending" | "accepted" | "blocked" | "rejected";
                      canConnect: boolean;
                      targetUserId: string;
                      direction: "incoming" | "outgoing" | null;
                    }}
                  />
                ) : null}
              </div>
            </div>

            <div className="profile-summary mt-4 space-y-3">
              <div>
                <h1 className="profile-display-name text-2xl font-semibold tracking-tight sm:text-3xl">
                  {profile.displayName}
                </h1>
                <p className="profile-username mt-1 text-sm text-muted-foreground">@{profile.username}</p>
              </div>

              <div className="profile-meta flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="profile-meta-badge profile-meta-level">
                  <GraduationCap />
                  {profile.level === "olevel" ? "O-Level" : "A-Level"}
                </Badge>
                {"school" in profile && profile.school && (
                  <Badge variant="outline" className="profile-meta-badge">
                    <School />
                    {profile.school}
                  </Badge>
                )}
                {"region" in profile && profile.region && (
                  <Badge variant="outline" className="profile-meta-badge capitalize">
                    <MapPin />
                    {profile.region.replaceAll("_", " ")}
                  </Badge>
                )}
                {joinDate && (
                  <Badge variant="outline" className="profile-meta-badge profile-meta-joined">
                    <CalendarDays />
                    Joined {joinDate}
                  </Badge>
                )}
              </div>

              {"bio" in profile && profile.bio && (
                <p className="profile-bio max-w-3xl text-sm leading-6 text-muted-foreground">
                  {profile.bio}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="profile-panels grid items-start gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(260px,0.7fr)]">
          <Card className="profile-panel profile-study-panel rounded-xl shadow-none">
            <CardHeader className="profile-panel-header">
              <CardTitle className="profile-panel-title">Study focus</CardTitle>
              <CardDescription className="profile-panel-description">
                {"targetExamYear" in profile && profile.targetExamYear
                  ? `Preparing for the ${profile.targetExamYear} exam`
                  : "Subjects and goals"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {profile.privacy?.showSubjects &&
              "subjects" in profile &&
              profile.subjects?.length ? (
                <div className="profile-subject-list flex flex-wrap gap-2">
                  {profile.subjects.map((subject: string) => (
                    <Badge key={subject} variant="secondary" className="profile-subject-badge px-2.5 py-1">
                      {subject}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="profile-empty-copy text-sm text-muted-foreground">
                  {profile.isOwner
                    ? "Add your subjects in settings to make your study focus visible here."
                    : "This student hasn’t shared their subjects."}
                </p>
              )}
              {profile.canEdit && (
                <Button asChild variant="outline" size="sm">
                  <Link to="/profile/settings">Update study profile</Link>
                </Button>
              )}
            </CardContent>
          </Card>

          <Card className="profile-panel profile-connections-panel rounded-xl shadow-none">
            <CardHeader className="profile-panel-header">
              <CardTitle className="profile-panel-title">Connections</CardTitle>
              <CardDescription className="profile-panel-description">Students you may know</CardDescription>
            </CardHeader>
            <CardContent className="profile-connections-content space-y-4">
              <MutualConnections targetUsername={profile.username} />
              {!profile.isOwner && (
                <p className="text-xs leading-5 text-muted-foreground">
                  Connect to keep up with each other’s learning journey.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
