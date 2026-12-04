import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { db } from "~/db";
import { practicePaper } from "~/db/schema/quiz";
import { practiceQuestionsSchema } from "~/lib/practice-question-schema";

type Level = "olevel" | "alevel";

async function importPracticePapers() {
  const root = path.resolve(process.cwd(), "app", "db", "seed", "practice");
  let imported = 0;
  let skipped = 0;

  for (const levelEntry of await readdir(root, { withFileTypes: true })) {
    if (!levelEntry.isDirectory() || !["olevel", "alevel"].includes(levelEntry.name)) continue;
    const level = levelEntry.name as Level;

    for (const subjectEntry of await readdir(path.join(root, level), { withFileTypes: true })) {
      if (!subjectEntry.isDirectory()) continue;
      const subject = subjectEntry.name.toLowerCase();

      for (const yearEntry of await readdir(path.join(root, level, subjectEntry.name), { withFileTypes: true })) {
        if (!yearEntry.isDirectory() || !/^\d{4}$/.test(yearEntry.name)) continue;
        const year = Number(yearEntry.name);

        for (const paperEntry of await readdir(
          path.join(root, level, subjectEntry.name, yearEntry.name),
          { withFileTypes: true },
        )) {
          const match = paperEntry.name.match(/^(paper\d+)\.json$/i);
          if (!paperEntry.isFile() || !match) continue;

          const paper = match[1].toLowerCase();
          const questions = practiceQuestionsSchema.parse(JSON.parse(
            await readFile(
              path.join(root, level, subjectEntry.name, yearEntry.name, paperEntry.name),
              "utf8",
            ),
          ));

          const inserted = await db
            .insert(practicePaper)
            .values({
              id: `${level}-${subject}-${year}-${paper}`,
              level,
              subject,
              year,
              paper,
              questions,
              isPublished: true,
            })
            .onConflictDoNothing()
            .returning({ id: practicePaper.id });

          if (inserted.length) {
            imported++;
            console.log(`Imported ${level}/${subject}/${year}/${paper}`);
          } else {
            skipped++;
            console.log(`Skipped existing ${level}/${subject}/${year}/${paper}`);
          }
        }
      }
    }
  }

  console.log(`Practice paper import finished: ${imported} imported, ${skipped} already present.`);
}

importPracticePapers()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error("Practice paper import failed:", error);
    process.exit(1);
  });
