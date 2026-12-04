import { CheckCircle2 } from "lucide-react";

type CourseProgressHeaderProps = {
  completedCount: number;
  totalLessons: number;
  progressPercent: number;
};

export function CourseProgressHeader({
  completedCount,
  totalLessons,
  progressPercent,
}: CourseProgressHeaderProps) {
  return (
    <div className="course-detail-progress flex min-w-52 flex-1 items-center gap-3 sm:max-w-sm">
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
          <span className="font-medium text-muted-foreground">Course progress</span>
          <span className="course-detail-progress-label font-semibold tabular-nums text-foreground">
            {completedCount}/{totalLessons} lessons · {progressPercent}%
          </span>
        </div>
        <div
          className="course-detail-progress-track h-2 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Course progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercent}
        >
          <div
            className="course-detail-progress-fill h-full rounded-full bg-secondary transition-[width] duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
      {progressPercent === 100 && (
        <CheckCircle2 size={20} aria-label="Course completed" className="shrink-0 text-secondary" />
      )}
    </div>
  );
}
