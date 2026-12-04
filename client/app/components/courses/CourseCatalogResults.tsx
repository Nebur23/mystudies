import { BookOpen, Clock, Trophy } from "lucide-react";
import { CourseCard } from "~/components/courses/CourseCard";
import { CourseCardSkeleton } from "~/components/courses/CourseCardSkeleton";
import { StudyIllustration } from "~/components/StudyIllustration";
import type { Course } from "~/types/course";

type CourseProgressSummary = {
  completed: number;
  total: number;
};

type CourseCatalogResultsProps = {
  courses: Course[];
  progressMap: Record<string, CourseProgressSummary>;
  inProgressCount: number;
  completedCount: number;
  isPending: boolean;
  onClearFilters: () => void;
};

export function CourseCatalogResults({
  courses,
  progressMap,
  inProgressCount,
  completedCount,
  isPending,
  onClearFilters,
}: CourseCatalogResultsProps) {
  return (
    <main className="course-catalog-main mx-auto max-w-7xl px-4 pb-12 pt-7 sm:px-6 sm:pt-9 lg:px-8">
      <section className="course-catalog-overview mb-8">
        <div className="course-catalog-hero">
          <div className="course-catalog-hero-copy">
            <p className="course-catalog-kicker">Made for your GCE journey</p>
            <h1>Find your next lesson</h1>
            <p>
              Explore courses by subject and exam level, then keep moving toward your goals.
            </p>
          </div>
          <div className="course-catalog-hero-art" aria-hidden="true">
            <StudyIllustration className="course-catalog-illustration" />
          </div>
        </div>
        <div
          className="course-catalog-stats flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground"
          aria-live="polite"
          aria-atomic="true"
        >
          {isPending ? (
            <span className="course-catalog-updating">Updating course results…</span>
          ) : (
            <>
              <span className="inline-flex items-center gap-2">
                <BookOpen size={16} aria-hidden="true" className="text-primary" />
                <strong className="font-semibold text-foreground">{courses.length}</strong> results
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock size={16} aria-hidden="true" className="text-primary" />
                <strong className="font-semibold text-foreground">{inProgressCount}</strong> in progress
              </span>
              <span className="inline-flex items-center gap-2">
                <Trophy size={16} aria-hidden="true" className="text-primary" />
                <strong className="font-semibold text-foreground">{completedCount}</strong> completed
              </span>
            </>
          )}
        </div>
      </section>

      {courses.length === 0 ? (
        <section className="course-catalog-empty flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <BookOpen size={22} aria-hidden="true" />
          </span>
          <h2 className="font-semibold text-foreground">No courses found</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Try a different search or remove some filters to see more courses.
          </p>
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-5 rounded-lg px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Clear all filters
          </button>
        </section>
      ) : (
        <section aria-label="Available courses" aria-busy={isPending}>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {isPending
              ? Array.from({ length: 6 }, (_, index) => <CourseCardSkeleton key={index} />)
              : courses.map((course) => (
                  <CourseCard
                    key={course.id}
                    course={{
                      ...course,
                      description: course.description ?? "",
                      thumbnailUrl: course.thumbnailUrl ?? undefined,
                    }}
                    progress={progressMap[course.id]}
                  />
                ))}
          </div>
        </section>
      )}
    </main>
  );
}
