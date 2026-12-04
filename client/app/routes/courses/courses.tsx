import { useState, useEffect } from "react";
import { useLoaderData, useSearchParams, useNavigation, useNavigationType } from "react-router";
import { CourseCatalogHeader } from "~/components/courses/CourseCatalogHeader";
import { CourseCatalogResults } from "~/components/courses/CourseCatalogResults";
import type { Route } from "./+types/courses";
import { CourseFilters } from "~/components/courses/CourseFilters";
import { getSearchedCourses, currentUserProgressPerCourse } from "~/utils/courses";
import { db } from "~/db";
import { course } from "~/db/schema/courses";
import { eq } from "drizzle-orm";
import { requireAuth } from "~/lib/auth-client";
import "./courses.css";

export function headers() {
  return { "Cache-Control": "private, no-store" };
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);

  const search = url.searchParams.get("q")?.toLowerCase()?.trim() || "";
  const level = url.searchParams.get("level") || "";
  const subject = url.searchParams.get("subject") || "";
  const filter = url.searchParams.get("filter") || "all";
  const session = await requireAuth(request);
  const courses = await getSearchedCourses(search, level, subject);
  const progressByCourse = await currentUserProgressPerCourse(courses, session);
  const courseProgressMap = Object.fromEntries(progressByCourse);

  const publishedCourses = await db
    .select({ level: course.level, subject: course.subject })
    .from(course)
    .where(eq(course.isPublished, true));

  const availableFilters = {
    levels: [...new Set(publishedCourses.map(c => c.level))].sort(),
    subjects: [...new Set(publishedCourses.map(c => c.subject))].sort(),
  };

  const inProgressCount = courses.filter(c => {
    const progress = courseProgressMap[c.id];
    return progress && progress.total > 0 && progress.completed > 0 && progress.completed < progress.total;
  }).length;

  const completedCount = courses.filter(c => {
    const progress = courseProgressMap[c.id];
    return progress && progress.total > 0 && progress.completed === progress.total;
  }).length;

  // Apply client-side progress filters after capturing the full result summary.
  let filteredCourses = courses;
  if (filter === "enrolled") {
    filteredCourses = courses.filter(c => {
      const p = courseProgressMap[c.id];
      return p && p.total > 0 && p.completed > 0 && p.completed < p.total;
    });
  } else if (filter === "completed") {
    filteredCourses = courses.filter(c => {
      const p = courseProgressMap[c.id];
      return p && p.total > 0 && p.completed === p.total;
    });
  }

  return {
    courses: filteredCourses,
    progressMap: courseProgressMap,
    availableFilters,
    courseStats: {
      inProgress: inProgressCount,
      completed: completedCount,
    },
    currentFilters: { search, level, subject, filter },
  };
}

export default function CoursesPage() {
  const { courses, progressMap, availableFilters, courseStats, currentFilters } = useLoaderData<typeof loader>();
  const [, setSearchParams] = useSearchParams();
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(currentFilters.search || "");
  const navigation = useNavigation();
  const navigationType = useNavigationType();

  const currentLoadedFilter = currentFilters.filter || "all";
  const navigationSearchParams = navigation.location
    ? new URLSearchParams(navigation.location.search)
    : null;
  const nextFilter = navigationSearchParams
    ? navigationSearchParams.get("filter") || "all"
    : currentLoadedFilter;
  const selectedFilter = navigation.state === "idle" ? currentLoadedFilter : nextFilter;

  const isSwitchingFilter =
    navigation.state !== "idle" &&
    nextFilter !== currentLoadedFilter;

  const [showShimmer, setShowShimmer] = useState(false);
  const isPending = showShimmer;
  useEffect(() => {
    let timer: NodeJS.Timeout;

    if (isSwitchingFilter) {
      timer = setTimeout(() => {
        setShowShimmer(true);
      }, 120);
    } else {
      requestAnimationFrame(() => {
        setShowShimmer(false);
      });
    }

    return () => {
      clearTimeout(timer);
    };
  }, [isSwitchingFilter, currentLoadedFilter]);

  useEffect(() => {
    if (navigationType === "POP") {
      setLocalSearch(currentFilters.search);
    }
  }, [currentFilters.search, navigationType]);

  useEffect(() => {
    const search = localSearch.toLowerCase().trim();
    if (search === currentFilters.search) return;

    const timer = setTimeout(() => {
      setSearchParams((prev) => {
        const params = new URLSearchParams(prev);
        if (search) params.set("q", search);
        else params.delete("q");
        return params;
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [currentFilters.search, localSearch, setSearchParams]);

  const handleFilterChange = (value: string) => {
    setSearchParams(prev => {
      const params = new URLSearchParams(prev);
      params.set("filter", value);
      return params;
    });
  };

  const handleApplyFilters = (filters: Record<string, string | null>) => {
    setSearchParams((prev) => {
      const params = new URLSearchParams(prev);
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.set(key, value);
        else params.delete(key);
      });
      return params;
    });
    setIsFilterOpen(false);
  };

  const clearAllFilters = () => {
    setSearchParams(new URLSearchParams());
    setLocalSearch("");
  };

  return (
    <div className="karatu-course-catalog min-h-screen w-full pb-20">
      <CourseCatalogHeader
        search={localSearch}
        selectedFilter={selectedFilter}
        onSearchChange={setLocalSearch}
        onFilterChange={handleFilterChange}
        onOpenFilters={() => setIsFilterOpen(true)}
      />
      <CourseCatalogResults
        courses={courses}
        progressMap={progressMap}
        inProgressCount={courseStats.inProgress}
        completedCount={courseStats.completed}
        isPending={isPending}
        onClearFilters={clearAllFilters}
      />
      <CourseFilters
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        currentFilters={{
          level: currentFilters.level,
          subject: currentFilters.subject,
          filter: currentFilters.filter,
        }}
        availableFilters={availableFilters}
        onApply={handleApplyFilters}
      />
    </div>
  );
}
