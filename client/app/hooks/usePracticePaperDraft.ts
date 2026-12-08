import { useCallback, useEffect, useRef, useState } from "react";
import { deleteUnattachedPracticeFigures } from "~/utils/practice-figure-cleanup";
import { getUploadedFigureKeys } from "~/utils/practice-paper-authoring";

export type PracticePaperDraft = {
  jsonText: string;
  fileName: string | null;
  level: "olevel" | "alevel";
  subject: string;
  year: string;
  paperNumber: string;
  publishImmediately: boolean;
  editingQuestionIndex: number | null;
  questionEditText: string;
  uploadedFileKeys: string[];
};

const DRAFT_VERSION = 1;
const INITIAL_DRAFT: PracticePaperDraft = {
  jsonText: "",
  fileName: null,
  level: "alevel",
  subject: "",
  year: "",
  paperNumber: "1",
  publishImmediately: false,
  editingQuestionIndex: null,
  questionEditText: "",
  uploadedFileKeys: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseDraft(value: unknown): PracticePaperDraft | null {
  if (!isRecord(value)) return null;
  if (value.version !== undefined && value.version !== DRAFT_VERSION) return null;

  const jsonText = typeof value.jsonText === "string" ? value.jsonText : "";
  const storedKeys = Array.isArray(value.uploadedFileKeys)
    ? value.uploadedFileKeys.filter((key): key is string => typeof key === "string")
    : [];
  const uploadedFileKeys = [...new Set([
    ...storedKeys,
    ...getUploadedFigureKeys(jsonText),
  ])];

  return {
    jsonText,
    fileName: typeof value.fileName === "string" ? value.fileName : null,
    level: value.level === "olevel" ? "olevel" : "alevel",
    subject: typeof value.subject === "string" ? value.subject : "",
    year: typeof value.year === "string" ? value.year : "",
    paperNumber: typeof value.paperNumber === "string" ? value.paperNumber : "1",
    publishImmediately: value.publishImmediately === true,
    editingQuestionIndex: typeof value.editingQuestionIndex === "number"
      ? value.editingQuestionIndex
      : null,
    questionEditText: typeof value.questionEditText === "string"
      ? value.questionEditText
      : "",
    uploadedFileKeys,
  };
}

function hasDraftContent(draft: PracticePaperDraft) {
  return Boolean(
    draft.jsonText
    || draft.subject
    || draft.year
    || draft.fileName
    || draft.uploadedFileKeys.length
  );
}

function getNavigationType() {
  if (typeof PerformanceNavigationTiming === "undefined") return undefined;
  const navigationEntry = performance
    .getEntriesByType("navigation")
    .find((entry): entry is PerformanceNavigationTiming =>
      entry instanceof PerformanceNavigationTiming,
    );
  return navigationEntry?.type;
}

export function usePracticePaperDraft(userId: string, isPaperSaved: boolean) {
  const storageKey = `karatu:practice-paper-draft:v${DRAFT_VERSION}:${userId}`;
  const legacyStorageKey = `mystudies:practice-paper-draft:${userId}`;
  const [draft, setDraft] = useState<PracticePaperDraft>(INITIAL_DRAFT);
  const [isHydrated, setIsHydrated] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [discardedAfterReload, setDiscardedAfterReload] = useState(false);
  const [draftStorageError, setDraftStorageError] = useState<string | null>(null);
  const [draftLoadFailed, setDraftLoadFailed] = useState(false);
  const hasReadDraft = useRef(false);

  const clearStoredDraft = useCallback(() => {
    localStorage.removeItem(storageKey);
    localStorage.removeItem(legacyStorageKey);
  }, [legacyStorageKey, storageKey]);

  useEffect(() => {
    if (hasReadDraft.current) return;
    hasReadDraft.current = true;

    let savedDraft: string | null;
    try {
      savedDraft = localStorage.getItem(storageKey)
        ?? localStorage.getItem(legacyStorageKey);
    } catch (error) {
      console.error("Could not read the practice paper draft:", error);
      setDraftStorageError("Browser storage is unavailable; your draft cannot be restored.");
      setDraftLoadFailed(true);
      setIsHydrated(true);
      return;
    }

    if (!savedDraft) {
      setIsHydrated(true);
      return;
    }

    let parsedDraft: PracticePaperDraft | null;
    try {
      parsedDraft = parseDraft(JSON.parse(savedDraft));
    } catch (error) {
      console.error("Could not parse the practice paper draft:", error);
      setDraftStorageError("The saved local draft could not be restored.");
      setDraftLoadFailed(true);
      setIsHydrated(true);
      return;
    }

    if (!parsedDraft) {
      setDraftStorageError("The saved local draft has an unsupported format.");
      setDraftLoadFailed(true);
      setIsHydrated(true);
      return;
    }

    if (getNavigationType() === "reload") {
      void (async () => {
        try {
          await deleteUnattachedPracticeFigures(parsedDraft.uploadedFileKeys);
          clearStoredDraft();
          setDiscardedAfterReload(true);
        } catch (error) {
          console.error("Could not discard the practice paper draft after refresh:", error);
          setDraft(parsedDraft);
          setDraftRestored(true);
          setDraftStorageError(
            error instanceof Error
              ? `The refreshed draft and its images could not be discarded: ${error.message}`
              : "The refreshed draft and its images could not be discarded.",
          );
        } finally {
          setIsHydrated(true);
        }
      })();
      return;
    }

    setDraft(parsedDraft);
    setDraftRestored(true);
    setIsHydrated(true);
  }, [clearStoredDraft, legacyStorageKey, storageKey]);

  useEffect(() => {
    if (!isHydrated || isPaperSaved || draftLoadFailed) return;

    try {
      if (!hasDraftContent(draft)) {
        clearStoredDraft();
        return;
      }

      localStorage.setItem(storageKey, JSON.stringify({
        version: DRAFT_VERSION,
        ...draft,
      }));
      localStorage.removeItem(legacyStorageKey);
      setDraftStorageError(null);
    } catch (error) {
      console.error("Could not persist the practice paper draft:", error);
      setDraftStorageError(
        "Browser storage is full; copy your JSON somewhere safe before continuing.",
      );
    }
  }, [
    clearStoredDraft,
    draft,
    draftLoadFailed,
    isHydrated,
    isPaperSaved,
    legacyStorageKey,
    storageKey,
  ]);

  useEffect(() => {
    if (!isHydrated || isPaperSaved || draftLoadFailed || !hasDraftContent(draft)) return;

    function warnBeforeLeaving(event: BeforeUnloadEvent) {
      try {
        localStorage.setItem(storageKey, JSON.stringify({
          version: DRAFT_VERSION,
          ...draft,
        }));
      } catch (error) {
        console.error("Could not save the practice paper draft before leaving:", error);
      }
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", warnBeforeLeaving);
    return function removeBeforeUnloadWarning() {
      window.removeEventListener("beforeunload", warnBeforeLeaving);
    };
  }, [draft, draftLoadFailed, isHydrated, isPaperSaved, storageKey]);

  const clearDraft = useCallback(() => {
    try {
      clearStoredDraft();
      setDraftStorageError(null);
      setDraftRestored(false);
      setDraftLoadFailed(false);
      return true;
    } catch (error) {
      console.error("Could not clear the practice paper draft:", error);
      setDraftStorageError("The local draft could not be cleared from this browser.");
      return false;
    }
  }, [clearStoredDraft]);

  return {
    draft,
    setDraft,
    isHydrated,
    draftRestored,
    discardedAfterReload,
    draftStorageError,
    clearDraft,
  };
}
