import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  route("ingest/*", "routes/posthog.ingest.ts"),
  route("api/auth/*", "routes/api.auth.proxy.ts"),
  route("api/quiz/answer", "routes/api.quiz.answer.ts"),
  route("api/quiz/submit", "routes/api.quiz.submit.ts"),
  route("api/practice/figures", "routes/api.practice.figures.ts"),
  route("api/uploadthing", "routes/api.uploadthing.ts"),
  route("api/profile/:username", "routes/api.profile.$username.ts"),
  route("/api/profile/update", "routes/api.profile.update.ts"),
  route("/api/connections/action", "routes/api.connections.action.ts"),
  route("/api/connections/mutual/:username", "routes/api.connections.mutual.$username.ts"),
  route("/api/connections/status/:username", "routes/api.connections.status.$username.ts"),
  route("api/feed/stream", "routes/api.feed.stream.ts"),
  route("api/feed/create", "routes/api.feed.create.ts"),
  route("api/feed/engagement", "routes/api.feed.engagement.ts"),
  route("api/admin/reports", "routes/api.admin.reports.action.ts"),
  route("api/reports", "routes/api.report.ts"),
  route("api/notifications/stream", "routes/api.notifications.stream.ts"),
  route("api/notifications/index", "routes/api.notifications.index.ts"),
  route("api/courses/progress", "routes/api.courses.progress.ts"),
  route("api/library/analytics", "routes/api.library.analytics.ts"),
  route("api/library/download", "routes/api.library.download.ts"),
  route("api/library/proxy/:fileKey", "routes/api.library.proxy.$fileKey.ts"),


  layout("routes/appLayout.tsx", [
    index("routes/home/home.tsx"),
    route("onboarding/profile", "routes/profile/onboarding.profile.tsx"),

    route("discover", "routes/profile/discover.tsx"),
    route("connections", "routes/connections.tsx"),
    route("feed", "routes/feed.tsx"),
    route("privacy-policy", "routes/privacy-policy.tsx"),
    route("data-deletion", "routes/data-deletion.tsx"),
    route("request-reset-password", "routes/auth/request-reset-password.tsx"),
    route("reset-password", "routes/auth/reset-password.tsx"),

    route("offline", "./routes/offline.tsx"),

    // layout("routes/profile/ProfileLayout.tsx", [
    route("profile/me", "routes/profile/profile.tsx"),
    route("profile/settings", "routes/profile/settings.tsx"),

    // ])
  ]),

  layout("routes/students/layout.tsx", [

    route("students", "routes/students/dashboard.tsx"),
    route("library", "routes/students/library.tsx"),
    route("library/:slug/view", "routes/students/library.$slug.view.tsx"),
    route("library/:slug", "routes/students/library.$slug.tsx"),

    route("courses", "routes/courses/courses.tsx"),
    route("courses/:slug", "routes/courses/courses.$slug.tsx"),

    route("practice", "routes/practice/practice.tsx"),
    route("profile/:username", "routes/profile/profile.username.tsx"),
    route("leaderboard", "routes/leaderboard.tsx"),
    route("practice/:paperId", "routes/practice/practice.$paperId.tsx"),
  ]),

  //route("dashboard", "routes/dashboard/dashboard.tsx"),

  layout("routes/admin/layout.tsx", [
    route("/admin", "routes/admin/dashboard.tsx"),
    route("admin/reports", "routes/admin/admin.reports.tsx"),
    route("/admin/courses/new", "routes/admin/admin.courses.new.tsx"),
    route("/admin/library/upload", "routes/admin/admin.library.upload.tsx"),
    route("/admin/practice/new", "routes/admin/admin.practice.new.tsx"),
  ]),


  layout("routes/auth/authLayout.tsx", [
    route("sign-in", "routes/auth/signin.tsx"),
    route("sign-up", "routes/auth/signup.tsx"),
  ]),



] satisfies RouteConfig;
