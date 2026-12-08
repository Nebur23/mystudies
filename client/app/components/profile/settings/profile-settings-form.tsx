import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { Camera, Check, LoaderCircle, Save, X } from "lucide-react";
import { useFetcher } from "react-router";
import type { action as updateProfileAction } from "~/routes/api.profile.update";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { toast } from "sonner";
import { useCompressedUpload } from "~/utils/uploadthing";
import type { SettingsProfile } from "./settings-types";

type Props = {
  profile: SettingsProfile;
};

const regions = [
  ["adamawa", "Adamawa"],
  ["centre", "Centre"],
  ["east", "East"],
  ["far_north", "Far North"],
  ["littoral", "Littoral"],
  ["north", "North"],
  ["northwest", "Northwest"],
  ["south", "South"],
  ["southwest", "Southwest"],
  ["west", "West"],
] as const;

function getErrorMessages(errors: unknown): string[] {
  if (!errors || typeof errors !== "object") return [];

  return Object.values(errors).flatMap((value) => {
    if (typeof value === "string") return [value];
    if (Array.isArray(value)) {
      return value.filter((message): message is string => typeof message === "string");
    }
    return [];
  });
}

export function ProfileSettingsForm({ profile }: Props) {
  const fetcher = useFetcher<typeof updateProfileAction>();
  const { startUpload } = useCompressedUpload("imageUploader");
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const isPending = fetcher.state !== "idle" || isUploading;
  const isSuccess =
    fetcher.data !== undefined &&
    "success" in fetcher.data &&
    fetcher.data.success === true;

  useEffect(
    function clearUploadedImage() {
      if (fetcher.state === "idle" && isSuccess) {
        setImage(null);
        setImagePreview(null);
      }
    },
    [fetcher.data, fetcher.state, isSuccess],
  );

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      event.currentTarget.value = "";
      setImage(null);
      setImagePreview(null);
      toast.error("Choose a JPG, PNG, or WebP image.");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      event.currentTarget.value = "";
      setImage(null);
      setImagePreview(null);
      toast.error("The profile photo must be 8 MB or smaller.");
      return;
    }

    setImage(file);
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(typeof reader.result === "string" ? reader.result : null);
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.delete("avatarFile");

    if (image) {
      setIsUploading(true);
      try {
        const uploaded = await startUpload([image]);
        const avatarUrl = uploaded?.[0]?.ufsUrl;
        if (!avatarUrl) {
          throw new Error("The profile photo upload did not return a URL.");
        }
        formData.set("avatarUrl", avatarUrl);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Could not upload the profile photo.";
        toast.error(message);
        return;
      } finally {
        setIsUploading(false);
      }
    }

    formData.set("settingsRequest", "true");
    fetcher.submit(formData, {
      method: "post",
      action: "/api/profile/update",
    });
  }

  const message =
    fetcher.data &&
    "message" in fetcher.data &&
    typeof fetcher.data.message === "string"
      ? fetcher.data.message
      : undefined;
  const warning =
    fetcher.data &&
    "warning" in fetcher.data &&
    typeof fetcher.data.warning === "string"
      ? fetcher.data.warning
      : undefined;
  const validationMessages =
    fetcher.data && "errors" in fetcher.data
      ? getErrorMessages(fetcher.data.errors)
      : [];

  return (
    <Card className="rounded-lg border-border shadow-none">
      <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
        <CardTitle className="text-base">Personal information</CardTitle>
        <p className="text-sm text-muted-foreground">
          Update your public name and the details of what you study.
        </p>
      </CardHeader>
      <CardContent className="px-5 py-6 sm:px-7">
        <fetcher.Form
          method="post"
          action="/api/profile/update"
          onSubmit={handleSubmit}
          className="space-y-7"
        >
          <input type="hidden" name="settingsRequest" value="true" />

          <div className="flex flex-wrap items-center gap-4 border-b border-border pb-6">
            <Avatar className="size-16 rounded-md">
              <AvatarImage
                src={imagePreview ?? profile.avatarUrl ?? undefined}
                alt=""
              />
              <AvatarFallback className="rounded-md bg-primary/10 text-lg font-semibold text-primary">
                {profile.displayName.trim().charAt(0).toUpperCase() || "S"}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Profile photo</p>
              <p className="mt-1 text-xs text-muted-foreground">
                JPG, PNG, or WebP. Maximum file size: 8 MB.
              </p>
              {image && (
                <p className="mt-1 truncate text-xs text-primary">
                  Selected: {image.name}
                </p>
              )}
            </div>
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 border border-border px-3 text-sm font-medium hover:bg-muted focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
              <Camera className="size-4" aria-hidden="true" />
              Choose photo
              <input
                type="file"
                name="avatarFile"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                className="sr-only"
                aria-label="Choose a new profile photo"
              />
            </label>
            {image && (
              <Button
                type="button"
                variant="ghost"
                className="min-h-11"
                onClick={() => {
                  setImage(null);
                  setImagePreview(null);
                }}
              >
                <X className="size-4" aria-hidden="true" />
                Clear
              </Button>
            )}
          </div>

          <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor="settings-display-name"
                className="text-sm font-medium"
              >
                Display name
              </label>
              <Input
                id="settings-display-name"
                name="displayName"
                defaultValue={profile.displayName}
                minLength={2}
                maxLength={50}
                autoComplete="name"
                required
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="settings-username"
                className="text-sm font-medium"
              >
                Username
              </label>
              <div className="flex h-10 items-center border border-input bg-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                <span
                  className="border-r border-input px-3 text-sm text-muted-foreground"
                  aria-hidden="true"
                >
                  @
                </span>
                <input
                  id="settings-username"
                  name="username"
                  defaultValue={profile.username}
                  minLength={3}
                  maxLength={20}
                  pattern="[A-Za-z0-9_]{3,20}"
                  autoComplete="username"
                  required
                  aria-describedby="settings-username-help"
                  className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none"
                />
              </div>
              <p
                id="settings-username-help"
                className="text-xs text-muted-foreground"
              >
                3–20 letters, numbers, or underscores.
              </p>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="settings-bio" className="text-sm font-medium">
                  Short bio
                </label>
                <span className="text-xs text-muted-foreground">
                  Up to 200 characters
                </span>
              </div>
              <textarea
                id="settings-bio"
                name="bio"
                defaultValue={profile.bio ?? ""}
                rows={4}
                maxLength={200}
                className="w-full resize-y border border-input bg-background px-3 py-2.5 text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="settings-school" className="text-sm font-medium">
                School
              </label>
              <Input
                id="settings-school"
                name="school"
                defaultValue={profile.school ?? ""}
                maxLength={100}
                autoComplete="organization"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="settings-region" className="text-sm font-medium">
                Region
              </label>
              <select
                id="settings-region"
                name="region"
                defaultValue={profile.region ?? ""}
                className="h-10 w-full border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <option value="">Select a region</option>
                {regions.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <label
                htmlFor="settings-subjects"
                className="text-sm font-medium"
              >
                Subjects
              </label>
              <Input
                id="settings-subjects"
                name="subjects"
                defaultValue={(profile.subjects ?? []).join(", ")}
                placeholder="Mathematics, Physics, Chemistry"
                aria-describedby="settings-subjects-help"
              />
              <p
                id="settings-subjects-help"
                className="text-xs text-muted-foreground"
              >
                Separate subjects with commas. Leave blank to clear the list.
              </p>
            </div>
          </div>

          {message && (
            <p
              role={isSuccess ? "status" : "alert"}
              className={`flex items-center gap-2 text-sm ${
                isSuccess
                  ? "text-primary"
                  : "text-destructive"
              }`}
            >
              {isSuccess && (
                <Check className="size-4" aria-hidden="true" />
              )}
              {message}
            </p>
          )}
          {warning && (
            <p role="alert" className="text-sm text-amber-700">
              {warning}
            </p>
          )}
          {validationMessages.length > 0 && (
            <ul role="alert" className="list-inside list-disc text-sm text-destructive">
              {validationMessages.map((validationMessage, index) => (
                <li key={`${validationMessage}-${index}`}>
                  {validationMessage}
                </li>
              ))}
            </ul>
          )}

          <div className="flex justify-end border-t border-border pt-5">
            <Button type="submit" disabled={isPending} className="min-h-11">
              {isPending ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <Save aria-hidden="true" />
              )}
              {isUploading
                ? "Uploading photo..."
                : fetcher.state !== "idle"
                  ? "Saving..."
                  : "Save changes"}
            </Button>
          </div>
        </fetcher.Form>
      </CardContent>
    </Card>
  );
}
