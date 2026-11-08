import { createAuthClient } from "better-auth/react" // make sure to import from better-auth/react
import { redirect } from "react-router";
import type { Session } from "./auth-types";

if (!import.meta.env.VITE_BETTER_AUTH_URL) {
    throw new Error("VITE_BETTER_AUTH_URL is not defined in the environment variables.");
}

const baseURL = import.meta.env.VITE_BETTER_AUTH_URL;
console.log("Auth Client Base URL:", baseURL);

export const authClient = createAuthClient({
    //you can pass client configuration here
    //baseURL: "http://localhost:5173" // Base URL of your app, can also be set via env variable
    //baseURL: "https://mystudies-production.up.railway.app"
    baseURL, // Base URL of your app, can also be set via env variable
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