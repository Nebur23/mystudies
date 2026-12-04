import { useState } from "react";
import { BookOpen, MessageSquare } from "lucide-react";
import { CourseNotes } from "~/components/courses/CourseNotes";
import { LessonList } from "~/components/courses/LessonList";
import type { CourseModule, CourseProgressMap } from "~/types/course";

type CourseMaterialsPanelProps = {
  modules: CourseModule[];
  progressMap: CourseProgressMap;
  activeLessonId: string | null;
  activeLessonTitle: string;
  userId: string;
  onSelectLesson: (lessonId: string) => void;
};

export function CourseMaterialsPanel({
  modules,
  progressMap,
  activeLessonId,
  activeLessonTitle,
  userId,
  onSelectLesson,
}: CourseMaterialsPanelProps) {
  const [activeTab, setActiveTab] = useState<"lessons" | "notes">("lessons");

  return (
    <section aria-label="Course materials" className="min-w-0 lg:sticky lg:top-4">
      <div className="course-detail-materials-card overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="course-detail-tabs flex border-b border-border p-1.5" aria-label="Course materials">
          {(["lessons", "notes"] as const).map((tab) => {
            const selected = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveTab(tab)}
                className={`course-detail-tab flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  selected
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {tab === "lessons"
                  ? <BookOpen size={16} aria-hidden="true" />
                  : <MessageSquare size={16} aria-hidden="true" />}
                {tab === "lessons" ? "Course content" : "My notes"}
              </button>
            );
          })}
        </div>
        <div className="course-detail-materials-content max-h-[70vh] overflow-y-auto p-3 sm:p-4">
          {activeTab === "lessons" ? (
            modules.length > 0 ? (
              <LessonList
                modules={modules}
                progressMap={progressMap}
                activeLessonId={activeLessonId}
                onSelectLesson={onSelectLesson}
              />
            ) : (
              <div className="px-4 py-10 text-center">
                <BookOpen size={22} aria-hidden="true" className="mx-auto text-muted-foreground" />
                <p className="mt-3 text-sm font-medium text-foreground">Course content is coming soon</p>
                <p className="mt-1 text-xs text-muted-foreground">There are no modules available yet.</p>
              </div>
            )
          ) : (
            <CourseNotes
              lessonId={activeLessonId ?? ""}
              lessonTitle={activeLessonTitle}
              userId={userId}
            />
          )}
        </div>
      </div>
    </section>
  );
}
