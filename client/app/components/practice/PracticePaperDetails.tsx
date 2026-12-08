import { Link } from "react-router";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import type { PracticePaperSaveResult } from "~/utils/practice-paper-authoring";

type PracticePaperDetailsProps = {
  level: "olevel" | "alevel";
  subject: string;
  year: string;
  paperNumber: string;
  publishImmediately: boolean;
  missingFigures: string[];
  result: PracticePaperSaveResult | undefined;
  isSaving: boolean;
  isDiscarding: boolean;
  isLocked: boolean;
  uploadCount: number;
  editingQuestionIndex: number | null;
  onLevelChange: (level: "olevel" | "alevel") => void;
  onSubjectChange: (subject: string) => void;
  onYearChange: (year: string) => void;
  onPaperNumberChange: (paperNumber: string) => void;
  onPublishImmediatelyChange: (publish: boolean) => void;
  onSave: () => void;
};

export function PracticePaperDetails({
  level,
  subject,
  year,
  paperNumber,
  publishImmediately,
  missingFigures,
  result,
  isSaving,
  isDiscarding,
  isLocked,
  uploadCount,
  editingQuestionIndex,
  onLevelChange,
  onSubjectChange,
  onYearChange,
  onPaperNumberChange,
  onPublishImmediatelyChange,
  onSave,
}: PracticePaperDetailsProps) {
  const isSaveDisabled = isSaving
    || isDiscarding
    || uploadCount > 0
    || editingQuestionIndex !== null
    || missingFigures.length > 0
    || isLocked;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Paper details</CardTitle>
      </CardHeader>
      <CardContent id="paper-details" className="v-stack gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="v-stack gap-1.5 text-sm font-medium text-foreground">
            Level
            <select
              value={level}
              disabled={isLocked}
              onChange={(event) => {
                if (event.currentTarget.value === "olevel" || event.currentTarget.value === "alevel") {
                  onLevelChange(event.currentTarget.value);
                }
              }}
              className="h-10 w-full rounded-lg border border-border bg-background px-3"
            >
              <option value="olevel">O-Level</option>
              <option value="alevel">A-Level</option>
            </select>
          </label>
          <label className="v-stack gap-1.5 text-sm font-medium text-foreground">
            Subject
            <input
              value={subject}
              disabled={isLocked}
              onChange={(event) => onSubjectChange(event.target.value)}
              maxLength={80}
              required
              placeholder="Mathematics"
              className="h-10 w-full rounded-lg border border-border bg-background px-3"
            />
          </label>
          <label className="v-stack gap-1.5 text-sm font-medium text-foreground">
            Year
            <input
              type="number"
              value={year}
              disabled={isLocked}
              onChange={(event) => onYearChange(event.target.value)}
              min={1900}
              max={2100}
              required
              placeholder="2022"
              className="h-10 w-full rounded-lg border border-border bg-background px-3"
            />
          </label>
          <label className="v-stack gap-1.5 text-sm font-medium text-foreground">
            Paper number
            <input
              type="number"
              value={paperNumber}
              disabled={isLocked}
              onChange={(event) => onPaperNumberChange(event.target.value)}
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
            disabled={isLocked}
            onChange={(event) => onPublishImmediatelyChange(event.target.checked)}
            className="mt-0.5 size-4 accent-primary"
          />
          <span>
            <span className="block font-medium text-foreground">
              Publish for learners immediately
            </span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              Leave unchecked to save the paper as a draft.
            </span>
          </span>
        </label>

        {missingFigures.length > 0 && (
          <div
            className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-900"
            role="alert"
          >
            <p className="font-semibold">Attach the referenced figures before saving:</p>
            <ul className="mt-2 list-inside list-disc space-y-1">
              {missingFigures.map((message) => <li key={message}>{message}</li>)}
            </ul>
          </div>
        )}

        {result?.error && (
          <p
            className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
            role="alert"
          >
            {result.error}
          </p>
        )}

        {result?.success && result.paperId && (
          <div
            className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-900"
            role="status"
          >
            <p className="font-semibold">
              {result.isPublished ? "Paper published." : "Draft saved."}
            </p>
            {result.isPublished && (
              <Link
                to={`/practice/${result.paperId}`}
                className="mt-1 inline-flex min-h-10 items-center font-medium underline underline-offset-2"
              >
                Open the learner practice page
              </Link>
            )}
          </div>
        )}

        <Button type="button" onClick={onSave} disabled={isSaveDisabled}>
          {isSaving
            ? "Saving paper…"
            : publishImmediately
              ? "Save and publish paper"
              : "Save as draft"}
        </Button>
      </CardContent>
    </Card>
  );
}
