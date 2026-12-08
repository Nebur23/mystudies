import { Check, LoaderCircle, Save } from "lucide-react";
import { useFetcher } from "react-router";
import type { action as updateProfileAction } from "~/routes/api.profile.update";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import type { SettingsProfile } from "./settings-types";

type Props = {
  profile: SettingsProfile;
};

const preferences = [
  {
    key: "isPublic",
    label: "Public profile",
    description: "Let other students find your profile in search.",
  },
  {
    key: "showStats",
    label: "Study progress",
    description: "Show completed papers, accuracy, and streaks.",
  },
  {
    key: "showSubjects",
    label: "Subjects",
    description: "Show the subjects you are preparing for.",
  },
  {
    key: "showBadges",
    label: "Achievements",
    description: "Display badges earned through your study activity.",
  },
  {
    key: "allowDirectMessages",
    label: "Direct messages",
    description: "Allow other students to message you.",
  },
  {
    key: "allowFriendRequests",
    label: "Connection requests",
    description: "Let other students send you connection requests.",
  },
] as const;

export function PrivacySettingsForm({ profile }: Props) {
  const fetcher = useFetcher<typeof updateProfileAction>();
  const isPending = fetcher.state !== "idle";
  const isSuccess =
    fetcher.data !== undefined &&
    "success" in fetcher.data &&
    fetcher.data.success === true;
  const message =
    fetcher.data &&
    "message" in fetcher.data &&
    typeof fetcher.data.message === "string"
      ? fetcher.data.message
      : undefined;

  return (
    <Card className="rounded-lg border-border shadow-none">
      <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
        <CardTitle className="text-base">Profile visibility</CardTitle>
        <p className="text-sm text-muted-foreground">
          These choices apply to what other students see on your profile.
        </p>
      </CardHeader>
      <CardContent className="px-5 py-2 sm:px-7">
        <fetcher.Form
          method="post"
          action="/api/profile/update"
          className="divide-y divide-border"
        >
          <input type="hidden" name="settingsRequest" value="true" />

          {preferences.map((preference) => (
            <div
              key={preference.key}
              className="flex min-h-[76px] items-center justify-between gap-5 py-4"
            >
              <div className="min-w-0">
                <label
                  htmlFor={`privacy-${preference.key}`}
                  className="cursor-pointer text-sm font-medium text-foreground"
                >
                  {preference.label}
                </label>
                <p
                  id={`privacy-${preference.key}-description`}
                  className="mt-1 text-sm leading-5 text-muted-foreground"
                >
                  {preference.description}
                </p>
              </div>
              <label
                htmlFor={`privacy-${preference.key}`}
                className="flex size-11 shrink-0 cursor-pointer items-center justify-center"
                aria-label={preference.label}
              >
                <input
                  type="hidden"
                  name={preference.key}
                  value="false"
                />
                <input
                  id={`privacy-${preference.key}`}
                  type="checkbox"
                  name={preference.key}
                  value="true"
                  defaultChecked={Boolean(profile[preference.key])}
                  aria-describedby={`privacy-${preference.key}-description`}
                  className="size-5 cursor-pointer accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                />
              </label>
            </div>
          ))}

          {message && (
            <p
              role={isSuccess ? "status" : "alert"}
              className={`py-4 text-sm ${
                isSuccess ? "text-primary" : "text-destructive"
              }`}
            >
              {isSuccess && (
                <Check
                  className="mr-2 inline size-4 align-text-bottom"
                  aria-hidden="true"
                />
              )}
              {message}
            </p>
          )}

          <div className="flex justify-end py-5">
            <Button type="submit" disabled={isPending} className="min-h-11">
              {isPending ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <Save aria-hidden="true" />
              )}
              {isPending ? "Saving..." : "Save privacy settings"}
            </Button>
          </div>
        </fetcher.Form>
      </CardContent>
    </Card>
  );
}
