import { and, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "~/db";
import { practiceFigureUpload, practicePaper } from "~/db/schema/quiz";
import {
  findMissingPracticeFigures,
  practiceQuestionsSchema,
} from "~/lib/practice-question-schema";
import { MAX_PAPER_QUESTIONS } from "~/utils/practice-paper-authoring";
import { UTApi } from "uploadthing/server";

const uploadedFileKeysSchema = z.array(z.string().min(1)).max(500).refine(
  (keys) => new Set(keys).size === keys.length,
  "Uploaded image keys must be unique.",
);

const savePaperSchema = z.object({
  level: z.enum(["olevel", "alevel"]),
  subject: z.string().trim().min(1).max(80),
  year: z.number().int().min(1900).max(2100),
  paperNumber: z.number().int().min(1).max(20),
  isPublished: z.boolean(),
  questions: practiceQuestionsSchema.max(MAX_PAPER_QUESTIONS),
  uploadedFileKeys: uploadedFileKeysSchema.default([]),
});

export async function savePracticePaper(request: Request, userId: string) {
  let requestBody: unknown;
  try {
    requestBody = await request.json();
  } catch {
    return Response.json(
      { success: false, error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const result = savePaperSchema.safeParse(requestBody);
  if (!result.success) {
    return Response.json({
      success: false,
      error: result.error.issues.map((issue) => issue.message).join(" "),
    }, { status: 400 });
  }
  if (result.data.isPublished && result.data.questions.length !== MAX_PAPER_QUESTIONS) {
    return Response.json({
      success: false,
      error: `Published papers must contain exactly ${MAX_PAPER_QUESTIONS} questions.`,
    }, { status: 400 });
  }

  const missingFigures = findMissingPracticeFigures(result.data.questions);
  if (missingFigures.length > 0) {
    return Response.json({
      success: false,
      error: missingFigures.join(" "),
    }, { status: 400 });
  }

  const subjectSlug = result.data.subject
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (!subjectSlug) {
    return Response.json(
      { success: false, error: "Subject must contain letters or numbers." },
      { status: 400 },
    );
  }

  const paper = `paper${result.data.paperNumber}`;
  const paperId = `${result.data.level}-${subjectSlug}-${result.data.year}-${paper}`;
  const fileKeys = [...new Set(result.data.questions.flatMap((question) => [
    ...(question.questionFigures ?? []),
    ...(question.solutionFigures ?? []),
  ]).flatMap((figure) => figure.fileKey ? [figure.fileKey] : []))];
  const trackedFileKeys = result.data.uploadedFileKeys;
  const trackedFileKeySet = new Set(trackedFileKeys);

  if (fileKeys.some((fileKey) => !trackedFileKeySet.has(fileKey))) {
    return Response.json({
      success: false,
      error: "One or more attached images are not tracked by this draft. Re-upload those images before saving.",
    }, { status: 400 });
  }

  const ownedUploads = trackedFileKeys.length > 0
    ? await db
      .select({ fileKey: practiceFigureUpload.fileKey })
      .from(practiceFigureUpload)
      .where(and(
        eq(practiceFigureUpload.uploadedBy, userId),
        isNull(practiceFigureUpload.practicePaperId),
        inArray(practiceFigureUpload.fileKey, trackedFileKeys),
      ))
    : [];
  if (ownedUploads.length !== trackedFileKeys.length) {
    return Response.json({
      success: false,
      error: "One or more uploaded images are no longer available to this account. Refresh those images before saving.",
    }, { status: 400 });
  }

  const existingPaper = await db
    .select({ id: practicePaper.id })
    .from(practicePaper)
    .where(eq(practicePaper.id, paperId))
    .limit(1);
  if (existingPaper.length > 0) {
    return Response.json({
      success: false,
      error: "A paper with this level, subject, year, and paper number already exists.",
    }, { status: 409 });
  }

  const unusedFileKeys = trackedFileKeys.filter((fileKey) => !fileKeys.includes(fileKey));
  if (unusedFileKeys.length > 0) {
    const deletion = await new UTApi().deleteFiles(unusedFileKeys);
    if (!deletion.success || deletion.deletedCount !== unusedFileKeys.length) {
      throw new Error(
        `UploadThing deleted ${deletion.deletedCount} of ${unusedFileKeys.length} unused practice figures.`,
      );
    }
    await db
      .delete(practiceFigureUpload)
      .where(and(
        eq(practiceFigureUpload.uploadedBy, userId),
        isNull(practiceFigureUpload.practicePaperId),
        inArray(practiceFigureUpload.fileKey, unusedFileKeys),
      ));
  }

  const savedPaper = await db.transaction(async (tx) => {
    const [insertedPaper] = await tx
      .insert(practicePaper)
      .values({
        id: paperId,
        level: result.data.level,
        subject: subjectSlug,
        year: result.data.year,
        paper,
        questions: result.data.questions,
        isPublished: result.data.isPublished,
      })
      .onConflictDoNothing()
      .returning({ id: practicePaper.id });

    if (!insertedPaper) return null;

    if (fileKeys.length > 0) {
      const associatedUploads = await tx
        .update(practiceFigureUpload)
        .set({ practicePaperId: insertedPaper.id })
        .where(and(
          eq(practiceFigureUpload.uploadedBy, userId),
          isNull(practiceFigureUpload.practicePaperId),
          inArray(practiceFigureUpload.fileKey, fileKeys),
        ))
        .returning({ fileKey: practiceFigureUpload.fileKey });

      if (associatedUploads.length !== fileKeys.length) {
        throw new Error("Could not associate all uploaded figures with the practice paper.");
      }
    }

    return insertedPaper;
  });

  if (!savedPaper) {
    return Response.json({
      success: false,
      error: "A paper with this level, subject, year, and paper number already exists.",
    }, { status: 409 });
  }

  return Response.json({
    success: true,
    paperId: savedPaper.id,
    isPublished: result.data.isPublished,
  });
}
