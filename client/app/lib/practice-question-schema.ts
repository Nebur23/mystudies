import { z } from "zod";
import type { PracticeQuestion } from "~/db/schema/quiz";

const figureSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]+$/),
  url: z.string().url(),
  fileKey: z.string().min(1).optional(),
  alt: z.string().optional(),
  caption: z.string().optional(),
});

export const practiceQuestionSchema = z.object({
  id: z.union([z.string().min(1), z.number().int().nonnegative()]),
  question: z.string().min(1),
  options: z.array(z.string()).min(2),
  correctAnswer: z.number().int().min(0),
  solution: z.string(),
  questionFigures: z.array(figureSchema).optional(),
  solutionFigures: z.array(figureSchema).optional(),
}).superRefine((question, context) => {
  if (question.correctAnswer >= question.options.length) {
    context.addIssue({
      code: "custom",
      message: "correctAnswer must reference an existing option",
      path: ["correctAnswer"],
    });
  }

  for (const [field, figures] of [
    ["questionFigures", question.questionFigures ?? []],
    ["solutionFigures", question.solutionFigures ?? []],
  ] as const) {
    const ids = new Set<string>();
    for (const [index, figure] of figures.entries()) {
      if (ids.has(figure.id)) {
        context.addIssue({
          code: "custom",
          message: "Figure IDs must be unique within each question or solution.",
          path: [field, index, "id"],
        });
      }
      ids.add(figure.id);
    }
  }
});

export const practiceQuestionsSchema = z.array(practiceQuestionSchema).min(1).superRefine((questions, context) => {
  const ids = new Set<string>();
  questions.forEach((question, index) => {
    const id = String(question.id);
    if (ids.has(id)) {
      context.addIssue({
        code: "custom",
        message: "Question IDs must be unique within a paper",
        path: [index, "id"],
      });
    }
    ids.add(id);
  });
});

export function findMissingPracticeFigures(questions: PracticeQuestion[]) {
  const missing: string[] = [];

  questions.forEach((question, questionIndex) => {
    const references = [
      {
        content: question.question,
        figures: question.questionFigures ?? [],
        label: "question",
      },
      {
        content: question.solution,
        figures: question.solutionFigures ?? [],
        label: "solution",
      },
    ];

    for (const reference of references) {
      const marker = /\[\[figure:([a-zA-Z0-9_-]+)\]\]/g;
      for (const match of reference.content.matchAll(marker)) {
        const figureId = match[1];
        if (!reference.figures.some((figure) => figure.id === figureId)) {
          missing.push(
            `Question ${questionIndex + 1} ${reference.label} is missing an image for [[figure:${figureId}]].`,
          );
        }
      }
    }
  });

  return missing;
}
