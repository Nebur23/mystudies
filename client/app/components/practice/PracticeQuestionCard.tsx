import { useState } from "react";
import { Pencil, Save, X } from "lucide-react";
import { PracticeFigureUploader } from "~/components/practice/PracticeFigureUploader";
import { RichQuizContent } from "~/components/practice/RichQuizContent";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import type { PracticeFigure, PracticeQuestion } from "~/db/schema/quiz";
import { getFigureIds } from "~/utils/practice-paper-authoring";

type PracticeQuestionCardProps = {
  question: PracticeQuestion;
  questionIndex: number;
  questionCount: number;
  active: boolean;
  isLocked: boolean;
  editingQuestionIndex: number | null;
  questionEditText: string;
  uploadCount: number;
  onStartEditing: (questionIndex: number) => void;
  onEditTextChange: (value: string) => void;
  onApplyEdit: (questionIndex: number, editText: string) => string | null;
  onCancelEdit: () => void;
  onUploadingChange: (isUploading: boolean) => void;
  onFileRemoved: (fileKey: string) => void;
  onFigureUploaded: (
    questionIndex: number,
    figureField: "questionFigures" | "solutionFigures",
    figure: PracticeFigure,
  ) => void;
};

export function PracticeQuestionCard({
  question,
  questionIndex,
  questionCount,
  active,
  isLocked,
  editingQuestionIndex,
  questionEditText,
  uploadCount,
  onStartEditing,
  onEditTextChange,
  onApplyEdit,
  onCancelEdit,
  onUploadingChange,
  onFileRemoved,
  onFigureUploaded,
}: PracticeQuestionCardProps) {
  const [editError, setEditError] = useState<string | null>(null);
  const isEditing = editingQuestionIndex === questionIndex;
  const canStartEditing = !isLocked && editingQuestionIndex === null && uploadCount === 0;
  const questionFigureIds = getFigureIds(question.question);
  const solutionFigureIds = getFigureIds(question.solution);

  const applyEdit = () => {
    const error = onApplyEdit(questionIndex, questionEditText);
    if (error) {
      setEditError(error);
      return;
    }
    setEditError(null);
  };

  return (
    <Card
      id={`practice-question-${questionIndex + 1}`}
      className={`scroll-mt-24 overflow-visible ${active ? "border-primary/40 ring-1 ring-primary/20" : ""}`}
    >
      <CardHeader className="border-b border-border">
        <div className="h-stack flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-sm text-muted-foreground">
            Question {questionIndex + 1} of {questionCount}
          </CardTitle>
          {isEditing ? (
            <div className="h-stack gap-2">
              <Button type="button" size="sm" onClick={applyEdit}>
                <Save size={14} aria-hidden="true" className="mr-2" />
                Apply
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setEditError(null);
                  onCancelEdit();
                }}
              >
                <X size={14} aria-hidden="true" className="mr-2" />
                Cancel edit
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setEditError(null);
                onStartEditing(questionIndex);
              }}
              disabled={!canStartEditing}
            >
              <Pencil size={14} aria-hidden="true" className="mr-2" />
              Edit question
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="v-stack gap-5 pt-5">
        {isEditing ? (
          <>
            <label className="sr-only" htmlFor={`question-edit-${questionIndex}`}>
              Edit question {questionIndex + 1} JSON object
            </label>
            <textarea
              id={`question-edit-${questionIndex}`}
              value={questionEditText}
              onChange={(event) => {
                onEditTextChange(event.target.value);
                setEditError(null);
              }}
              spellCheck={false}
              className="min-h-80 w-full rounded-xl border border-border bg-background px-4 py-3 font-mono text-xs leading-5 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
            {editError && (
              <p
                className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                role="alert"
              >
                {editError}
              </p>
            )}
          </>
        ) : (
          <>
            <RichQuizContent text={question.question} figures={question.questionFigures} />

            {questionFigureIds.length > 0 && (
              <div className="v-stack gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Question figures
                </p>
                {questionFigureIds.map((figureId) => (
                  <PracticeFigureUploader
                    key={`question-${questionIndex}-${figureId}`}
                    figureId={figureId}
                    figure={question.questionFigures?.find((figure) => figure.id === figureId)}
                    onUploadingChange={onUploadingChange}
                    onFileRemoved={onFileRemoved}
                    onUploaded={(figure) =>
                      onFigureUploaded(questionIndex, "questionFigures", figure)
                    }
                    disabled={isLocked}
                  />
                ))}
              </div>
            )}

            <ol className="v-stack gap-2" aria-label={`Question ${questionIndex + 1} options`}>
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
                <div className="mt-4 v-stack gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Solution figures
                  </p>
                  {solutionFigureIds.map((figureId) => (
                    <PracticeFigureUploader
                      key={`solution-${questionIndex}-${figureId}`}
                      figureId={figureId}
                      figure={question.solutionFigures?.find((figure) => figure.id === figureId)}
                      onUploadingChange={onUploadingChange}
                      onFileRemoved={onFileRemoved}
                      onUploaded={(figure) =>
                        onFigureUploaded(questionIndex, "solutionFigures", figure)
                      }
                      disabled={isLocked}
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
}
