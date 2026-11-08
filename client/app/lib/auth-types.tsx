import { authClient } from "./auth-client";

type InferredSession = typeof authClient.$Infer.Session;

export type Session = Omit<InferredSession, "user"> & {
	user: InferredSession["user"] & {
		role: string | null | undefined;
	};
};

/*
*type AuthSession = {
 session: {
 id: string;
 createdAt: Date;
 updatedAt: Date;
 userId: string;
 expiresAt: Date;
 token: string;
 ipAddress?: string | null | undefined;
 userAgent?: string | null | undefined;
 };
 user: {
 id: string;
 createdAt: Date;
 updatedAt: Date;
 email: string;
 emailVerified: boolean;
 name: string;
 image?: string | null | undefined;
 role: string | null | undefined;
 };
}

type Session = {
 user: StripEmptyObjects<{
 id: string;
 createdAt: Date;
 updatedAt: Date;
 email: string;
 emailVerified: boolean;
 name: string;
 image?: string | null | undefined;
 }>;
 session: StripEmptyObjects<{
 id: string;
 createdAt: Date;
 updatedAt: Date;
 userId: string;
 expiresAt: Date;
 token: string;
 ipAddress?: string | null | undefined;
 userAgent?: string | null | undefined;
 }>;
}
 */