import { useState, useCallback } from "react";
import { useLoaderData, useRevalidator, Link, redirect } from "react-router";
import { usePostHog } from "@posthog/react";
import { ChevronLeft } from "lucide-react";
import { CourseLessonPanel } from "~/components/courses/CourseLessonPanel";
import { CourseMaterialsPanel } from "~/components/courses/CourseMaterialsPanel";
import { CourseProgressHeader } from "~/components/courses/CourseProgressHeader";
import type { Route } from "./+types/courses.$slug";
import type { CourseDetailsResponse, CourseProgressMap } from "~/types/course";
import "./courses.css";

export function headers() {
  return { "Cache-Control": "private, no-store" };
}


export async function loader({ params, request }: Route.LoaderArgs) {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) {
    throw new Error("API_URL must be configured to load course details.");
  }

  const headers = new Headers();
  const cookie = request.headers.get("cookie");
  if (cookie) headers.set("cookie", cookie);

  const response = await fetch(
    new URL(`/courses/by-slug/${encodeURIComponent(params.slug)}`, apiUrl),
    { headers, cache: "no-store" },
  );

  if (response.status === 401) {
    const requestUrl = new URL(request.url);
    const redirectTo = `${requestUrl.pathname}${requestUrl.search}`;
    throw redirect(`/sign-in?redirect=${encodeURIComponent(redirectTo)}`);
  }
  if (response.status === 404) {
    throw new Response("Course not found", { status: 404 });
  }
  if (!response.ok) {
    throw new Response("Unable to load course details", { status: 502 });
  }

  return await response.json() as CourseDetailsResponse;
}

export default function CoursePage() {
  const loaderData = useLoaderData<typeof loader>();
  const revalidator = useRevalidator();
  const posthog = usePostHog();

  // ✅ Local progressMap state — updated optimistically on lesson complete
  //    so checkmarks appear instantly without waiting for revalidation
  const [progressMap, setProgressMap] = useState<CourseProgressMap>(loaderData.progressMap);
  const [completedCount, setCompletedCount] = useState(loaderData.completedCount);

  const [activeLessonId, setActiveLessonId] = useState<string | null>(
    loaderData.nextLessonId ?? loaderData.course.modules[0]?.lessons[0]?.id ?? null
  );
  const { course, totalLessons, currentUserId } = loaderData;

  const progressPercent = totalLessons > 0
    ? Math.round((completedCount / totalLessons) * 100)
    : 0;

  // Find active lesson + module
  const activeModule = course.modules.find((module) =>
    module.lessons.some((lesson) => lesson.id === activeLessonId),
  );
  const activeLesson = activeModule?.lessons.find((lesson) => lesson.id === activeLessonId) ?? null;
  const lessons = course.modules.flatMap((module) => module.lessons);

  const activeProgress = activeLesson ? progressMap[activeLesson.id] : null;
  const activeLessonNumber = activeLesson
    ? lessons.findIndex((lesson) => lesson.id === activeLesson.id) + 1
    : 0;

  // ✅ Called by YouTubePlayer when lesson completes — updates local state
  //    immediately so the checkmark appears, then revalidates in background
  const handleLessonComplete = useCallback((lessonId: string, watchedSeconds: number) => {
    setProgressMap(prev => {
      const wasCompleted = prev[lessonId]?.completed;
      const updated = {
        ...prev,
        [lessonId]: {
          lessonId,
          watchedSeconds,
          completed: true,
          lastWatchedAt: new Date(),
        },
      };
      if (!wasCompleted) {
        setCompletedCount(c => c + 1);
        posthog?.capture("lesson_completed", {
          lesson_id: lessonId,
          course_slug: course.slug,
          course_title: course.title,
          watched_seconds: watchedSeconds,
        });
      }
      return updated;
    });
    // Background revalidation keeps DB and client in sync
    revalidator.revalidate();
  }, [revalidator, posthog, course.slug, course.title]);

  // ✅ Track progress update without triggering full revalidation
  const handleProgressUpdate = useCallback((lessonId: string, watchedSeconds: number) => {
    setProgressMap(prev => ({
      ...prev,
      [lessonId]: {
        ...prev[lessonId],
        lessonId,
        watchedSeconds,
        completed: prev[lessonId]?.completed ?? false,
        lastWatchedAt: new Date(),
      },
    }));
  }, []);

  const handleSelectLesson = (id: string) => {
    posthog?.capture("lesson_selected", {
      lesson_id: id,
      course_slug: course.slug,
      course_title: course.title,
    });
    setActiveLessonId(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="karatu-course-detail min-h-screen pb-12">
      <header className="course-detail-topbar border-b border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              to="/courses"
              className="course-detail-back inline-flex min-h-11 items-center gap-2 rounded-lg pr-3 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <span className="flex size-9 items-center justify-center rounded-full border border-border bg-background">
                <ChevronLeft size={18} aria-hidden="true" />
              </span>
              All courses
            </Link>
            <CourseProgressHeader
              completedCount={completedCount}
              totalLessons={totalLessons}
              progressPercent={progressPercent}
            />
          </div>
        </div>
      </header>

      <main className="course-detail-main mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <section className="course-detail-intro my-6 sm:my-8">
          <div className="course-detail-meta flex flex-wrap items-center gap-2 text-sm font-semibold">
            <span className="course-detail-level rounded-full bg-primary/10 px-3 py-1.5 text-primary">
              {course.level === "alevel" ? "A-Level" : "O-Level"}
            </span>
            <span className="course-detail-subject">{course.subject}</span>
          </div>
          <h1 className="course-detail-title mt-3 max-w-4xl font-semibold tracking-tight text-foreground">
            {course.title}
          </h1>
          {course.description && (
            <p className="course-detail-description mt-2 max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base">
              {course.description}
            </p>
          )}
        </section>

        <div className="course-detail-grid grid items-start gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(320px,0.9fr)]">
          <CourseLessonPanel
            lesson={activeLesson}
            lessonNumber={activeLessonNumber}
            moduleTitle={activeModule?.title}
            progress={activeProgress ?? undefined}
            onComplete={handleLessonComplete}
            onProgress={handleProgressUpdate}
          />
          <CourseMaterialsPanel
            modules={course.modules}
            progressMap={progressMap}
            activeLessonId={activeLessonId}
            activeLessonTitle={activeLesson?.title ?? ""}
            userId={currentUserId}
            onSelectLesson={handleSelectLesson}
          />
        </div>
      </main>
    </div>
  );
}
