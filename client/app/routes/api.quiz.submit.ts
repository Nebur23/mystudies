import { submitQuizScore } from "~/lib/leaderboard.server";
import { z } from "zod";
import { getPublishedPracticePaper } from "~/lib/practice-papers.server";
import type { Route } from "./+types/api.quiz.submit";
import type { PostHogContext } from "~/lib/posthog-middleware";
import { requireAuth } from "~/lib/auth-client";

const QuizSubmissionSchema = z.object({
  quizId: z.string().min(1).max(200),
  answers: z.array(z.object({
    questionId: z.union([z.string().min(1), z.number().int().nonnegative()]),
    selectedIndex: z.number().int().nonnegative(),
  })).min(1),
  timeSpent: z.number().int().min(0).max(86_400),
});

export function headers() {
  return { "Cache-Control": "no-store" };
}

/**
 * API Route: POST /api/quiz/submit
 * Handles quiz score submissions and leaderboard updates
 * React Router v7 action pattern
 */
export async function action({ request, context }: Route.ActionArgs) {
  const session = await requireAuth(request);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = QuizSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid quiz submission." }, { status: 400 });
  }

  try {
    const paper = await getPublishedPracticePaper(parsed.data.quizId);
    if (!paper) {
      return Response.json({ error: "Practice paper not found." }, { status: 404 });
    }

    const submittedAnswers = new Map(
      parsed.data.answers.map(({ questionId, selectedIndex }) => [
        String(questionId),
        selectedIndex,
      ]),
    );
    if (
      submittedAnswers.size !== parsed.data.answers.length
      || submittedAnswers.size !== paper.questions.length
      || paper.questions.some((question) => {
        const selectedIndex = submittedAnswers.get(String(question.id));
        return selectedIndex === undefined || selectedIndex >= question.options.length;
      })
    ) {
      return Response.json({ error: "Answers must match every question in the paper." }, { status: 400 });
    }

    const score = paper.questions.reduce((total, question) =>
      total + Number(submittedAnswers.get(String(question.id)) === question.correctAnswer),
    0);
    const userId = session.user.id;
    const result = await submitQuizScore({
      userId,
      quizId: paper.id,
      score,
      totalQuestions: paper.questions.length,
      timeSpent: parsed.data.timeSpent,
    });

    const posthog = (context as PostHogContext).posthog;
    if (posthog) {
      posthog.capture({
        event: "server_quiz_submitted",
        distinctId: userId,
        properties: {
          quiz_id: paper.id,
          score,
          total_questions: paper.questions.length,
          time_spent_seconds: parsed.data.timeSpent,
          points_earned: result.points,
        },
      });
    }

    return Response.json({
      success: true,
      data: result,
      message: `Great job! You earned ${result.points} points!`,
    });
  } catch (error) {
    console.error("Error in quiz submission:", error);
    return Response.json({ error: "Failed to submit quiz score." }, { status: 500 });
  }
}
