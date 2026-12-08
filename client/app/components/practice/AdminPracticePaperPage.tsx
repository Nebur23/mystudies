import { useCallback, useEffect, useState } from "react";
import { Link, useFetcher, useNavigate } from "react-router";
import { ArrowLeft, CheckCircle2, Trash2 } from "lucide-react";
import { PracticePaperDetails } from "~/components/practice/PracticePaperDetails";
import { PracticePaperJsonInput } from "~/components/practice/PracticePaperJsonInput";
import { PracticeQuestionCard } from "~/components/practice/PracticeQuestionCard";
import { PracticeQuestionNavigator } from "~/components/practice/PracticeQuestionNavigator";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import type { PracticeFigure, PracticeQuestion } from "~/db/schema/quiz";
import { usePracticePaperDraft } from "~/hooks/usePracticePaperDraft";
import {
  findMissingPracticeFigures,
  practiceQuestionSchema,
  practiceQuestionsSchema,
} from "~/lib/practice-question-schema";
import { deleteUnattachedPracticeFigures } from "~/utils/practice-figure-cleanup";
import {
  getPageRange,
  MAX_PAPER_QUESTIONS,
  QUESTIONS_PER_PAGE,
  getUploadedFigureKeys,
  type PracticePaperSaveResult,
} from "~/utils/practice-paper-authoring";

type AdminPracticePaperPageProps = {
  userId: string;
};

function attachFigureToQuestion(
  questions: PracticeQuestion[],
  questionIndex: number,
  figureField: "questionFigures" | "solutionFigures",
  figure: PracticeFigure,
) {
  return questions.map((question, index) => {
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
}

export function AdminPracticePaperPage({ userId }: AdminPracticePaperPageProps) {
  const fetcher = useFetcher<PracticePaperSaveResult>();
  const navigate = useNavigate();
  const [isPaperSaved, setIsPaperSaved] = useState(false);
  const {
    draft,
    setDraft,
    isHydrated,
    draftRestored,
    discardedAfterReload,
    draftStorageError,
    clearDraft,
  } = usePracticePaperDraft(
    userId,
    isPaperSaved || fetcher.data?.success === true,
  );
  const [questions, setQuestions] = useState<PracticeQuestion[] | null>(null);
  const [uploadCount, setUploadCount] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [isDiscarding, setIsDiscarding] = useState(false);

  useEffect(function clearDraftAfterSave() {
    if (!fetcher.data?.success) return;
    clearDraft();
    setIsPaperSaved(true);
  }, [clearDraft, fetcher.data?.success]);

  useEffect(
    function scrollToSelectedQuestion() {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const frame = window.requestAnimationFrame(() => {
        document
          .getElementById(`practice-question-${activeQuestionIndex + 1}`)
          ?.scrollIntoView({
            behavior: reducedMotion ? "auto" : "smooth",
            block: "start",
          });
      });

      return () => window.cancelAnimationFrame(frame);
    },
    [activeQuestionIndex, currentPage],
  );

  const updateDraft = useCallback((updates: Partial<typeof draft>) => {
    setDraft((currentDraft) => ({ ...currentDraft, ...updates }));
  }, [setDraft]);

  const updateUploadCount = useCallback((isUploading: boolean) => {
    setUploadCount((count) => Math.max(0, count + (isUploading ? 1 : -1)));
  }, []);

  const removeUploadedFileKey = useCallback((fileKey: string) => {
    setDraft((currentDraft) => ({
      ...currentDraft,
      uploadedFileKeys: currentDraft.uploadedFileKeys.filter((key) => key !== fileKey),
    }));
  }, [setDraft]);

  if (!isHydrated) {
    return (
      <main className="min-h-full bg-background px-4 py-6 sm:px-6 sm:py-10">
        <div className="mx-auto max-w-5xl">
          <p role="status" className="text-sm text-muted-foreground">
            Checking for a saved paper draft…
          </p>
        </div>
      </main>
    );
  }

  const previewQuestions = () => {
    setQuestions(null);
    setErrors([]);
    setCurrentPage(1);
    setActiveQuestionIndex(0);

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(draft.jsonText);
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

    if (
      draft.editingQuestionIndex !== null
      && draft.editingQuestionIndex >= result.data.length
    ) {
      updateDraft({ editingQuestionIndex: null, questionEditText: "" });
    }

    updateDraft({
      uploadedFileKeys: [...new Set([
        ...draft.uploadedFileKeys,
        ...getUploadedFigureKeys(draft.jsonText),
      ])],
    });
    setQuestions(result.data);
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setQuestions(null);
    setErrors([]);
    setIsReadingFile(true);
    try {
      updateDraft({
        jsonText: await file.text(),
        fileName: file.name,
        editingQuestionIndex: null,
        questionEditText: "",
      });
      setCurrentPage(1);
      setActiveQuestionIndex(0);
    } catch (error) {
      updateDraft({ fileName: null });
      setErrors([
        error instanceof Error
          ? `Couldn't read file: ${error.message}`
          : "Couldn't read the selected file.",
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
    setQuestions((currentQuestions) =>
      currentQuestions
        ? attachFigureToQuestion(currentQuestions, questionIndex, figureField, figure)
        : currentQuestions,
    );
    setDraft((currentDraft) => {
      const uploadedFileKeys = figure.fileKey
        ? [...new Set([...currentDraft.uploadedFileKeys, figure.fileKey])]
        : currentDraft.uploadedFileKeys;
      try {
        const parsedJson: unknown = JSON.parse(currentDraft.jsonText);
        const parsedQuestions = practiceQuestionsSchema.safeParse(parsedJson);
        if (!parsedQuestions.success) {
          return { ...currentDraft, uploadedFileKeys };
        }

        const updatedQuestions = attachFigureToQuestion(
          parsedQuestions.data,
          questionIndex,
          figureField,
          figure,
        );
        return {
          ...currentDraft,
          uploadedFileKeys,
          jsonText: JSON.stringify(updatedQuestions, null, 2),
        };
      } catch {
        return { ...currentDraft, uploadedFileKeys };
      }
    });
  };

  const pageRange = questions
    ? getPageRange(currentPage, questions.length)
    : { start: 0, end: 0 };
  const visibleQuestions = questions?.slice(pageRange.start, pageRange.end) ?? [];
  const pageCount = questions ? Math.ceil(questions.length / QUESTIONS_PER_PAGE) : 0;
  const missingFigures = questions ? findMissingPracticeFigures(questions) : [];
  const isSaving = fetcher.state !== "idle";

  const goToPage = (page: number) => {
    if (!questions || page < 1 || page > pageCount) return;
    setCurrentPage(page);
    setActiveQuestionIndex((page - 1) * QUESTIONS_PER_PAGE);
  };

  const goToQuestion = (questionIndex: number) => {
    if (!questions || questionIndex < 0 || questionIndex >= questions.length) return;
    setActiveQuestionIndex(questionIndex);
    setCurrentPage(Math.floor(questionIndex / QUESTIONS_PER_PAGE) + 1);
  };

  const savePaper = () => {
    if (isPaperSaved || !questions || missingFigures.length > 0) return;
    if (draft.publishImmediately && questions.length !== MAX_PAPER_QUESTIONS) {
      setErrors([
        `Published papers must contain exactly ${MAX_PAPER_QUESTIONS} questions. You can save this paper as a draft while completing it.`,
      ]);
      return;
    }
    if (!draft.subject.trim() || !draft.year || !draft.paperNumber) {
      setErrors(["Enter the paper subject, year, and paper number before saving."]);
      document.getElementById("paper-details")?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }

    setErrors([]);
    fetcher.submit({
      level: draft.level,
      subject: draft.subject,
      year: Number(draft.year),
      paperNumber: Number(draft.paperNumber),
      isPublished: draft.publishImmediately,
      questions,
      uploadedFileKeys: draft.uploadedFileKeys,
    }, {
      method: "post",
      encType: "application/json",
    });
  };

  const startEditingQuestion = (questionIndex: number) => {
    if (!questions) return;
    updateDraft({
      editingQuestionIndex: questionIndex,
      questionEditText: JSON.stringify(questions[questionIndex], null, 2),
    });
  };

  const applyQuestionEdit = (questionIndex: number, editText: string): string | null => {
    let parsedQuestion: unknown;
    try {
      parsedQuestion = JSON.parse(editText);
    } catch (error) {
      return error instanceof Error
        ? `Invalid JSON: ${error.message}`
        : "The question is not valid JSON.";
    }

    const result = practiceQuestionSchema.safeParse(parsedQuestion);
    if (!result.success) {
      return result.error.issues.map((issue) =>
        `${issue.path.join(".") || "Question"}: ${issue.message}`,
      ).join(" ");
    }

    const duplicateId = questions?.some((question, index) =>
      index !== questionIndex && String(question.id) === String(result.data.id),
    );
    if (duplicateId) return "Question IDs must be unique within the paper.";
    if (!questions) return "Preview the questions before editing.";

    const updatedQuestions = questions.map((question, index) =>
      index === questionIndex ? result.data : question,
    );
    setQuestions(updatedQuestions);
    updateDraft({
      jsonText: JSON.stringify(updatedQuestions, null, 2),
      editingQuestionIndex: null,
      questionEditText: "",
    });
    return null;
  };

  const cancelQuestionEdit = () => {
    updateDraft({ editingQuestionIndex: null, questionEditText: "" });
  };

  const discardPaper = async () => {
    if (isSaving || uploadCount > 0 || isPaperSaved) return;
    if (!window.confirm("Discard this paper and delete its uncommitted uploaded images?")) return;

    setIsDiscarding(true);
    try {
      const fileKeys = [...new Set([
        ...draft.uploadedFileKeys,
        ...getUploadedFigureKeys(draft.jsonText),
      ])];
      await deleteUnattachedPracticeFigures(fileKeys);
      if (!clearDraft()) {
        setErrors(["Uploaded images were removed, but the local draft could not be cleared."]);
        return;
      }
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
      <div className="mx-auto max-w-5xl v-stack gap-6">
        <div className="h-stack flex-wrap items-center justify-between gap-3">
          <Link
            to="/practice"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to practice
          </Link>
          <Button
            type="button"
            variant="outline"
            onClick={() => void discardPaper()}
            disabled={isSaving || isDiscarding || uploadCount > 0 || isPaperSaved}
          >
            <Trash2 size={15} aria-hidden="true" className="mr-2" />
            {isDiscarding ? "Discarding…" : "Cancel and discard"}
          </Button>
        </div>

        <header className="v-stack gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-secondary">
            Practice papers
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Import and preview questions
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Paste a JSON array or choose a .json file to review questions, answers, explanations,
            and figures before saving.
          </p>
        </header>

        {draftRestored && (
          <div
            className="rounded-lg border border-blue-500/30 bg-blue-500/5 px-4 py-3 text-sm text-blue-900"
            role="status"
          >
            Your unsaved draft was restored from this browser. Its uploaded figures are retained;
            save or discard the draft to finish the workflow.
          </div>
        )}
        {discardedAfterReload && (
          <div
            className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-900"
            role="status"
          >
            The confirmed refresh discarded the unsaved draft and removed its unattached images.
          </div>
        )}
        {draftStorageError && (
          <p
            className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-amber-900"
            role="alert"
          >
            {draftStorageError}
          </p>
        )}

        <PracticePaperJsonInput
          jsonText={draft.jsonText}
          fileName={draft.fileName}
          errors={errors}
          isReadingFile={isReadingFile}
          disabled={
            isPaperSaved || isSaving || isDiscarding || isReadingFile || uploadCount > 0
          }
          onJsonChange={(jsonText) => {
            updateDraft({ jsonText, fileName: null });
            setQuestions(null);
            setErrors([]);
          }}
          onFileSelected={(file) => void handleFileSelected(file)}
          onPreview={previewQuestions}
        />

        {questions && (
          <section aria-labelledby="question-preview-heading" className="v-stack gap-4">
            <div className="h-stack flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  id="question-preview-heading"
                  className="text-xl font-semibold text-foreground"
                >
                  Preview
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Check each question and its correct answer before saving.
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
                  || draft.editingQuestionIndex !== null
                  || missingFigures.length > 0
                  || isPaperSaved
                }
              >
                {isSaving
                  ? "Saving…"
                  : draft.publishImmediately
                    ? "Publish paper"
                    : "Save paper"}
              </Button>
            </div>

            <PracticeQuestionNavigator
              questionCount={questions.length}
              currentPage={currentPage}
              activeQuestionIndex={activeQuestionIndex}
              editingQuestionIndex={draft.editingQuestionIndex}
              uploadCount={uploadCount}
              isLocked={isPaperSaved}
              onPageChange={goToPage}
              onQuestionSelect={goToQuestion}
            />

            {visibleQuestions.map((question, visibleIndex) => {
              const questionIndex = pageRange.start + visibleIndex;
              return (
                <PracticeQuestionCard
                  key={String(question.id)}
                  question={question}
                  questionIndex={questionIndex}
                  questionCount={questions.length}
                  active={activeQuestionIndex === questionIndex}
                  isLocked={isPaperSaved}
                  editingQuestionIndex={draft.editingQuestionIndex}
                  questionEditText={draft.questionEditText}
                  uploadCount={uploadCount}
                  onStartEditing={startEditingQuestion}
                  onEditTextChange={(questionEditText) => updateDraft({ questionEditText })}
                  onApplyEdit={applyQuestionEdit}
                  onCancelEdit={cancelQuestionEdit}
                  onUploadingChange={updateUploadCount}
                  onFileRemoved={removeUploadedFileKey}
                  onFigureUploaded={attachFigure}
                />
              );
            })}

            <PracticePaperDetails
              level={draft.level}
              subject={draft.subject}
              year={draft.year}
              paperNumber={draft.paperNumber}
              publishImmediately={draft.publishImmediately}
              missingFigures={missingFigures}
              result={fetcher.data}
              isSaving={isSaving}
              isDiscarding={isDiscarding}
              isLocked={isPaperSaved}
              uploadCount={uploadCount}
              editingQuestionIndex={draft.editingQuestionIndex}
              onLevelChange={(level) => updateDraft({ level })}
              onSubjectChange={(subject) => updateDraft({ subject })}
              onYearChange={(year) => updateDraft({ year })}
              onPaperNumberChange={(paperNumber) => updateDraft({ paperNumber })}
              onPublishImmediatelyChange={(publishImmediately) =>
                updateDraft({ publishImmediately })}
              onSave={savePaper}
            />
          </section>
        )}
      </div>
    </main>
  );
}
