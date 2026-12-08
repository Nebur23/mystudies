import { data as routeData, redirect } from "react-router";
import { eq, and } from "drizzle-orm";
import { db } from "~/db";
import { studentProfile } from "~/db/schema/social";
import { calculateProfileCompletion, generateUsername } from "~/utils/profileCompletion";
import { z } from "zod";
import type { Route } from "./+types/api.profile.update";
import { formatZodErrors } from "~/utils/zod";
import { deleteUploadThingFiles } from "~/utils/uploadthing-delete";
import { requireAuth, updateUser } from "~/lib/auth-client";

// ─── Coercion helpers ─────────────────────────────────────────────────────────
//
// FormData serialises everything to strings. These transformers teach Zod how
// to safely coerce each non-string type that arrives from the wire.

/** "true" | "false" | "1" | "0"  →  boolean */
const booleanFromString = z
  .union([z.boolean(), z.enum(["true", "false", "1", "0", "on"])])
  .transform((v) => v === true || v === "true" || v === "1" || v === "on");

/** "2026" | 2026  →  number */
const numberFromString = z.union([z.number(), z.string()]).transform(Number);

/**
 * subjects arrive as either:
 *   - a real string[]  (JSON.stringify path)
 *   - a comma-joined string  "Mathematics,Physics"  (FormData path)
 *   - a single string  "Mathematics"
 */
const arrayFromString = z
  .union([z.array(z.string()), z.string()])
  .transform((v) =>
    Array.isArray(v)
      ? v
      : v
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
  );

// ─── Schema ───────────────────────────────────────────────────────────────────

const updateProfileSchema = z.object({
  // Identity
  displayName: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters")
    .max(50)
    .optional(),
  username: z
    .string()
    .trim()
    .regex(
      /^[a-zA-Z0-9_]{3,20}$/,
      "Username must be 3–20 characters using only letters, numbers, or underscores",
    )
    .optional(),
  bio: z.string().trim().max(200).optional(),

  // Academic
  level: z.enum(["olevel", "alevel"]).optional(),
  school: z.string().max(100).optional(),
  region: z
    .union([
      z.enum([
        "adamawa",
        "centre",
        "east",
        "far_north",
        "littoral",
        "north",
        "northwest",
        "south",
        "southwest",
        "west",
      ]),
      z.literal(""),
    ])
    .transform((value) => (value === "" ? null : value))
    .optional(),
  subjects: arrayFromString.optional(),
  targetExamYear: numberFromString.pipe(z.number().min(2024).max(2030)).optional(),

  // Privacy — all arrive as strings from FormData
  isPublic: booleanFromString.optional(),
  showStats: booleanFromString.optional(),
  showSubjects: booleanFromString.optional(),
  showBadges: booleanFromString.optional(),
  allowDirectMessages: booleanFromString.optional(),
  allowFriendRequests: booleanFromString.optional(),

  // Social
  socialLinks: z
    .object({
      whatsapp: z.string().url().optional().or(z.literal("")),
      instagram: z.string().url().optional().or(z.literal("")),
      tiktok: z.string().url().optional().or(z.literal("")),
    })
    .optional(),
  avatarUrl: z.string().url().optional(),
  coverImageUrl: z.string().url().optional(),

  // Onboarding override
  markAsComplete: z.literal("true").optional(),
  settingsRequest: z.literal("true").optional(),
});



// ─── Action ───────────────────────────────────────────────────────────────────

export async function action({ request }: Route.ActionArgs) {
  const session = await requireAuth(request);

  const formData = await request.formData();

  // console.log("Received form data:", Object.fromEntries(formData.entries())); // Debug log to inspect incoming data

  const rawData = Object.fromEntries(formData);

  // ── Validation ──────────────────────────────────────────────────────────────
  const validated = updateProfileSchema.safeParse(rawData);

  if (!validated.success) {
    return routeData(
      {
        errors: formatZodErrors(validated.error.flatten().fieldErrors),
        message: "Please fix the errors below before continuing.",
      },
      { status: 400 },
    );
  }

  const data = validated.data;
  const { settingsRequest, markAsComplete, ...profileData } = data;

  // console.log("Validated data:", data); // Debug log to inspect validated data

  // ── Username uniqueness ─────────────────────────────────────────────────────
  if (data.username) {
    const existing = await db.query.studentProfile.findFirst({
      where: and(
        eq(studentProfile.username, data.username),
        // Exclude the current user so they can re-save their own username
      ),
    });
    if (existing && existing.userId !== session.user.id) {
      return routeData(
        {
          errors: { username: `@${data.username}: This username is already taken. Please choose another.` },
          message: "Username unavailable.",
        },
        { status: 409 },
      );
    }
  }

  // ── Build update payload ────────────────────────────────────────────────────
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const updateData: Record<string, any> = {
    ...profileData,
    updatedAt: new Date(),
  };

  // Strip empty social link strings so we don't persist blank URLs
  if (data.socialLinks) {
    updateData.socialLinks = Object.fromEntries(
      Object.entries(data.socialLinks).filter(([, v]) => v && v !== ""),
    );
  }

  let previousAvatarUrl: string | null | undefined;
  if (data.avatarUrl) {
    const profile = await db.query.studentProfile.findFirst({
      where: eq(studentProfile.userId, session.user.id),
      columns: { avatarUrl: true },
    });
    previousAvatarUrl = profile?.avatarUrl;
  }

  // ── Upsert ──────────────────────────────────────────────────────────────────
  await db
    .insert(studentProfile)
    .values({
      userId: session.user.id,
      level: "olevel", // safe default; overwritten by updateData if present
      displayName: session.user.name || "Student",
      username: generateUsername(session.user.name || "student"),
      ...updateData,
      createdAt: new Date(),
    })
    .onConflictDoUpdate({
      target: studentProfile.userId,
      set: updateData,
    });

  let avatarSyncFailed = false;
  let avatarCleanupFailed = false;

  if (data.avatarUrl) {
    const requestHeaders = new Headers();
    const cookie = request.headers.get("cookie");
    const origin = request.headers.get("origin");
    if (cookie) requestHeaders.set("cookie", cookie);
    if (origin) requestHeaders.set("origin", origin);

    const userUpdate = await updateUser({
      image: data.avatarUrl,
      fetchOptions: { headers: requestHeaders },
    });
    avatarSyncFailed = Boolean(userUpdate.error);
  }

  if (
    data.avatarUrl &&
    previousAvatarUrl &&
    previousAvatarUrl !== data.avatarUrl &&
    previousAvatarUrl.includes("yu7tr24azt.ufs.sh") &&
    !avatarSyncFailed
  ) {
    try {
      await deleteUploadThingFiles(previousAvatarUrl);
    } catch {
      avatarCleanupFailed = true;
    }
  }



  // ── Auto-complete onboarding if threshold reached ───────────────────────────
  const updatedProfile = await db.query.studentProfile.findFirst({
    where: eq(studentProfile.userId, session.user.id),
  });

  if (updatedProfile && !updatedProfile.onboardCompletedAt) {
    const completion = calculateProfileCompletion(updatedProfile);
    const shouldComplete = completion.isComplete || markAsComplete === "true";

    if (shouldComplete) {
      await db
        .update(studentProfile)
        .set({ onboardCompletedAt: new Date() })
        .where(eq(studentProfile.userId, session.user.id));
    }
  }

  // ── Redirect ────────────────────────────────────────────────────────────────
  const finalProfile = await db.query.studentProfile.findFirst({
    where: eq(studentProfile.userId, session.user.id),
  });


  if (settingsRequest === "true") {
    return routeData(
      {
        success: true,
        message: "Settings saved successfully.",
        warning: [
          avatarSyncFailed &&
            "The account photo could not be synchronized.",
          avatarCleanupFailed &&
            "The previous profile photo could not be removed.",
        ]
          .filter(Boolean)
          .join(" ") || undefined,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (avatarSyncFailed) {
    return routeData(
      {
        message: "The account photo could not be synchronized.",
      },
      { status: 502 },
    );
  }

  if (avatarCleanupFailed) {
    return routeData(
      { message: "The previous profile photo could not be removed." },
      { status: 502 },
    );
  }

  return redirect(`/profile/${finalProfile?.username ?? "me"}`);
}

export function headers() {
  return { "Cache-Control": "no-store" };
}
