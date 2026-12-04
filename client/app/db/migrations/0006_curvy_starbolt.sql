CREATE TABLE "practice_paper" (
	"id" text PRIMARY KEY NOT NULL,
	"level" varchar NOT NULL,
	"subject" text NOT NULL,
	"year" integer NOT NULL,
	"paper" text NOT NULL,
	"questions" jsonb NOT NULL,
	"is_published" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "practice_paper_level_subject_year_paper_idx" ON "practice_paper" USING btree ("level","subject","year","paper");--> statement-breakpoint
CREATE INDEX "practice_paper_published_idx" ON "practice_paper" USING btree ("is_published");