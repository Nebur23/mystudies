import { useCallback, useEffect, useState } from "react";
import { Link, useFetcher, useLoaderData, useNavigate } from "react-router";
import { AlertCircle, ArrowLeft, CheckCircle2, FileJson2, Eye, Pencil, Save, Trash2, Upload, X } from "lucide-react";
import type { Route } from "./+types/admin.practice.new";
import { RichQuizContent } from "~/components/practice/RichQuizContent";
import { PracticeFigureUploader } from "~/components/practice/PracticeFigureUploader";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "~/db";
import { practiceFigureUpload, practicePaper } from "~/db/schema/quiz";
import type { PracticeFigure, PracticeQuestion } from "~/db/schema/quiz";
import { requireAuth } from "~/lib/auth-client";
import { findMissingPracticeFigures, practiceQuestionSchema, practiceQuestionsSchema } from "~/lib/practice-question-schema";
import { deleteUnattachedPracticeFigures } from "~/utils/practice-figure-cleanup";
import { UTApi } from "uploadthing/server";
import { z } from "zod";

export function headers() {
  return { "Cache-Control": "private, no-store" };
}

export async function loader({ request }: Route.LoaderArgs) {
  const session = await requireAuth(request);
  return { userId: session.user.id };
}

const QUESTIONS_PER_PAGE = 5;
const MAX_PAPER_QUESTIONS = 50;
const uploadedFileKeysSchema = z.array(z.string().min(1)).max(500).refine(
  (keys) => new Set(keys).size === keys.length,
  "Uploaded image keys must be unique.",
);

const savePaperSchema = z.object({
  level: z.enum(["olevel", "alevel"]),
  subject: z.string().trim().min(1).max(80),
  year: z.number().int().min(1900).max(2100),
  paperNumber: z.number().int().min(1).max(20),
  isPublished: z.boolean(),
  questions: practiceQuestionsSchema.max(MAX_PAPER_QUESTIONS),
  uploadedFileKeys: uploadedFileKeysSchema.default([]),
});

export async function action({ request }: Route.ActionArgs) {
  const session = await requireAuth(request);

  let requestBody: unknown;
  try {
    requestBody = await request.json();
  } catch {
    return Response.json(
      { success: false, error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const result = savePaperSchema.safeParse(requestBody);
  if (!result.success) {
    return Response.json({
      success: false,
      error: result.error.issues.map((issue) => issue.message).join(" "),
    }, { status: 400 });
  }
  if (result.data.isPublished && result.data.questions.length !== MAX_PAPER_QUESTIONS) {
    return Response.json({
      success: false,
      error: `Published papers must contain exactly ${MAX_PAPER_QUESTIONS} questions.`,
    }, { status: 400 });
  }

  const missingFigures = findMissingPracticeFigures(result.data.questions);
  if (missingFigures.length > 0) {
    return Response.json({
      success: false,
      error: missingFigures.join(" "),
    }, { status: 400 });
  }

  const subjectSlug = result.data.subject
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (!subjectSlug) {
    return Response.json(
      { success: false, error: "Subject must contain letters or numbers." },
      { status: 400 },
    );
  }

  const paper = `paper${result.data.paperNumber}`;
  const paperId = `${result.data.level}-${subjectSlug}-${result.data.year}-${paper}`;

  const fileKeys = [...new Set(result.data.questions.flatMap((question) => [
    ...(question.questionFigures ?? []),
    ...(question.solutionFigures ?? []),
  ]).flatMap((figure) => figure.fileKey ? [figure.fileKey] : []))];
  const trackedFileKeys = result.data.uploadedFileKeys;
  const trackedFileKeySet = new Set(trackedFileKeys);
  if (fileKeys.some((fileKey) => !trackedFileKeySet.has(fileKey))) {
    return Response.json({
      success: false,
      error: "One or more attached images are not tracked by this draft. Re-upload those images before saving.",
    }, { status: 400 });
  }

  const ownedUploads = trackedFileKeys.length > 0
    ? await db
      .select({ fileKey: practiceFigureUpload.fileKey })
      .from(practiceFigureUpload)
      .where(and(
        eq(practiceFigureUpload.uploadedBy, session.user.id),
        isNull(practiceFigureUpload.practicePaperId),
        inArray(practiceFigureUpload.fileKey, trackedFileKeys),
      ))
    : [];
  if (ownedUploads.length !== trackedFileKeys.length) {
    return Response.json({
      success: false,
      error: "One or more uploaded images are no longer available to this account. Refresh those images before saving.",
    }, { status: 400 });
  }

  const existingPaper = await db
    .select({ id: practicePaper.id })
    .from(practicePaper)
    .where(eq(practicePaper.id, paperId))
    .limit(1);
  if (existingPaper.length > 0) {
    return Response.json({
      success: false,
      error: "A paper with this level, subject, year, and paper number already exists.",
    }, { status: 409 });
  }

  const unusedFileKeys = trackedFileKeys.filter((fileKey) => !fileKeys.includes(fileKey));
  if (unusedFileKeys.length > 0) {
    const deletion = await new UTApi().deleteFiles(unusedFileKeys);
    if (!deletion.success || deletion.deletedCount !== unusedFileKeys.length) {
      throw new Error(`UploadThing deleted ${deletion.deletedCount} of ${unusedFileKeys.length} unused practice figures.`);
    }
    await db
      .delete(practiceFigureUpload)
      .where(and(
        eq(practiceFigureUpload.uploadedBy, session.user.id),
        isNull(practiceFigureUpload.practicePaperId),
        inArray(practiceFigureUpload.fileKey, unusedFileKeys),
      ));
  }

  const savedPaper = await db.transaction(async (tx) => {
    const [insertedPaper] = await tx
      .insert(practicePaper)
      .values({
        id: paperId,
        level: result.data.level,
        subject: subjectSlug,
        year: result.data.year,
        paper,
        questions: result.data.questions,
        isPublished: result.data.isPublished,
      })
      .onConflictDoNothing()
      .returning({ id: practicePaper.id });

    if (!insertedPaper) return null;

    if (fileKeys.length > 0) {
      const associatedUploads = await tx
        .update(practiceFigureUpload)
        .set({ practicePaperId: insertedPaper.id })
        .where(and(
          eq(practiceFigureUpload.uploadedBy, session.user.id),
          isNull(practiceFigureUpload.practicePaperId),
          inArray(practiceFigureUpload.fileKey, fileKeys),
        ))
        .returning({ fileKey: practiceFigureUpload.fileKey });

      if (associatedUploads.length !== fileKeys.length) {
        throw new Error("Could not associate all uploaded figures with the practice paper.");
      }
    }

    return insertedPaper;
  });

  if (!savedPaper) {
    return Response.json({
      success: false,
      error: "A paper with this level, subject, year, and paper number already exists.",
    }, { status: 409 });
  }

  return Response.json({
    success: true,
    paperId: savedPaper.id,
    isPublished: result.data.isPublished,
  });
}

function getFigureIds(text: string) {
  const marker = /\[\[figure:([a-zA-Z0-9_-]+)\]\]/g;
  return [...new Set([...text.matchAll(marker)].map((match) => match[1]))];
}

function getUploadedFigureKeys(jsonText: string) {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    const questions = practiceQuestionsSchema.safeParse(parsed);
    if (!questions.success) return [];

    return [...new Set(questions.data.flatMap((question) => [
      ...(question.questionFigures ?? []),
      ...(question.solutionFigures ?? []),
    ]).flatMap((figure) => figure.fileKey ? [figure.fileKey] : []))];
  } catch {
    return [];
  }
}

function getPageRange(page: number, questionCount: number) {
  const start = (page - 1) * QUESTIONS_PER_PAGE;
  return {
    start,
    end: Math.min(start + QUESTIONS_PER_PAGE, questionCount),
  };
}

const sampleJson = JSON.stringify([{
  id: 1,
  question: "Use the diagram below to find x. [[figure:diagram]]",
  options: ["1", "2", "3", "4"],
  correctAnswer: 0,
  solution: "The diagram shows the working. [[figure:working]]",
}], null, 2);

export default function AdminPracticeNewPage() {
  const { userId } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<{
    success: boolean;
    paperId?: string;
    isPublished?: boolean;
    error?: string;
  }>();
  const navigate = useNavigate();
  const [isDraftHydrated, setIsDraftHydrated] = useState(false);
  const [jsonText, setJsonText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [questions, setQuestions] = useState<PracticeQuestion[] | null>(null);
  const [uploadedFileKeys, setUploadedFileKeys] = useState<string[]>([]);
  const [uploadCount, setUploadCount] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [level, setLevel] = useState<"olevel" | "alevel">("alevel");
  const [subject, setSubject] = useState("");
  const [year, setYear] = useState("");
  const [paperNumber, setPaperNumber] = useState("1");
  const [publishImmediately, setPublishImmediately] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [editingQuestionIndex, setEditingQuestionIndex] = useState<number | null>(null);
  const [questionEditText, setQuestionEditText] = useState("");
  const [questionEditError, setQuestionEditError] = useState<string | null>(null);
  const [draftRestored, setDraftRestored] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);
  const [isPaperSaved, setIsPaperSaved] = useState(false);
  const [draftStorageError, setDraftStorageError] = useState<string | null>(null);
  const storageKey = `mystudies:practice-paper-draft:${userId}`;

  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem(storageKey);
      if (savedDraft) {
        const draft = JSON.parse(savedDraft) as {
          jsonText?: unknown;
          fileName?: unknown;
          level?: unknown;
          subject?: unknown;
          year?: unknown;
          paperNumber?: unknown;
          publishImmediately?: unknown;
          editingQuestionIndex?: unknown;
          questionEditText?: unknown;
          uploadedFileKeys?: unknown;
        };
        if (typeof draft.jsonText === "string") setJsonText(draft.jsonText);
        if (typeof draft.fileName === "string" || draft.fileName === null) {
          setFileName(draft.fileName ?? null);
        }
        if (draft.level === "olevel" || draft.level === "alevel") setLevel(draft.level);
        if (typeof draft.subject === "string") setSubject(draft.subject);
        if (typeof draft.year === "string") setYear(draft.year);
        if (typeof draft.paperNumber === "string") setPaperNumber(draft.paperNumber);
        if (typeof draft.publishImmediately === "boolean") {
          setPublishImmediately(draft.publishImmediately);
        }
        if (typeof draft.editingQuestionIndex === "number") {
          setEditingQuestionIndex(draft.editingQuestionIndex);
        }
        if (typeof draft.questionEditText === "string") {
          setQuestionEditText(draft.questionEditText);
        }
        const savedFileKeys = Array.isArray(draft.uploadedFileKeys)
          && draft.uploadedFileKeys.every((key): key is string => typeof key === "string")
          ? draft.uploadedFileKeys
          : [];
        setUploadedFileKeys([...new Set([
          ...savedFileKeys,
          ...(typeof draft.jsonText === "string" ? getUploadedFigureKeys(draft.jsonText) : []),
        ])]);
        setDraftRestored(true);
      }
    } catch (error) {
      console.error("Could not restore the practice paper draft:", error);
      setDraftStorageError("The saved local draft could not be restored.");
    } finally {
      setIsDraftHydrated(true);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!isDraftHydrated || isPaperSaved) return;
    if (!jsonText && !subject && !year && !fileName) {
      try {
        localStorage.removeItem(storageKey);
      } catch (error) {
        console.error("Could not clear the empty practice paper draft:", error);
        setDraftStorageError("Browser storage could not be cleared.");
      }
      return;
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        jsonText,
        fileName,
        level,
        subject,
        year,
        paperNumber,
        publishImmediately,
        editingQuestionIndex,
        questionEditText,
        uploadedFileKeys,
        savedAt: new Date().toISOString(),
      }));
      setDraftStorageError(null);
    } catch (error) {
      console.error("Could not persist the practice paper draft:", error);
      setDraftStorageError("Browser storage is full; copy your JSON somewhere safe before continuing.");
    }
  }, [
    fileName,
    editingQuestionIndex,
    isDraftHydrated,
    isPaperSaved,
    jsonText,
    level,
    paperNumber,
    publishImmediately,
    questionEditText,
    uploadedFileKeys,
    storageKey,
    subject,
    year,
  ]);

  useEffect(() => {
    if (isPaperSaved || !isDraftHydrated) return;
    const hasDraft = Boolean(jsonText.trim() || subject.trim() || year.trim());
    if (!hasDraft) return;

    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify({
          jsonText,
          fileName,
          level,
          subject,
          year,
          paperNumber,
          publishImmediately,
          editingQuestionIndex,
          questionEditText,
          uploadedFileKeys,
          savedAt: new Date().toISOString(),
        }));
      } catch (error) {
        console.error("Could not save the practice paper draft before leaving:", error);
      }
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [
    editingQuestionIndex,
    fileName,
    isDraftHydrated,
    isPaperSaved,
    jsonText,
    level,
    paperNumber,
    publishImmediately,
    questionEditText,
    subject,
    uploadedFileKeys,
    year,
    storageKey,
  ]);

  useEffect(() => {
    if (!fetcher.data?.success) return;
    try {
      localStorage.removeItem(storageKey);
      setDraftStorageError(null);
    } catch (error) {
      console.error("Paper was saved, but its local draft could not be cleared:", error);
      setDraftStorageError("Paper saved, but the local draft could not be cleared from this browser.");
    }
    setIsPaperSaved(true);
    setDraftRestored(false);
  }, [fetcher.data?.success, storageKey]);

  const updateUploadCount = useCallback((isUploading: boolean) => {
    setUploadCount((count) => Math.max(0, count + (isUploading ? 1 : -1)));
  }, []);

  const previewQuestions = () => {
    setQuestions(null);
    setErrors([]);
    setCurrentPage(1);

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(jsonText);
    } catch (error) {
      setErrors([
        error instanceof Error ? `Invalid JSON: ${error.message}` : "The content is not valid JSON.",
      ]);
      return;
    }

    const result = practiceQuestionsSchema.safeParse(parsedJson);
    if (!result.success) {
      setErrors(result.error.issues.map((issue) => {
        const [questionIndex, ...fieldPath] = issue.path;
        const location = typeof questionIndex === "number"
          ? `Question ${questionIndex + 1}`
          : "JSON";
        const field = fieldPath
          .map((part) => typeof part === "number" ? part + 1 : part)
          .join(".");
        return `${location}${field ? ` · ${field}` : ""}: ${issue.message}`;
      }));
      return;
    }

    if (result.data.length > MAX_PAPER_QUESTIONS) {
      setErrors([`A paper can contain at most ${MAX_PAPER_QUESTIONS} questions.`]);
      return;
    }

    if (editingQuestionIndex !== null && editingQuestionIndex >= result.data.length) {
      setEditingQuestionIndex(null);
      setQuestionEditText("");
    }
    setQuestions(result.data);
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setQuestions(null);
    setErrors([]);
    setIsReadingFile(true);
    try {
      setJsonText(await file.text());
      setFileName(file.name);
      setQuestions(null);
      setCurrentPage(1);
      setEditingQuestionIndex(null);
      setQuestionEditText("");
    } catch (error) {
      setFileName(null);
      setErrors([
        error instanceof Error ? `Couldn't read file: ${error.message}` : "Couldn't read the selected file.",
      ]);
    } finally {
      setIsReadingFile(false);
    }
  };

  const attachFigure = (
    questionIndex: number,
    figureField: "questionFigures" | "solutionFigures",
    figure: PracticeFigure,
  ) => {
    if (!questions) return;
    const uploadedFileKey = figure.fileKey;
    if (uploadedFileKey) {
      setUploadedFileKeys((fileKeys) =>
        fileKeys.includes(uploadedFileKey)
          ? fileKeys
          : [...fileKeys, uploadedFileKey],
      );
    }
    const updatedQuestions = questions.map((question, index) => {
      if (index !== questionIndex) return question;
      const currentFigures = question[figureField] ?? [];
      return {
        ...question,
        [figureField]: [
          ...currentFigures.filter((currentFigure) => currentFigure.id !== figure.id),
          figure,
        ],
      };
    });
    setQuestions(updatedQuestions);
    setJsonText(JSON.stringify(updatedQuestions, null, 2));
  };

  const removeUploadedFileKey = useCallback((fileKey: string) => {
    setUploadedFileKeys((fileKeys) => fileKeys.filter((key) => key !== fileKey));
  }, []);

  const missingFigures = questions ? findMissingPracticeFigures(questions) : [];
  const isSaving = fetcher.state !== "idle";
  const pageCount = questions ? Math.ceil(questions.length / QUESTIONS_PER_PAGE) : 0;
  const pageRange = questions ? getPageRange(currentPage, questions.length) : { start: 0, end: 0 };
  const visibleQuestions = questions?.slice(pageRange.start, pageRange.end) ?? [];

  const savePaper = () => {
    if (!questions || missingFigures.length > 0) return;
    if (publishImmediately && questions.length !== MAX_PAPER_QUESTIONS) {
      setErrors([`Published papers must contain exactly ${MAX_PAPER_QUESTIONS} questions. You can save this paper as a draft while completing it.`]);
      return;
    }
    if (!subject.trim() || !year || !paperNumber) {
      setErrors(["Enter the paper subject, year, and paper number before saving."]);
      document.getElementById("paper-details")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setErrors([]);

    fetcher.submit({
      level,
      subject,
      year: Number(year),
      paperNumber: Number(paperNumber),
      isPublished: publishImmediately,
      questions,
      uploadedFileKeys,
    }, {
      method: "post",
      encType: "application/json",
    });
  };

  const startEditingQuestion = (questionIndex: number) => {
    if (!questions) return;
    setEditingQuestionIndex(questionIndex);
    setQuestionEditText(JSON.stringify(questions[questionIndex], null, 2));
    setQuestionEditError(null);
  };

  const saveEditedQuestion = (questionIndex: number) => {
    let parsedQuestion: unknown;
    try {
      parsedQuestion = JSON.parse(questionEditText);
    } catch (error) {
      setQuestionEditError(
        error instanceof Error ? `Invalid JSON: ${error.message}` : "The question is not valid JSON.",
      );
      return;
    }

    const result = practiceQuestionSchema.safeParse(parsedQuestion);
    if (!result.success) {
      setQuestionEditError(result.error.issues.map((issue) =>
        `${issue.path.join(".") || "Question"}: ${issue.message}`,
      ).join(" "));
      return;
    }

    const duplicateId = questions?.some((question, index) =>
      index !== questionIndex && String(question.id) === String(result.data.id),
    );
    if (duplicateId) {
      setQuestionEditError("Question IDs must be unique within the paper.");
      return;
    }

    if (!questions) return;
    const updatedQuestions = questions.map((question, index) =>
      index === questionIndex ? result.data : question,
    );
    setQuestions(updatedQuestions);
    setJsonText(JSON.stringify(updatedQuestions, null, 2));
    setEditingQuestionIndex(null);
    setQuestionEditText("");
    setQuestionEditError(null);
  };

  const discardPaper = async () => {
    if (isSaving || uploadCount > 0 || isPaperSaved) return;
    if (!window.confirm("Discard this paper and delete its uncommitted uploaded images?")) return;

    setIsDiscarding(true);
    try {
      const fileKeys = [...new Set([...uploadedFileKeys, ...getUploadedFigureKeys(jsonText)])];
      await deleteUnattachedPracticeFigures(fileKeys);
      localStorage.removeItem(storageKey);
      navigate("/practice");
    } catch (error) {
      setErrors([
        error instanceof Error
          ? error.message
          : "Couldn't clean up the uploaded images. The draft has been kept.",
      ]);
    } finally {
      setIsDiscarding(false);
    }
  };

  return (
    <main className="min-h-full bg-background px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/practice"
            className="inline-flex min-h-9 items-center gap-2 rounded-lg text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to practice
          </Link>
          <Button
            type="button"
            variant="outline"
            onClick={discardPaper}
            disabled={isSaving || isDiscarding || uploadCount > 0 || isPaperSaved}
          >
            <Trash2 size={15} aria-hidden="true" className="mr-2" />
            {isDiscarding ? "Discarding…" : "Cancel and discard"}
          </Button>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-secondary">
            Admin · Practice papers
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Import and preview questions
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Paste a JSON array or choose a .json file to validate and preview questions,
            answer choices, correct answers, explanations, and any figures before saving.
          </p>
        </div>

        {draftRestored && (
          <div className="rounded-lg border border-blue-500/30 bg-blue-500/5 px-4 py-3 text-sm text-blue-900" role="status">
            Your unsaved draft was restored from this browser. Its uploaded figures are retained; save or discard the draft to finish the workflow.
          </div>
        )}
        {draftStorageError && (
          <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-amber-900" role="alert">
            {draftStorageError}
          </p>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileJson2 size={18} aria-hidden="true" />
              Question JSON
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <label
              htmlFor="question-json-file"
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              <Upload size={16} aria-hidden="true" />
              {isReadingFile ? "Reading file…" : "Choose JSON file"}
              <input
                id="question-json-file"
                type="file"
                accept=".json,application/json"
                className="sr-only"
                disabled={isReadingFile}
                onChange={(event) => {
                  void handleFileSelected(event.currentTarget.files?.[0]);
                  event.currentTarget.value = "";
                }}
              />
            </label>
            {fileName && (
              <span className="ml-3 text-sm text-muted-foreground">{fileName}</span>
            )}

            <label htmlFor="question-json" className="sr-only">Paste a JSON array of questions</label>
            <textarea
              id="question-json"
              value={jsonText}
              onChange={(event) => {
                setJsonText(event.target.value);
                setQuestions(null);
                setErrors([]);
                setFileName(null);
              }}
              placeholder={sampleJson}
              spellCheck={false}
              className="min-h-72 w-full rounded-xl border border-border bg-background px-4 py-3 font-mono text-xs leading-5 text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
            <p className="text-xs leading-5 text-muted-foreground">
              Required fields: id, question, options, correctAnswer (zero-based option index),
              and solution. To attach images, add a matching
              {" "}<code>[[figure:id]]</code>{" "}placeholder in question or solution text.
            </p>

            <Button type="button" onClick={previewQuestions} disabled={isReadingFile || !jsonText.trim()}>
              <Eye size={16} aria-hidden="true" className="mr-2" />
              Preview questions
            </Button>
          </CardContent>
        </Card>

        {errors.length > 0 && (
          <Card className="border-destructive/40">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <AlertCircle size={18} aria-hidden="true" />
                Fix these JSON issues
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-destructive" role="alert">
                {errors.map((error, index) => <li key={`${index}-${error}`}>{error}</li>)}
              </ul>
            </CardContent>
          </Card>
        )}

        {questions && (
          <section aria-labelledby="question-preview-heading" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id="question-preview-heading" className="text-xl font-semibold text-foreground">
                  Preview
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Check each question and its correct answer before continuing.
                </p>
              </div>
              <Badge variant="secondary">
                <CheckCircle2 size={14} aria-hidden="true" className="mr-1.5" />
                {questions.length} {questions.length === 1 ? "question" : "questions"} valid
              </Badge>
              <Button
                type="button"
                onClick={savePaper}
                disabled={
                  isSaving
                  || isDiscarding
                  || uploadCount > 0
                  || editingQuestionIndex !== null
                  || missingFigures.length > 0
                }
              >
                {isSaving ? "Saving…" : publishImmediately ? "Publish paper" : "Save paper"}
              </Button>
            </div>

            <nav aria-label="Question pages" className="rounded-xl border border-border bg-card p-4">
              <ol className="flex flex-wrap items-center gap-2 text-sm" aria-label="Question breadcrumb">
                <li className="font-medium text-muted-foreground">Questions</li>
                <li aria-hidden="true" className="text-muted-foreground">/</li>
                <li className="font-semibold text-foreground">
                  {pageRange.start + 1}–{pageRange.end} of {questions.length}
                </li>
              </ol>
              <div className="mt-3 flex flex-wrap gap-2">
                {Array.from({ length: pageCount }, (_, index) => {
                  const page = index + 1;
                  const range = getPageRange(page, questions.length);
                  return (
                    <button
                      key={page}
                      type="button"
                      aria-current={page === currentPage ? "page" : undefined}
                      onClick={() => {
                        setCurrentPage(page);
                      }}
                      disabled={editingQuestionIndex !== null || uploadCount > 0}
                      className={`min-h-9 rounded-lg border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 ${
                        page === currentPage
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
                {questions.map((question, index) => (
                  <li key={String(question.id)}>
                    <button
                      type="button"
                      aria-label={`Go to question ${index + 1}`}
                      aria-current={index >= pageRange.start && index < pageRange.end ? "step" : undefined}
                      onClick={() => {
                        setCurrentPage(Math.floor(index / QUESTIONS_PER_PAGE) + 1);
                      }}
                      disabled={editingQuestionIndex !== null || uploadCount > 0}
                      className={`size-8 rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 ${
                        index >= pageRange.start && index < pageRange.end
                          ? "bg-primary/10 text-primary"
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
                  disabled={currentPage <= 1 || editingQuestionIndex !== null || uploadCount > 0}
                  onClick={() => {
                    setCurrentPage((page) => page - 1);
                  }}
                >
                  Previous
                </Button>
                <span className="text-xs text-muted-foreground">Page {currentPage} of {pageCount}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={currentPage >= pageCount || editingQuestionIndex !== null || uploadCount > 0}
                  onClick={() => {
                    setCurrentPage((page) => page + 1);
                  }}
                >
                  Next
                </Button>
              </div>
            </nav>

            {visibleQuestions.map((question, visibleIndex) => {
              const questionIndex = pageRange.start + visibleIndex;
              const questionFigureIds = getFigureIds(question.question);
              const solutionFigureIds = getFigureIds(question.solution);
              return (
              <Card key={String(question.id)} className="overflow-visible">
                <CardHeader className="border-b border-border">
                  <div className="flex items-center justify-between gap-3">
                    <CardTitle className="text-sm text-muted-foreground">
                      Question {questionIndex + 1} of {questions.length}
                    </CardTitle>
                    {editingQuestionIndex !== questionIndex ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => startEditingQuestion(questionIndex)}
                      >
                        <Pencil size={14} aria-hidden="true" className="mr-2" />
                        Edit question
                      </Button>
                    ) : (
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => saveEditedQuestion(questionIndex)}
                        >
                          <Save size={14} aria-hidden="true" className="mr-2" />
                          Apply
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingQuestionIndex(null);
                            setQuestionEditText("");
                            setQuestionEditError(null);
                          }}
                        >
                          <X size={14} aria-hidden="true" className="mr-2" />
                          Cancel edit
                        </Button>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-5 pt-5">
                  {editingQuestionIndex === questionIndex ? (
                    <>
                      <label className="sr-only" htmlFor={`question-edit-${questionIndex}`}>
                        Edit question {questionIndex + 1} JSON object
                      </label>
                      <textarea
                        id={`question-edit-${questionIndex}`}
                        value={questionEditText}
                        onChange={(event) => {
                          setQuestionEditText(event.target.value);
                          setQuestionEditError(null);
                        }}
                        spellCheck={false}
                        className="min-h-80 w-full rounded-xl border border-border bg-background px-4 py-3 font-mono text-xs leading-5 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      />
                      {questionEditError && (
                        <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" role="alert">
                          {questionEditError}
                        </p>
                      )}
                    </>
                  ) : (
                  <>
                  <RichQuizContent
                    text={question.question}
                    figures={question.questionFigures}
                  />

                  {questionFigureIds.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Question figures
                      </p>
                      {questionFigureIds.map((figureId) => (
                        <PracticeFigureUploader
                          key={`question-${questionIndex}-${figureId}`}
                          figureId={figureId}
                          figure={question.questionFigures?.find((figure) => figure.id === figureId)}
                          onUploadingChange={updateUploadCount}
                          onFileRemoved={removeUploadedFileKey}
                          onUploaded={(figure) => attachFigure(questionIndex, "questionFigures", figure)}
                        />
                      ))}
                    </div>
                  )}

                  <ol className="space-y-2" aria-label={`Question ${questionIndex + 1} options`}>
                    {question.options.map((option, optionIndex) => (
                      <li
                        key={optionIndex}
                        className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 text-sm ${
                          optionIndex === question.correctAnswer
                            ? "border-emerald-500/50 bg-emerald-50 text-emerald-950"
                            : "border-border bg-card text-foreground"
                        }`}
                      >
                        <span className="font-semibold">{String.fromCharCode(65 + optionIndex)}.</span>
                        <span className="min-w-0 flex-1"><RichQuizContent text={option} /></span>
                        {optionIndex === question.correctAnswer && (
                          <span className="shrink-0 text-xs font-semibold text-emerald-800">Correct</span>
                        )}
                      </li>
                    ))}
                  </ol>

                  <div className="rounded-xl border border-primary/15 bg-primary/5 p-4">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-primary">
                      Explanation
                    </p>
                    <RichQuizContent
                      text={question.solution}
                      figures={question.solutionFigures}
                      variant="solution"
                    />
                    {solutionFigureIds.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Solution figures
                        </p>
                        {solutionFigureIds.map((figureId) => (
                          <PracticeFigureUploader
                            key={`solution-${questionIndex}-${figureId}`}
                            figureId={figureId}
                            figure={question.solutionFigures?.find((figure) => figure.id === figureId)}
                            onUploadingChange={updateUploadCount}
                            onFileRemoved={removeUploadedFileKey}
                            onUploaded={(figure) => attachFigure(questionIndex, "solutionFigures", figure)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                  </>
                  )}
                </CardContent>
              </Card>
            );
            })}

            <Card>
              <CardHeader>
                <CardTitle>Paper details</CardTitle>
              </CardHeader>
              <CardContent id="paper-details" className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-1.5 text-sm font-medium text-foreground">
                    Level
                    <select
                      value={level}
                      onChange={(event) => setLevel(event.target.value as "olevel" | "alevel")}
                      className="h-10 w-full rounded-lg border border-border bg-background px-3"
                    >
                      <option value="olevel">O-Level</option>
                      <option value="alevel">A-Level</option>
                    </select>
                  </label>
                  <label className="space-y-1.5 text-sm font-medium text-foreground">
                    Subject
                    <input
                      value={subject}
                      onChange={(event) => setSubject(event.target.value)}
                      maxLength={80}
                      required
                      placeholder="Mathematics"
                      className="h-10 w-full rounded-lg border border-border bg-background px-3"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm font-medium text-foreground">
                    Year
                    <input
                      type="number"
                      value={year}
                      onChange={(event) => setYear(event.target.value)}
                      min={1900}
                      max={2100}
                      required
                      placeholder="2022"
                      className="h-10 w-full rounded-lg border border-border bg-background px-3"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm font-medium text-foreground">
                    Paper number
                    <input
                      type="number"
                      value={paperNumber}
                      onChange={(event) => setPaperNumber(event.target.value)}
                      min={1}
                      max={20}
                      required
                      className="h-10 w-full rounded-lg border border-border bg-background px-3"
                    />
                  </label>
                </div>

                <label className="flex items-start gap-3 rounded-lg border border-border p-3 text-sm">
                  <input
                    type="checkbox"
                    checked={publishImmediately}
                    onChange={(event) => setPublishImmediately(event.target.checked)}
                    className="mt-0.5 size-4 accent-primary"
                  />
                  <span>
                    <span className="block font-medium text-foreground">Publish for learners immediately</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      Leave unchecked to save the paper as a draft.
                    </span>
                  </span>
                </label>

                {missingFigures.length > 0 && (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-900">
                    <p className="font-semibold">Attach the referenced figures before saving:</p>
                    <ul className="mt-2 list-inside list-disc space-y-1">
                      {missingFigures.map((message) => <li key={message}>{message}</li>)}
                    </ul>
                  </div>
                )}

                {fetcher.data?.error && (
                  <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" role="alert">
                    {fetcher.data.error}
                  </p>
                )}

                {fetcher.data?.success && fetcher.data.paperId && (
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-900" role="status">
                    <p className="font-semibold">
                      {fetcher.data.isPublished ? "Paper published." : "Draft saved."}
                    </p>
                    {fetcher.data.isPublished && (
                      <Link
                        to={`/practice/${fetcher.data.paperId}`}
                        className="mt-1 inline-flex font-medium underline underline-offset-2"
                      >
                        Open the learner practice page
                      </Link>
                    )}
                  </div>
                )}

                <Button
                  type="button"
                  onClick={savePaper}
                  disabled={
                    isSaving
                    || isDiscarding
                    || uploadCount > 0
                    || editingQuestionIndex !== null
                    || missingFigures.length > 0
                  }
                >
                  {isSaving ? "Saving paper…" : publishImmediately ? "Save and publish paper" : "Save as draft"}
                </Button>
              </CardContent>
            </Card>
          </section>
        )}
      </div>
    </main>
  );
}
