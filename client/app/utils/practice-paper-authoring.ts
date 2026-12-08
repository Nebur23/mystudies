import type { PracticeQuestion } from "~/db/schema/quiz";
import { practiceQuestionsSchema } from "~/lib/practice-question-schema";

export const QUESTIONS_PER_PAGE = 5;
export const MAX_PAPER_QUESTIONS = 50;

export type PracticePaperSaveResult = {
  success: boolean;
  paperId?: string;
  isPublished?: boolean;
  error?: string;
};

export const samplePracticeQuestions = JSON.stringify([{
  id: 1,
  question: "Use the diagram below to find x. [[figure:diagram]]",
  options: ["1", "2", "3", "4"],
  correctAnswer: 0,
  solution: "The diagram shows the working. [[figure:working]]",
}], null, 2);

export function getFigureIds(text: string) {
  const marker = /\[\[figure:([a-zA-Z0-9_-]+)\]\]/g;
  return [...new Set([...text.matchAll(marker)].map((match) => match[1]))];
}

export function getUploadedFigureKeys(jsonText: string) {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    const questions = practiceQuestionsSchema.safeParse(parsed);
    if (!questions.success) return [];

    return [...new Set(questions.data.flatMap((question: PracticeQuestion) => [
      ...(question.questionFigures ?? []),
      ...(question.solutionFigures ?? []),
    ]).flatMap((figure) => figure.fileKey ? [figure.fileKey] : []))];
  } catch {
    return [];
  }
}

export function getPageRange(page: number, questionCount: number) {
  const start = (page - 1) * QUESTIONS_PER_PAGE;
  return {
    start,
    end: Math.min(start + QUESTIONS_PER_PAGE, questionCount),
  };
}
