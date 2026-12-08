import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ImagePlus, Loader2, Upload } from "lucide-react";
import type { PracticeFigure } from "~/db/schema/quiz";
import { deleteUnattachedPracticeFigures } from "~/utils/practice-figure-cleanup";
import { useCompressedUpload } from "~/utils/uploadthing";

type PracticeFigureUploaderProps = {
  figureId: string;
  figure?: PracticeFigure;
  onUploaded: (figure: PracticeFigure) => void;
  onFileRemoved: (fileKey: string) => void;
  onUploadingChange: (isUploading: boolean) => void;
  disabled?: boolean;
};

const MAX_FILE_SIZE = 8 * 1024 * 1024;

export function PracticeFigureUploader({
  figureId,
  figure,
  onUploaded,
  onFileRemoved,
  onUploadingChange,
  disabled = false,
}: PracticeFigureUploaderProps) {
  const [error, setError] = useState<string | null>(null);
  const [isCleaningUp, setIsCleaningUp] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const { startUpload, isUploading } = useCompressedUpload("practiceFigureUploader", {
    onUploadError: (uploadError) => setError(uploadError.message),
  });
  const isUploadBusy = isProcessing || isUploading || isCleaningUp;
  const isBusy = disabled || isUploadBusy;
  const reportedUploading = useRef(false);

  useEffect(() => {
    if (reportedUploading.current === isUploadBusy) return;
    reportedUploading.current = isUploadBusy;
    onUploadingChange(isUploadBusy);
  }, [isUploadBusy, onUploadingChange]);

  useEffect(() => () => {
    if (reportedUploading.current) onUploadingChange(false);
  }, [onUploadingChange]);

  const uploadFigure = async (file: File | undefined) => {
    if (!file) return;
    setError(null);

    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("Image must be 8 MB or smaller.");
      return;
    }

    setIsProcessing(true);
    try {
      const uploadedFiles = await startUpload([file]);
      const uploadedFile = uploadedFiles?.[0];
      if (!uploadedFile?.ufsUrl) {
        setError("Upload completed without returning an image URL.");
        return;
      }

      onUploaded({
        id: figureId,
        url: uploadedFile.ufsUrl,
        fileKey: uploadedFile.key,
        alt: file.name,
      });
      if (figure?.fileKey) {
        setIsCleaningUp(true);
        try {
          await deleteUnattachedPracticeFigures([figure.fileKey]);
          onFileRemoved(figure.fileKey);
        } catch (cleanupError) {
          setError(
            cleanupError instanceof Error
              ? `The new image is attached, but the previous image could not be removed: ${cleanupError.message}`
              : "The new image is attached, but the previous image could not be removed.",
          );
        } finally {
          setIsCleaningUp(false);
        }
      }
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Image upload failed. Please try again.",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-border p-3">
      {figure ? (
        <img
          src={figure.url}
          alt={figure.alt ?? figure.caption ?? `Preview for ${figureId}`}
          className="size-14 rounded-md border border-border object-cover"
        />
      ) : (
        <span className="flex size-14 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <ImagePlus size={20} aria-hidden="true" />
        </span>
      )}

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">Figure: {figureId}</p>
        <p className="text-xs text-muted-foreground">
          {figure ? "Image attached; select another to replace it." : "Attach an image to this placeholder."}
        </p>
        {error && <p className="mt-1 text-xs text-destructive" role="alert">{error}</p>}
      </div>

      <label className={`inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted ${isBusy ? "pointer-events-none opacity-60" : ""}`}>
        {isUploadBusy ? (
          <Loader2 size={14} aria-hidden="true" className="animate-spin" />
        ) : figure ? (
          <CheckCircle2 size={14} aria-hidden="true" />
        ) : (
          <Upload size={14} aria-hidden="true" />
        )}
        {isCleaningUp
          ? "Cleaning up…"
          : isUploadBusy
            ? "Uploading…"
            : disabled
              ? "Saved"
              : figure
                ? "Replace image"
                : "Upload image"}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={isBusy}
          onChange={(event) => {
            void uploadFigure(event.currentTarget.files?.[0]);
            event.currentTarget.value = "";
          }}
        />
      </label>
    </div>
  );
}
