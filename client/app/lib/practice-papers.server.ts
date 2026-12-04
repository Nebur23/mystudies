import { and, eq } from "drizzle-orm";
import { db } from "~/db";
import { practicePaper } from "~/db/schema/quiz";
import { practiceQuestionsSchema } from "~/lib/practice-question-schema";

export async function getPublishedPracticePaper(id: string) {
  const [paper] = await db
    .select()
    .from(practicePaper)
    .where(and(eq(practicePaper.id, id), eq(practicePaper.isPublished, true)))
    .limit(1);

  if (!paper) return null;

  return {
    ...paper,
    questions: practiceQuestionsSchema.parse(paper.questions),
  };
}
