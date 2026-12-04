import { and, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { UTApi } from "uploadthing/server";
import { db } from "~/db";
import { practiceFigureUpload } from "~/db/schema/quiz";
import { requireAuth } from "~/lib/auth-client";
import type { Route } from "./+types/api.practice.figures";

const cleanupRequestSchema = z.object({
  fileKeys: z.array(z.string().min(1)).min(1).max(500),
}).superRefine(({ fileKeys }, context) => {
  if (new Set(fileKeys).size !== fileKeys.length) {
    context.addIssue({
      code: "custom",
      message: "File keys must be unique.",
      path: ["fileKeys"],
    });
  }
});

export function headers() {
  return { "Cache-Control": "no-store" };
}

export async function action({ request }: Route.ActionArgs) {
  const session = await requireAuth(request);

  let requestBody: unknown;
  try {
    requestBody = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = cleanupRequestSchema.safeParse(requestBody);
  if (!parsed.success) {
    return Response.json({ error: "Invalid file cleanup request." }, { status: 400 });
  }

  const ownedUploads = await db
    .select({ fileKey: practiceFigureUpload.fileKey })
    .from(practiceFigureUpload)
    .where(and(
      eq(practiceFigureUpload.uploadedBy, session.user.id),
      isNull(practiceFigureUpload.practicePaperId),
      inArray(practiceFigureUpload.fileKey, parsed.data.fileKeys),
    ));

  if (ownedUploads.length !== parsed.data.fileKeys.length) {
    return Response.json({ error: "One or more files are not owned by you or are already attached to a paper." }, { status: 403 });
  }

  const fileKeys = ownedUploads.map(({ fileKey }) => fileKey);
  const deletion = await new UTApi().deleteFiles(fileKeys);
  if (!deletion.success || deletion.deletedCount !== fileKeys.length) {
    throw new Error(`UploadThing deleted ${deletion.deletedCount} of ${fileKeys.length} practice figures.`);
  }

  await db
    .delete(practiceFigureUpload)
    .where(and(
      eq(practiceFigureUpload.uploadedBy, session.user.id),
      isNull(practiceFigureUpload.practicePaperId),
      inArray(practiceFigureUpload.fileKey, fileKeys),
    ));

  return Response.json({ deletedCount: fileKeys.length });
}
