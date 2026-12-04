/**
 * PdfReader.tsx
 * Full-featured PDF viewer — mobile-first, zoom-aware, scroll-synced.
 *
 * Features:
 *  - Sticky top toolbar: title, prev/next, page-jump input, zoom controls
 *  - Floating bottom bar: prev/next + live page counter (updates while scrolling)
 *  - Left sidebar (≥lg): thumbnail grid, auto-scrolls to active thumb, click to jump
 *  - Mobile sidebar: slide-up sheet toggled from toolbar
 *  - Zoom: resizes the white page card itself — no orphan whitespace
 *  - Scroll sync: reliable getBoundingClientRect approach (not IntersectionObserver ratios)
 *  - Both top toolbar AND floating bar reflect the active page live while scrolling
 */

import {
  useState,
  useEffect,
  useCallback,
  useRef,
  type KeyboardEvent,
} from "react";
import { Document, Page } from "react-pdf";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Loader2,
  AlertCircle,
  FileText,
  LayoutGrid,
  X,
} from "lucide-react";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

// ---------------------------------------------------------------------------
// Types & helpers
// ---------------------------------------------------------------------------

interface Props {
  fileUrl: string;
  title: string;
}

function toProxyUrl(url: string): string {
  try {
    const key = new URL(url).pathname.split("/").at(-1);
    return key ? `/api/library/proxy/${key}` : url;
  } catch {
    return url;
  }
}

const ZOOM_STEP = 0.25;
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 3;
const THUMB_WIDTH = 116; // px — sidebar thumbnail render width
// Gap (px) reserved around each page card (top+bottom padding in the scroll area)
const PAGE_GAP = 20;
const DEFAULT_PAGE_ASPECT_RATIO = 1 / Math.SQRT2;

interface PageThumbnailProps {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  width: number;
  active: boolean;
  onSelect: () => void;
}

function PageThumbnail({
  pdf,
  pageNumber,
  width,
  active,
  onSelect,
}: PageThumbnailProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);

  useEffect(() => {
    const element = buttonRef.current;
    if (!element) return;

    if (!("IntersectionObserver" in window)) {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setIsNearViewport(entry.isIntersecting),
      { rootMargin: "160px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <button
      ref={buttonRef}
      type="button"
      data-thumb={pageNumber}
      onClick={onSelect}
      aria-label={`Go to page ${pageNumber}`}
      aria-current={active ? "page" : undefined}
      className={`pdf-page-thumbnail group flex w-full flex-col items-center gap-1 rounded-xl p-1.5 transition ${
        active
          ? "bg-primary shadow-sm"
          : "hover:bg-stone-200/60 active:bg-stone-200"
      }`}
    >
      <div
        className={`overflow-hidden rounded-lg border bg-white ${
          active ? "border-primary ring-1 ring-primary" : "border-border"
        }`}
      >
        {isNearViewport ? (
          <Page
            pdf={pdf}
            pageNumber={pageNumber}
            width={width}
            renderTextLayer={false}
            renderAnnotationLayer={false}
          />
        ) : (
          <div
            className="bg-stone-50"
            style={{
              width,
              aspectRatio: String(DEFAULT_PAGE_ASPECT_RATIO),
            }}
          />
        )}
      </div>
      <span
        className={`text-[11px] font-semibold tabular-nums ${
          active ? "text-primary-foreground" : "text-muted-foreground"
        }`}
      >
        {pageNumber}
      </span>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function PdfReader({ fileUrl, title }: Props) {
  // Refs
  const scrollRef = useRef<HTMLDivElement>(null); // the scrollable viewer column
  const containerRef = useRef<HTMLDivElement>(null); // outer wrapper — measured for width
  const sidebarRef = useRef<HTMLDivElement>(null); // desktop sidebar for thumb autoscroll
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]); // one per page

  // State
  const [mounted, setMounted] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [pageCount, setPageCount] = useState(0);
  const [pdfDocument, setPdfDocument] = useState<PDFDocumentProxy | null>(null);
  const [activePage, setActivePage] = useState(1);
  const [inputPage, setInputPage] = useState("1");
  const [zoom, setZoom] = useState(1.0);
  const [containerWidth, setContainerWidth] = useState(0);
  const [renderedPages, setRenderedPages] = useState<Set<number>>(() => new Set());
  const [pageAspectRatios, setPageAspectRatios] = useState<Record<number, number>>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showThumbSheet, setShowThumbSheet] = useState(false); // mobile sheet

  const proxyUrl = toProxyUrl(fileUrl);

  // ------------------------------------------------------------------
  // Hydration guard (react-pdf needs window)
  // ------------------------------------------------------------------
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    const updateDesktopState = () => setIsDesktop(mediaQuery.matches);
    updateDesktopState();
    mediaQuery.addEventListener("change", updateDesktopState);
    return () => mediaQuery.removeEventListener("change", updateDesktopState);
  }, []);

  useEffect(() => {
    setPageCount(0);
    setPdfDocument(null);
    setActivePage(1);
    setInputPage("1");
    setRenderedPages(new Set());
    setPageAspectRatios({});
    setLoadError(null);
  }, [proxyUrl]);

  // ------------------------------------------------------------------
  // Measure the scroll-container width so page cards fit exactly
  // ------------------------------------------------------------------
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(([entry]) => {
      setContainerWidth(entry.contentRect.width);
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // ------------------------------------------------------------------
  // Derive the page render width so the card fits the container exactly.
  // Keep the PDF inset from the viewer edges on both mobile and desktop.
  // The zoom multiplier is applied AFTER fitting the base width.
  // ------------------------------------------------------------------
  const hPad = 48; // total horizontal padding
  // Base width fits 100% of the container at zoom=1; zoom scales from there.
  const basePageWidth = containerWidth > 0 ? Math.max(containerWidth - hPad, 200) : 600;
  // Cap so it doesn't go ultra-wide on huge monitors, but let zoom exceed it
  const pageRenderWidth = Math.min(basePageWidth, 960) * zoom;

  // ------------------------------------------------------------------
  // Track the page crossing a reading line inside the PDF scroll container.
  // ------------------------------------------------------------------
  const updateActivePage = useCallback(() => {
    const container = scrollRef.current;
    if (!container || pageRefs.current.length === 0) return;

    const readingLine =
      container.getBoundingClientRect().top + Math.min(container.clientHeight * 0.3, 240);
    let bestPage = 1;
    let bestDist = Infinity;

    pageRefs.current.forEach((el, i) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const dist =
        readingLine < rect.top
          ? rect.top - readingLine
          : readingLine > rect.bottom
            ? readingLine - rect.bottom
            : 0;
      if (dist < bestDist) {
        bestDist = dist;
        bestPage = i + 1;
      }
    });

    setActivePage((currentPage) =>
      currentPage === bestPage ? currentPage : bestPage,
    );
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateActivePage, { passive: true });
    const resizeObserver = new ResizeObserver(updateActivePage);
    resizeObserver.observe(el);
    updateActivePage();
    return () => {
      el.removeEventListener("scroll", updateActivePage);
      resizeObserver.disconnect();
    };
  }, [pageCount, updateActivePage]);

  useEffect(() => {
    const root = scrollRef.current;
    if (!root || pageCount === 0) return;
    if (!("IntersectionObserver" in window)) {
      setRenderedPages(new Set(Array.from({ length: pageCount }, (_, i) => i + 1)));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        setRenderedPages((currentPages) => {
          const nextPages = new Set(currentPages);
          let changed = false;
          for (const entry of entries) {
            const pageNumber = Number((entry.target as HTMLElement).dataset.page);
            if (!pageNumber) continue;
            if (entry.isIntersecting && !nextPages.has(pageNumber)) {
              nextPages.add(pageNumber);
              changed = true;
            } else if (!entry.isIntersecting && nextPages.delete(pageNumber)) {
              changed = true;
            }
          }
          return changed ? nextPages : currentPages;
        });
      },
      { root, rootMargin: "100% 0px", threshold: 0 },
    );

    pageRefs.current.forEach((element) => {
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, [pageCount]);

  // ------------------------------------------------------------------
  // Sync input and sidebar thumb whenever activePage changes
  // ------------------------------------------------------------------
  useEffect(() => {
    setInputPage(String(activePage));

    // Auto-scroll sidebar thumb into view
    const sidebar = sidebarRef.current;
    if (sidebar) {
      const thumb = sidebar.querySelector<HTMLElement>(`[data-thumb="${activePage}"]`);
      thumb?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [activePage]);

  // ------------------------------------------------------------------
  // Document load callback
  // ------------------------------------------------------------------
  const onLoadSuccess = useCallback((pdf: PDFDocumentProxy) => {
    setPdfDocument(pdf);
    setPageCount(pdf.numPages);
    setActivePage(1);
    setInputPage("1");
    setRenderedPages(new Set());
    pageRefs.current = Array(pdf.numPages).fill(null);
  }, []);

  const onPageLoadSuccess = useCallback(
    (pageNumber: number, page: PDFPageProxy) => {
      const viewport = page.getViewport({ scale: 1 });
      const aspectRatio = viewport.width / viewport.height;
      setPageAspectRatios((current) =>
        current[pageNumber] === aspectRatio
          ? current
          : { ...current, [pageNumber]: aspectRatio },
      );
    },
    [],
  );

  // ------------------------------------------------------------------
  // Navigation helpers
  // ------------------------------------------------------------------
  const scrollToPage = useCallback((target: number) => {
    const el = pageRefs.current[target - 1];
    const container = scrollRef.current;
    if (!el || !container) return;
    // Use offsetTop relative to the scroll container's scrollable content
    container.scrollTo({ top: el.offsetTop - PAGE_GAP, behavior: "smooth" });
    setActivePage(target);
  }, []);

  const goTo = useCallback(
    (raw: string | number) => {
      const n = Math.max(1, Math.min(pageCount, Number(raw) || 1));
      scrollToPage(n);
    },
    [pageCount, scrollToPage]
  );

  const handleJump = useCallback(() => goTo(inputPage), [goTo, inputPage]);

  const handleJumpKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleJump();
  };

  // ------------------------------------------------------------------
  // Zoom helpers
  // ------------------------------------------------------------------
  const adjustZoom = (delta: number) =>
    setZoom((z) => Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, parseFloat((z + delta).toFixed(2)))));

  // ------------------------------------------------------------------
  // Loading / error guards
  // ------------------------------------------------------------------
  if (!mounted) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-3 text-stone-400">
        <Loader2 size={22} className="animate-spin" />
        <span className="text-sm">Preparing reader…</span>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // Shared classes
  // ------------------------------------------------------------------
  const iconBtn =
    "inline-flex select-none items-center justify-center rounded-xl border border-border bg-background text-foreground transition hover:border-primary/30 hover:bg-muted active:scale-95 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------
  return (
    <div className="karatu-pdf-reader flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">

      {/* ════════════════════════════════════════════════════════════
          TOP TOOLBAR
      ════════════════════════════════════════════════════════════ */}
      <div className="flex-none border-b border-border bg-card">
        {/* Row 1: title + thumb toggle (mobile) + zoom */}
        <div className="flex items-center gap-2 px-3 py-2.5 sm:px-4">
          {/* Thumbnail sheet toggle — mobile only */}
          <button
            type="button"
            aria-label="Toggle page list"
            onClick={() => setShowThumbSheet((v) => !v)}
            className={`${iconBtn} h-9 w-9 lg:hidden`}
          >
            <LayoutGrid size={16} />
          </button>

          {/* Title */}
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <FileText size={15} className="hidden shrink-0 text-muted-foreground sm:block" />
            <span className="truncate text-sm font-semibold text-foreground">{title}</span>
          </div>

          {/* Zoom group */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => adjustZoom(-ZOOM_STEP)}
              disabled={zoom <= ZOOM_MIN}
              className={`${iconBtn} h-9 w-9`}
            >
              <ZoomOut size={16} />
            </button>
            <span className="w-12 text-center text-sm font-semibold tabular-nums text-foreground">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => adjustZoom(ZOOM_STEP)}
              disabled={zoom >= ZOOM_MAX}
              className={`${iconBtn} h-9 w-9`}
            >
              <ZoomIn size={16} />
            </button>
          </div>
        </div>

        {/* Row 2: prev / page-jump / next — always visible */}
        <div className="flex items-center gap-2 border-t border-stone-100 px-3 pb-2.5 pt-2 sm:px-4">
          <button
            type="button"
            aria-label="Previous page"
            onClick={() => goTo(activePage - 1)}
            disabled={activePage <= 1}
            className={`${iconBtn} h-9 w-9`}
          >
            <ChevronLeft size={16} />
          </button>

          {/* Page jump input */}
          <div className="flex flex-1 items-center gap-1.5 rounded-xl border border-border bg-background px-2.5 py-1.5">
            <input
              type="text"
              inputMode="numeric"
              value={inputPage}
              onChange={(e) => {
                if (/^[0-9]*$/.test(e.target.value)) setInputPage(e.target.value);
              }}
              onKeyDown={handleJumpKey}
              aria-label="Page number"
              className="min-w-0 flex-1 bg-transparent text-center text-sm font-semibold text-foreground outline-none"
            />
            <span className="shrink-0 text-xs text-muted-foreground">of {pageCount || "—"}</span>
            <button
              type="button"
              onClick={handleJump}
              className="shrink-0 rounded-lg bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 active:scale-95"
            >
              Go
            </button>
          </div>

          <button
            type="button"
            aria-label="Next page"
            onClick={() => goTo(activePage + 1)}
            disabled={activePage >= pageCount}
            className={`${iconBtn} h-9 w-9`}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════
          BODY — sidebar + viewer
      ════════════════════════════════════════════════════════════ */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">

        {/* ── Desktop sidebar ───────────────────────────────────── */}
        {isDesktop && pdfDocument && (
          <aside
            ref={sidebarRef}
            className="hidden w-[152px] flex-none flex-col gap-1.5 overflow-y-auto overscroll-contain border-r border-border bg-muted/40 px-2 py-3 lg:flex"
            aria-label="Page thumbnails"
          >
            {Array.from({ length: pageCount }, (_, i) => {
              const pageNumber = i + 1;
              return (
                <PageThumbnail
                  key={pageNumber}
                  pdf={pdfDocument}
                  pageNumber={pageNumber}
                  width={THUMB_WIDTH}
                  active={pageNumber === activePage}
                  onSelect={() => scrollToPage(pageNumber)}
                />
              );
            })}
          </aside>
        )}

        {/* ── Mobile thumbnail sheet (slide-up overlay) ─────────── */}
        {showThumbSheet && (
          <div className="absolute inset-0 z-20 flex flex-col bg-background lg:hidden">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <p className="text-sm font-semibold text-foreground">Pages</p>
              <button
                type="button"
                aria-label="Close page list"
                onClick={() => setShowThumbSheet(false)}
                className={`${iconBtn} h-9 w-9`}
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain">
              <div className="grid grid-cols-3 gap-3 p-4">
                {pdfDocument && Array.from({ length: pageCount }, (_, i) => {
                  const pageNumber = i + 1;
                  return (
                    <PageThumbnail
                      key={pageNumber}
                      pdf={pdfDocument}
                      pageNumber={pageNumber}
                      width={88}
                      active={pageNumber === activePage}
                      onSelect={() => {
                        scrollToPage(pageNumber);
                        setShowThumbSheet(false);
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── Main scrollable viewer ────────────────────────────── */}
        <div ref={containerRef} className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-muted/70">
          {loadError ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
              <AlertCircle size={36} className="text-muted-foreground" />
              <p className="text-base font-semibold text-foreground">Unable to load PDF</p>
              <p className="text-sm text-muted-foreground">{loadError}</p>
            </div>
          ) : (
            <div
              ref={scrollRef}
              className="min-h-0 flex-1 overflow-auto overscroll-contain"
              // Horizontal padding adapts via inline style so cards fill width at all zoom levels
              style={{ padding: `${PAGE_GAP}px ${hPad / 2}px` }}
            >
              <Document
                key={proxyUrl}
                file={proxyUrl}
                onLoadSuccess={onLoadSuccess}
                onLoadError={(err) => setLoadError(String(err))}
                loading={
                  <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
                    <Loader2 size={28} className="animate-spin text-stone-400" />
                    <p className="text-sm text-stone-400">Loading PDF…</p>
                  </div>
                }
                error={
                  <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
                    <AlertCircle size={32} className="text-stone-400" />
                    <p className="text-sm font-semibold text-stone-900">Preview unavailable</p>
                  </div>
                }
              >
                {Array.from({ length: pageCount }, (_, i) => {
                  const n = i + 1;
                  const aspectRatio = pageAspectRatios[n] ?? DEFAULT_PAGE_ASPECT_RATIO;
                  return (
                    <div
                      key={n}
                      ref={(node) => { pageRefs.current[i] = node; }}
                      data-page={n}
                      // The card wraps tightly around the page content.
                      // mx-auto centres it; width is driven by pageRenderWidth.
                      className="mx-auto mb-5 overflow-hidden rounded-xl bg-white shadow"
                      style={{ width: pageRenderWidth }}
                    >
                      {/* Page header strip */}
                      <div className="flex items-center justify-between border-b border-stone-100 px-4 py-2 text-[11px] text-stone-400">
                        <span className="max-w-[60%] truncate font-medium">{title}</span>
                        <span className="tabular-nums">
                          {n} / {pageCount}
                        </span>
                      </div>

                      {/* react-pdf Page — rendered at exact card width, no extra padding */}
                      {renderedPages.has(n) ? (
                        <Page
                          pageNumber={n}
                          width={pageRenderWidth}
                          renderTextLayer
                          renderAnnotationLayer={false}
                          onLoadSuccess={(page) => onPageLoadSuccess(n, page)}
                        />
                      ) : (
                        <div
                          className="flex items-center justify-center bg-stone-50"
                          style={{
                            width: pageRenderWidth,
                            aspectRatio: String(aspectRatio),
                          }}
                        >
                          <FileText size={18} className="text-stone-300" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </Document>
            </div>
          )}

          {/* ── Floating bottom bar ────────────────────────────── */}
          {pageCount > 0 && (
            <div
              className="absolute bottom-4 left-1/2 z-10 -translate-x-1/2 pointer-events-none"
              aria-live="polite"
              aria-atomic="true"
            >
              <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-border/80 bg-background/95 px-3 py-2 shadow-lg backdrop-blur-md">
                <button
                  type="button"
                  aria-label="Previous page"
                  onClick={() => goTo(activePage - 1)}
                  disabled={activePage <= 1}
                  className={`${iconBtn} h-9 w-9 border-0 hover:bg-muted`}
                >
                  <ChevronLeft size={16} />
                </button>

                {/* Progress bar + label */}
                <div className="flex flex-col items-center gap-1 px-1">
                  <span className="text-sm font-semibold tabular-nums text-stone-700">
                    {activePage} <span className="font-normal text-muted-foreground">/</span> {pageCount}
                  </span>
                  <div className="h-1 w-28 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-200"
                      style={{ width: `${(activePage / pageCount) * 100}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  aria-label="Next page"
                  onClick={() => goTo(activePage + 1)}
                  disabled={activePage >= pageCount}
                  className={`${iconBtn} h-9 w-9 border-0 hover:bg-stone-100`}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}