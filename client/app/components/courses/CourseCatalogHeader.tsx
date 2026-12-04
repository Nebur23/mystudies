import { Search, SlidersHorizontal } from "lucide-react";

const progressFilters = [
  { label: "All courses", value: "all" },
  { label: "In progress", value: "enrolled" },
  { label: "Completed", value: "completed" },
];

type CourseCatalogHeaderProps = {
  search: string;
  selectedFilter: string;
  onSearchChange: (value: string) => void;
  onFilterChange: (value: string) => void;
  onOpenFilters: () => void;
};

export function CourseCatalogHeader({
  search,
  selectedFilter,
  onSearchChange,
  onFilterChange,
  onOpenFilters,
}: CourseCatalogHeaderProps) {
  return (
    <header className="course-catalog-toolbar sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/85">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <label htmlFor="course-search" className="sr-only">Search courses</label>
        <div className="relative">
          <Search
            size={18}
            aria-hidden="true"
            className="course-catalog-search-icon absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            id="course-search"
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search by subject or course"
            className="course-catalog-search w-full rounded-xl border border-border bg-card py-3 pl-11 pr-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
        </div>

        <div className="course-catalog-filter-row mt-3 flex items-center gap-2 overflow-x-auto pb-1">
          {progressFilters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={selectedFilter === filter.value}
              onClick={() => onFilterChange(filter.value)}
              className={`course-catalog-filter shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                selectedFilter === filter.value
                  ? "course-catalog-filter--active border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {filter.label}
            </button>
          ))}

          <button
            type="button"
            onClick={onOpenFilters}
            className="course-catalog-open-filters ml-auto flex shrink-0 items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <SlidersHorizontal size={14} aria-hidden="true" />
            Filters
          </button>
        </div>
      </div>
    </header>
  );
}
