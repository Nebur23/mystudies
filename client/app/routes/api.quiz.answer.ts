import { z } from "zod";
import { getPublishedPracticePaper } from "~/lib/practice-papers.server";
import { requireAuth } from "~/lib/auth-client";
import type { Route } from "./+types/api.quiz.answer";

export function headers() {
  return { "Cache-Control": "no-store" };
}

const AnswerRequestSchema = z.object({
  paperId: z.string().min(1).max(200),
  questionId: z.union([z.string().min(1), z.number().int().nonnegative()]),
  selectedIndex: z.number().int().nonnegative(),
});

export async function action({ request }: Route.ActionArgs) {
  await requireAuth(request);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = AnswerRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid answer request." }, { status: 400 });
  }

  const paper = await getPublishedPracticePaper(parsed.data.paperId);
  if (!paper) {
    return Response.json({ error: "Practice paper not found." }, { status: 404 });
  }

  const question = paper.questions.find(
    ({ id }) => String(id) === String(parsed.data.questionId),
  );
  if (!question || parsed.data.selectedIndex >= question.options.length) {
    return Response.json({ error: "Question or answer option not found." }, { status: 400 });
  }

  return Response.json({
    isCorrect: parsed.data.selectedIndex === question.correctAnswer,
    correctAnswer: question.correctAnswer,
    solution: question.solution,
    solutionFigures: question.solutionFigures ?? [],
  });
}
