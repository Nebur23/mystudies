import { useState } from "react";
import { Link } from "react-router";
import { Laptop, LoaderCircle, MailCheck, Smartphone } from "lucide-react";
import { UAParser } from "ua-parser-js";
import useSWR from "swr";
import { authClient, useSession } from "~/lib/auth-client";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { toast } from "sonner";

export function SecuritySettingsPanel() {
  const { data: session, isPending: sessionPending } = useSession();
  const [verificationPending, setVerificationPending] = useState(false);
  const [terminatingSessionId, setTerminatingSessionId] = useState<
    string | null
  >(null);
  const {
    data: activeSessions,
    error: sessionsError,
    isLoading: sessionsLoading,
    mutate: refreshSessions,
  } = useSWR("settings-active-sessions", async () => {
    const response = await authClient.listSessions();
    if (response.error) {
      throw new Error(response.error.message);
    }
    return response.data ?? [];
  });

  async function resendVerificationEmail() {
    const email = session?.user.email;
    if (!email) {
      toast.error("Your account email could not be loaded.");
      return;
    }

    try {
      await authClient.sendVerificationEmail(
        { email },
        {
          onRequest() {
            setVerificationPending(true);
          },
          onError(context) {
            toast.error(context.error.message);
            setVerificationPending(false);
          },
          onSuccess() {
            toast.success("Verification email sent.");
            setVerificationPending(false);
          },
        },
      );
    } catch (error) {
      setVerificationPending(false);
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not send the verification email.",
      );
    }
  }

  async function revokeSession(id: string, token: string) {
    setTerminatingSessionId(id);
    try {
      const response = await authClient.revokeSession({ token });
      if (response.error) {
        toast.error(response.error.message);
        return;
      }

      await refreshSessions();
      toast.success("Session signed out.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not sign out that device.",
      );
    } finally {
      setTerminatingSessionId(null);
    }
  }

  return (
    <div className="space-y-5">
      {!sessionPending && session && !session.user.emailVerified && (
        <Alert className="rounded-lg border-amber-500/30 bg-amber-500/5">
          <MailCheck aria-hidden="true" />
          <AlertTitle>Verify your email address</AlertTitle>
          <AlertDescription className="mt-1 flex flex-col items-start gap-3">
            <span>
              Confirm {session.user.email} to keep account recovery available.
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={resendVerificationEmail}
              disabled={verificationPending}
              className="min-h-11"
            >
              {verificationPending && (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              )}
              {verificationPending
                ? "Sending..."
                : "Resend verification email"}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <Card className="rounded-lg border-border shadow-none">
        <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
          <CardTitle className="text-base">Signed-in devices</CardTitle>
          <p className="text-sm text-muted-foreground">
            Sign out of any device you no longer use.
          </p>
        </CardHeader>
        <CardContent className="px-5 py-2 sm:px-7">
          {sessionsLoading ? (
            <p role="status" className="py-5 text-sm text-muted-foreground">
              Loading active sessions…
            </p>
          ) : sessionsError ? (
            <div className="flex flex-col items-start gap-3 py-5">
              <p role="alert" className="text-sm text-destructive">
                Could not load active sessions: {sessionsError.message}
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => void refreshSessions()}
                className="min-h-11"
              >
                Try again
              </Button>
            </div>
          ) : activeSessions?.length ? (
            <ul className="divide-y divide-border">
              {activeSessions.map((activeSession) => {
                const parser = new UAParser(activeSession.userAgent ?? "");
                const device = parser.getDevice();
                const browser = parser.getBrowser().name;
                const operatingSystem = parser.getOS().name;
                const isCurrentSession =
                  activeSession.id === session?.session.id;

                return (
                  <li
                    key={activeSession.id}
                    className="flex items-center gap-3 py-4 first:pt-4"
                  >
                    <div className="flex size-10 shrink-0 items-center justify-center bg-muted text-muted-foreground">
                      {device.type === "mobile" || device.type === "tablet" ? (
                        <Smartphone className="size-4" aria-hidden="true" />
                      ) : (
                        <Laptop className="size-4" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {device.model || operatingSystem || "Unknown device"}
                        {browser ? ` · ${browser}` : ""}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {isCurrentSession
                          ? "This device"
                          : activeSession.userAgent
                            ? operatingSystem || "Signed in"
                            : "Device details unavailable"}
                      </p>
                    </div>
                    {isCurrentSession ? (
                      <span className="border border-border px-2.5 py-1 text-xs font-medium">
                        Current
                      </span>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={
                          !session?.session.id ||
                          terminatingSessionId === activeSession.id
                        }
                        onClick={() =>
                          void revokeSession(
                            activeSession.id,
                            activeSession.token,
                          )
                        }
                        className="min-h-11"
                      >
                        {terminatingSessionId === activeSession.id ? (
                          <LoaderCircle
                            className="animate-spin"
                            aria-hidden="true"
                          />
                        ) : null}
                        Sign out
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-5 text-sm text-muted-foreground">
              No active sessions were returned for this account.
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-lg border-border shadow-none">
        <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
          <CardTitle className="text-base">Password</CardTitle>
          <p className="text-sm text-muted-foreground">
            Reset your password if you need to choose a new one.
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <p className="text-sm text-muted-foreground">
            We’ll send a password reset link to your account email.
          </p>
          <Button asChild variant="outline" className="min-h-11">
            <Link to="/request-reset-password">Reset password</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
