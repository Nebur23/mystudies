import { relations } from "drizzle-orm";
import { pgTable, text, timestamp, integer, decimal, index, uniqueIndex, boolean, jsonb, varchar } from "drizzle-orm/pg-core";
import { user } from "./auth";

export type PracticeQuestion = {
  id: string | number;
  question: string;
  options: string[];
  correctAnswer: number;
  solution: string;
  questionFigures?: PracticeFigure[];
  solutionFigures?: PracticeFigure[];
};

export type PracticeFigure = {
  id: string;
  url: string;
  fileKey?: string;
  alt?: string;
  caption?: string;
};

export const practicePaper = pgTable("practice_paper", {
  id: text("id").primaryKey(),
  level: varchar("level", { enum: ["olevel", "alevel"] }).notNull(),
  subject: text("subject").notNull(),
  year: integer("year").notNull(),
  paper: text("paper").notNull(),
  questions: jsonb("questions").$type<PracticeQuestion[]>().notNull(),
  isPublished: boolean("is_published").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  uniqueIndex("practice_paper_level_subject_year_paper_idx")
    .on(table.level, table.subject, table.year, table.paper),
  index("practice_paper_published_idx").on(table.isPublished),
]);

export const practiceFigureUpload = pgTable("practice_figure_upload", {
  fileKey: text("file_key").primaryKey(),
  uploadedBy: text("uploaded_by").notNull().references(() => user.id, { onDelete: "cascade" }),
  practicePaperId: text("practice_paper_id").references(() => practicePaper.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("practice_figure_upload_owner_idx").on(table.uploadedBy),
  index("practice_figure_upload_paper_idx").on(table.practicePaperId),
]);

export const quizScore = pgTable("quiz_score", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  quizId: text("quiz_id").notNull(),
  score: integer("score").notNull(),
  totalQuestions: integer("total_questions").notNull(),
  percentage: decimal("percentage", { precision: 5, scale: 2 }).notNull(),
  timeSpent: integer("time_spent").notNull(),
  completedAt: timestamp("completed_at").notNull(),
  createdAt: timestamp("created_at").notNull(),
}, (table) => [
  index("quiz_score_userId_idx").on(table.userId),
  index("quiz_score_quizId_idx").on(table.quizId),
  index("quiz_score_completedAt_idx").on(table.completedAt),
]);

export const leaderboardRanking = pgTable("leaderboard_ranking", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  totalPoints: integer("total_points").notNull().default(0),
  averageScore: decimal("average_score", { precision: 5, scale: 2 }).notNull().default("0"),
  quizzesCompleted: integer("quizzes_completed").notNull().default(0),
  weeklyPoints: integer("weekly_points").notNull().default(0),
  monthlyPoints: integer("monthly_points").notNull().default(0),
  lastUpdateAt: timestamp("last_update_at").notNull(),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").$onUpdate(() => new Date()).notNull(),
}, (table) => [
  index("leaderboard_ranking_userId_idx").on(table.userId),
  index("leaderboard_ranking_totalPoints_idx").on(table.totalPoints),
  index("leaderboard_ranking_weeklyPoints_idx").on(table.weeklyPoints),
  index("leaderboard_ranking_monthlyPoints_idx").on(table.monthlyPoints),
]);

export const quizScoreRelations = relations(quizScore, ({ one }) => ({
  user: one(user, { fields: [quizScore.userId], references: [user.id] }),
}));

export const leaderboardRankingRelations = relations(leaderboardRanking, ({ one }) => ({
  user: one(user, { fields: [leaderboardRanking.userId], references: [user.id] }),
}));