import { createAuthClient } from "better-auth/react" // make sure to import from better-auth/react
import { redirect } from "react-router";
import type { Session } from "./auth-types";

declare global {
  interface Window {
    __MY_STUDIES_CONFIG__?: {
      betterAuthUrl: string;
    };
  }
}

const baseURL =
  typeof window === "undefined"
    ? process.env.BETTER_AUTH_URL || process.env.VITE_BETTER_AUTH_URL
    : window.__MY_STUDIES_CONFIG__?.betterAuthUrl;

if (!baseURL) {
  throw new Error("BETTER_AUTH_URL or VITE_BETTER_AUTH_URL is not defined in the runtime environment.");
}

console.log("Auth Client Base URL:", baseURL);

export const authClient = createAuthClient({

  baseURL,
  fetchOptions: { credentials: "include" },

})

export const { useSession, signIn, signOut, signUp, requestPasswordReset, resetPassword, updateUser } = authClient;

export async function requireAuth(request: Request): Promise<Session> {
  const headers = new Headers();
  const cookie = request.headers.get("cookie");
  if (cookie) headers.set("cookie", cookie);

  const response = await authClient.getSession({
    fetchOptions: { headers },
  });

  if (response.error) {
    if (response.error.status === 401) {
      throw redirectToSignIn(request);
    }
    throw new Error(
      `Session verification failed with status ${response.error.status}.`,
    );
  }

  const session = response.data;
  if (!session) {
    throw redirectToSignIn(request);
  }

  const user = session.user as typeof session.user & { role?: unknown };
  if (typeof user.role !== "string") {
    throw new Error("Session verification returned a user without a role.");
  }

  return session as Session;
}

export async function getSafeSession(request: Request): Promise<Session | null> {
  const headers = new Headers();
  const cookie = request.headers.get("cookie");
  if (cookie) headers.set("cookie", cookie);

  const response = await authClient.getSession({
    fetchOptions: { headers },
  });

  if (response.error) {
    if (response.error.status === 401) {
      return null;
    }
    throw new Error(
      `Session verification failed with status ${response.error.status}.`,
    );
  }
  const session = response.data;
  if (!session) {
    return null;
  }

  const user = session.user as typeof session.user & { role?: unknown };
  if (typeof user.role !== "string") {
    throw new Error("Session verification returned a user without a role.");
  }

  return session as Session;
}

export function isProfileOwner(profile: { userId: string }, session: any) {
  return session?.user?.id === profile.userId;
}

function redirectToSignIn(request: Request) {
  const url = new URL(request.url);
  const redirectTo = `${url.pathname}${url.search}`;
  return redirect(`/sign-in?redirect=${encodeURIComponent(redirectTo)}`);
}