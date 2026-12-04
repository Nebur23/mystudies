CREATE TABLE "practice_figure_upload" (
	"file_key" text PRIMARY KEY NOT NULL,
	"uploaded_by" text NOT NULL,
	"practice_paper_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "practice_figure_upload" ADD CONSTRAINT "practice_figure_upload_uploaded_by_user_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practice_figure_upload" ADD CONSTRAINT "practice_figure_upload_practice_paper_id_practice_paper_id_fk" FOREIGN KEY ("practice_paper_id") REFERENCES "public"."practice_paper"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "practice_figure_upload_owner_idx" ON "practice_figure_upload" USING btree ("uploaded_by");--> statement-breakpoint
CREATE INDEX "practice_figure_upload_paper_idx" ON "practice_figure_upload" USING btree ("practice_paper_id");