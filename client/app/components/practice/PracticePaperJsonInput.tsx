import { AlertCircle, Eye, FileJson2, Upload } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { samplePracticeQuestions } from "~/utils/practice-paper-authoring";

type PracticePaperJsonInputProps = {
  jsonText: string;
  fileName: string | null;
  errors: string[];
  isReadingFile: boolean;
  disabled?: boolean;
  onJsonChange: (value: string) => void;
  onFileSelected: (file: File | undefined) => void;
  onPreview: () => void;
};

export function PracticePaperJsonInput({
  jsonText,
  fileName,
  errors,
  isReadingFile,
  disabled = false,
  onJsonChange,
  onFileSelected,
  onPreview,
}: PracticePaperJsonInputProps) {
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileJson2 size={18} aria-hidden="true" />
            Question JSON
          </CardTitle>
        </CardHeader>
        <CardContent className="v-stack gap-4">
          <div className="h-stack flex-wrap items-center gap-3">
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
                disabled={isReadingFile || disabled}
                onChange={(event) => {
                  onFileSelected(event.currentTarget.files?.[0]);
                  event.currentTarget.value = "";
                }}
              />
            </label>
            {fileName && (
              <span className="min-w-0 break-all text-sm text-muted-foreground">{fileName}</span>
            )}
          </div>

          <label htmlFor="question-json" className="sr-only">
            Paste a JSON array of questions
          </label>
          <textarea
            id="question-json"
            value={jsonText}
            onChange={(event) => onJsonChange(event.target.value)}
            placeholder={samplePracticeQuestions}
            spellCheck={false}
            aria-invalid={errors.length > 0}
            disabled={disabled}
            className="min-h-72 w-full rounded-xl border border-border bg-background px-4 py-3 font-mono text-xs leading-5 text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
          <p className="text-xs leading-5 text-muted-foreground">
            Add up to 50 questions. You can save a draft with fewer; publishing requires all 50.
            {" "}
            Required fields: id, question, options, correctAnswer (zero-based option index),
            and solution. Add a matching <code>[[figure:id]]</code> placeholder in question or
            solution text. Upload its image in the preview and the figure array is filled in for you.
          </p>

          <Button
            type="button"
            onClick={onPreview}
            disabled={isReadingFile || disabled || !jsonText.trim()}
          >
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
            <ul className="v-stack gap-2 text-sm text-destructive" role="alert">
              {errors.map((error, index) => <li key={`${index}-${error}`}>{error}</li>)}
            </ul>
          </CardContent>
        </Card>
      )}
    </>
  );
}
