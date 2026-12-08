import { useState } from "react";
import { Link } from "react-router";
import {
  ArrowLeft,
  LockKeyhole,
  Shield,
  UserRound,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import { ProfileSettingsForm } from "./profile-settings-form";
import { PrivacySettingsForm } from "./privacy-settings-form";
import { SecuritySettingsPanel } from "./security-settings-panel";
import type { ProfileCompletion, SettingsProfile } from "./settings-types";

type SettingsSection = "profile" | "privacy" | "security";

const sections: {
  id: SettingsSection;
  label: string;
  description: string;
  icon: typeof UserRound;
}[] = [
  {
    id: "profile",
    label: "Study profile",
    description: "Your details and subjects",
    icon: UserRound,
  },
  {
    id: "privacy",
    label: "Privacy",
    description: "What other students can see",
    icon: Shield,
  },
  {
    id: "security",
    label: "Security",
    description: "Email and signed-in devices",
    icon: LockKeyhole,
  },
];

type SettingsScreenProps = {
  user: { email: string };
  profile: SettingsProfile;
  completion: ProfileCompletion;
};

export function SettingsScreen({
  user,
  profile,
  completion,
}: SettingsScreenProps) {
  const [activeSection, setActiveSection] =
    useState<SettingsSection>("profile");

  const sectionLabel =
    sections.find((section) => section.id === activeSection)?.label ??
    "Study profile";

  return (
    <main className="min-h-screen bg-background px-4 py-8 sm:px-6 lg:py-12">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 border-b border-border pb-7 sm:mb-10">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="-ml-3 mb-5 min-h-11 text-muted-foreground"
          >
            <Link to={`/profile/${profile.username}`}>
              <ArrowLeft aria-hidden="true" />
              Back to profile
            </Link>
          </Button>

          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="mb-2 text-sm font-medium text-primary">
                Account and study profile
              </p>
              <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Settings
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
                Keep your student profile current and choose how you connect
                with other learners.
              </p>
            </div>

            <div className="w-full border-l-2 border-secondary pl-4 md:max-w-64">
              <div className="mb-2 flex items-center justify-between gap-4 text-sm">
                <span className="font-medium">Profile progress</span>
                <span className="tabular-nums text-muted-foreground">
                  {completion.score}%
                </span>
              </div>
              <div
                className="h-1.5 overflow-hidden bg-accent/50"
                role="progressbar"
                aria-label="Profile completion"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={completion.score}
              >
                <div
                  className="h-full bg-secondary transition-[width]"
                  style={{ width: `${completion.score}%` }}
                />
              </div>
            </div>
          </div>
        </header>

        <div className="grid items-start gap-8 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-12">
          <aside className="space-y-6">
            <div className="flex items-center gap-3 border-l-2 border-primary py-2 pl-4">
              <Avatar className="size-12 rounded-md">
                <AvatarImage
                  src={profile.avatarUrl ?? undefined}
                  alt=""
                />
                <AvatarFallback className="rounded-md bg-primary/10 font-semibold text-primary">
                  {profile.displayName.trim().charAt(0).toUpperCase() || "S"}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {profile.displayName}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  @{profile.username}
                </p>
              </div>
            </div>

            <nav aria-label="Settings sections">
              <ul className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
                {sections.map((section) => {
                  const Icon = section.icon;
                  const isActive = activeSection === section.id;

                  return (
                    <li key={section.id} className="shrink-0 lg:shrink">
                      <button
                        type="button"
                        aria-current={isActive ? "page" : undefined}
                        onClick={() => setActiveSection(section.id)}
                        className={`flex min-h-12 w-full items-center gap-3 border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                          isActive
                            ? "border-primary/20 bg-primary text-primary-foreground"
                            : "border-transparent text-muted-foreground hover:border-border hover:bg-card hover:text-foreground"
                        }`}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">
                            {section.label}
                          </span>
                          <span
                            className={`hidden text-xs lg:block ${
                              isActive
                                ? "text-primary-foreground/75"
                                : "text-muted-foreground"
                            }`}
                          >
                            {section.description}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="hidden border-t border-border pt-5 lg:block">
              <p className="text-xs text-muted-foreground">Signed in as</p>
              <p className="mt-1 break-all text-sm font-medium text-foreground">
                {user.email}
              </p>
            </div>
          </aside>

          <section
            aria-labelledby="settings-section-title"
            className="min-w-0"
          >
            <div className="mb-5">
              <h2
                id="settings-section-title"
                className="font-heading text-xl font-semibold tracking-tight text-foreground"
              >
                {sectionLabel}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {activeSection === "profile" &&
                  "These details help classmates recognize and find you."}
                {activeSection === "privacy" &&
                  "Choose what appears on your public student profile."}
                {activeSection === "security" &&
                  "Keep your email verified and review where you are signed in."}
              </p>
            </div>

            {activeSection === "profile" && (
              <ProfileSettingsForm profile={profile} />
            )}
            {activeSection === "privacy" && (
              <PrivacySettingsForm profile={profile} />
            )}
            {activeSection === "security" && <SecuritySettingsPanel />}
          </section>
        </div>
      </div>
    </main>
  );
}
