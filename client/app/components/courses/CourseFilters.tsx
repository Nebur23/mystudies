import { X, Check, SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentFilters: {
    level?: string | null;
    subject?: string | null;
    filter?: string | null;
  };
  availableFilters: {
    levels: string[];
    subjects: string[];
  };
  onApply: (filters: Record<string, string | null>) => void;
}

export function CourseFilters({ isOpen, onClose, currentFilters, availableFilters, onApply }: Props) {
  const [filters, setFilters] = useState(currentFilters);


  useEffect(() => {
    setFilters({
      level: currentFilters.level ?? null,
      subject: currentFilters.subject ?? null,
      filter: currentFilters.filter ?? null,
    });
  }, [currentFilters.filter, currentFilters.level, currentFilters.subject]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleApply = () => {
    onApply(filters);
  };

  const handleClear = () => {
    setFilters({ level: null, subject: null, filter: null });
  };

  if (!isOpen) return null;

  return (
    <div className="course-filter-overlay fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="presentation">
      {/* Backdrop */}
      <button
        type="button"
        className="absolute inset-0 cursor-default bg-black/40 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close filters"
      />

      {/* Sheet */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="course-filter-title"
        aria-describedby="course-filter-description"
        className="course-filter-dialog relative flex max-h-[85vh] w-full max-w-lg flex-col animate-in slide-in-from-bottom rounded-t-2xl bg-card duration-300 sm:rounded-2xl"
      >
        {/* Header */}
        <div className="course-filter-dialog-header flex items-center justify-between border-b border-border p-4 sm:px-6 sm:py-5">
          <div className="flex items-center gap-3">
            <span className="course-filter-icon flex size-11 shrink-0 items-center justify-center rounded-xl">
              <SlidersHorizontal size={19} aria-hidden="true" />
            </span>
            <div>
              <h2 id="course-filter-title" className="font-semibold text-lg text-foreground">Filter courses</h2>
              <p id="course-filter-description" className="mt-0.5 text-xs text-muted-foreground">
                Narrow the catalog by level, subject, or progress.
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close filters" className="course-filter-close rounded-full hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <X size={20} className="text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="course-filter-dialog-body flex-1 overflow-y-auto p-4 sm:p-6">
          {/* Level Filter */}
          <fieldset className="course-filter-section">
            <legend id="course-filter-level-title" className="mb-2 block text-sm font-semibold text-foreground">Exam level</legend>
            <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="course-filter-level-title">
              {[
                { value: "olevel", label: "O-Level" },
                { value: "alevel", label: "A-Level" }
              ].map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  data-selected={filters.level === opt.value}
                  data-filter-level={opt.value}
                  aria-pressed={filters.level === opt.value}
                  onClick={() => setFilters((current) => ({
                    ...current,
                    level: current.level === opt.value ? null : opt.value,
                  }))}
                  className={`course-filter-option course-filter-level rounded-xl border p-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${filters.level === opt.value
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border bg-card text-foreground hover:border-primary/50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    {opt.label}
                    {filters.level === opt.value && <Check size={16} />}
                  </div>
                </button>
              ))}
            </div>
          </fieldset>

          {/* Subject Filter */}
          <fieldset className="course-filter-section">
            <legend id="course-filter-subject-title" className="mb-2 block text-sm font-semibold text-foreground">Subject</legend>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby="course-filter-subject-title">
              {availableFilters.subjects.map(subject => (
                <button
                  key={subject}
                  type="button"
                  data-selected={filters.subject === subject}
                  aria-pressed={filters.subject === subject}
                  onClick={() => setFilters((current) => ({
                    ...current,
                    subject: current.subject === subject ? null : subject,
                  }))}
                  className={`course-filter-option course-filter-subject inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${filters.subject === subject
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-border bg-card text-foreground hover:border-primary/50"
                    }`}
                >
                  {subject}
                  {filters.subject === subject && <Check size={14} aria-hidden="true" />}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Status Filter */}
          <fieldset className="course-filter-section">
            <legend id="course-filter-progress-title" className="mb-2 block text-sm font-semibold text-foreground">My progress</legend>
            <div className="grid grid-cols-3 gap-2" role="group" aria-labelledby="course-filter-progress-title">
              {[
                { value: "all", label: "All" },
                { value: "enrolled", label: "In Progress" },
                { value: "completed", label: "Completed" }
              ].map(opt => (
                <button
                  key={String(opt.value)}
                  type="button"
                  data-selected={filters.filter === opt.value}
                  aria-pressed={filters.filter === opt.value}
                  onClick={() => setFilters((current) => ({
                    ...current,
                    filter: opt.value,
                  }))}
                  className={`course-filter-option course-filter-progress inline-flex items-center justify-center gap-1.5 rounded-lg border p-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${filters.filter === opt.value
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-border bg-card text-foreground hover:border-primary/50"
                    }`}
                >
                  {opt.label}
                  {filters.filter === opt.value && <Check size={14} aria-hidden="true" />}
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        {/* Footer */}
        <div className="course-filter-dialog-footer flex gap-3 border-t border-border bg-muted/40 p-4 sm:rounded-b-2xl sm:px-6">
          <button
            type="button"
            onClick={handleClear}
            className="course-filter-footer-button inline-flex flex-1 items-center justify-center rounded-xl border border-border px-4 font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="course-filter-footer-button inline-flex flex-1 items-center justify-center rounded-xl bg-primary px-4 font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.98]"
          >
            Apply filters
          </button>
        </div>
      </div>
    </div>
  );
}