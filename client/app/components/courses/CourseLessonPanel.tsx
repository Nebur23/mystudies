import { Link } from "react-router";
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  ListChecks,
} from "lucide-react";
import { YouTubePlayer } from "~/components/courses/YouTubePlayer";
import type { CourseLesson, CourseProgressEntry } from "~/types/course";

type CourseLessonPanelProps = {
  lesson: CourseLesson | null;
  lessonNumber: number;
  moduleTitle?: string;
  progress?: CourseProgressEntry;
  onComplete: (lessonId: string, watchedSeconds: number) => void;
  onProgress: (lessonId: string, watchedSeconds: number) => void;
};

export function CourseLessonPanel({
  lesson,
  lessonNumber,
  moduleTitle,
  progress,
  onComplete,
  onProgress,
}: CourseLessonPanelProps) {
  return (
    <section aria-label="Current lesson" className="min-w-0">
      <div className="course-detail-lesson-card overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        {lesson ? (
          <>
            <YouTubePlayer
              key={lesson.id}
              videoId={lesson.youtubeVideoId}
              lessonId={lesson.id}
              initialWatched={progress?.watchedSeconds ?? 0}
              isCompleted={progress?.completed ?? false}
              onComplete={onComplete}
              onProgress={onProgress}
            />
            <div className="course-detail-lesson-copy p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="mb-1 text-xs font-medium text-muted-foreground">
                    Lesson {lessonNumber}{moduleTitle ? ` · ${moduleTitle}` : ""}
                  </p>
                  <h2 className="course-detail-lesson-title text-lg font-semibold leading-snug text-foreground sm:text-xl">
                    {lesson.title}
                  </h2>
                  {lesson.duration != null && lesson.duration > 0 && (
                    <span className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock size={14} aria-hidden="true" />
                      {Math.round(lesson.duration / 60)} min
                    </span>
                  )}
                </div>
                {progress?.completed && (
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-secondary/10 px-2.5 py-1 text-xs font-semibold text-secondary">
                    <CheckCircle2 size={14} aria-hidden="true" />
                    Completed
                  </span>
                )}
              </div>

              {(lesson.resources?.pdfUrl || lesson.resources?.practiceQuizId) && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                  {lesson.resources.pdfUrl && (
                    <a
                      href={lesson.resources.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    >
                      <FileText size={16} aria-hidden="true" />
                      Lesson notes
                      <ArrowUpRight size={14} aria-hidden="true" className="text-muted-foreground" />
                    </a>
                  )}
                  {lesson.resources.practiceQuizId && (
                    <Link
                      to={`/practice/${lesson.resources.practiceQuizId}`}
                      className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    >
                      <ListChecks size={16} aria-hidden="true" />
                      Practice quiz
                    </Link>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="course-detail-empty-lesson flex aspect-video flex-col items-center justify-center px-6 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <BookOpen size={22} aria-hidden="true" />
            </span>
            <h2 className="mt-3 font-semibold text-foreground">No lessons available yet</h2>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              This course doesn’t have any lessons to play yet. Check back later.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
