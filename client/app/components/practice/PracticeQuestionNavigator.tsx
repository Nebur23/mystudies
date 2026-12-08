import { Button } from "~/components/ui/button";
import { getPageRange, QUESTIONS_PER_PAGE } from "~/utils/practice-paper-authoring";

type PracticeQuestionNavigatorProps = {
  questionCount: number;
  currentPage: number;
  activeQuestionIndex: number;
  editingQuestionIndex: number | null;
  uploadCount: number;
  isLocked: boolean;
  onPageChange: (page: number) => void;
  onQuestionSelect: (questionIndex: number) => void;
};

export function PracticeQuestionNavigator({
  questionCount,
  currentPage,
  activeQuestionIndex,
  editingQuestionIndex,
  uploadCount,
  isLocked,
  onPageChange,
  onQuestionSelect,
}: PracticeQuestionNavigatorProps) {
  const pageCount = Math.ceil(questionCount / QUESTIONS_PER_PAGE);
  const pageRange = getPageRange(currentPage, questionCount);
  const isNavigationDisabled = isLocked || editingQuestionIndex !== null || uploadCount > 0;

  return (
    <nav aria-label="Question navigation" className="rounded-xl border border-border bg-card p-4">
      <div className="h-stack flex-wrap items-center justify-between gap-3">
        <div className="v-stack gap-1">
          <h3 className="text-sm font-semibold text-foreground">Question map</h3>
          <ol className="h-stack flex-wrap gap-1 text-xs text-muted-foreground" aria-label="Question breadcrumb">
            <li>Paper</li>
            <li aria-hidden="true">/</li>
            <li>Page {currentPage} of {pageCount}</li>
            <li aria-hidden="true">/</li>
            <li aria-current="location" className="font-semibold text-foreground" aria-live="polite">
              Question {activeQuestionIndex + 1}
            </li>
          </ol>
        </div>
        <p className="text-xs font-medium text-muted-foreground">
          Showing {pageRange.start + 1}–{pageRange.end} of {questionCount}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" aria-label="Question pages">
        {Array.from({ length: pageCount }, (_, index) => {
          const page = index + 1;
          const range = getPageRange(page, questionCount);
          const isCurrentPage = page === currentPage;

          return (
            <button
              key={page}
              type="button"
              aria-current={isCurrentPage ? "page" : undefined}
              onClick={() => onPageChange(page)}
              disabled={isNavigationDisabled}
              className={`min-h-10 rounded-lg border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 ${
                isCurrentPage
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground hover:bg-muted"
              }`}
            >
              {range.start + 1}–{range.end}
            </button>
          );
        })}
      </div>

      <ol className="mt-3 flex flex-wrap gap-1.5" aria-label="Jump to question">
        {Array.from({ length: questionCount }, (_, index) => (
          <li key={index}>
            <button
              type="button"
              aria-label={`Go to question ${index + 1}`}
              aria-current={index === activeQuestionIndex ? "step" : undefined}
              onClick={() => onQuestionSelect(index)}
              disabled={isNavigationDisabled}
              className={`size-11 rounded-md text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 ${
                index === activeQuestionIndex
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {index + 1}
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={currentPage <= 1 || isNavigationDisabled}
          onClick={() => onPageChange(currentPage - 1)}
        >
          Previous
        </Button>
        <span className="text-xs text-muted-foreground">
          Questions {pageRange.start + 1}–{pageRange.end}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={currentPage >= pageCount || isNavigationDisabled}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
