import { LatexText, SolutionRenderer } from "~/components/Tex";
import type { PracticeFigure } from "~/db/schema/quiz";

type RichQuizContentProps = {
  text: string;
  figures?: PracticeFigure[];
  variant?: "question" | "solution";
};

const figureToken = /\[\[figure:([a-zA-Z0-9_-]+)\]\]/g;

export function RichQuizContent({
  text,
  figures = [],
  variant = "question",
}: RichQuizContentProps) {
  const figuresById = new Map(figures.map((figure) => [figure.id, figure]));
  const renderedFigureIds = new Set<string>();
  const segments = text.split(figureToken);

  return (
    <div className="space-y-3">
      {segments.map((segment, index) => {
        if (index % 2 === 1) {
          const figure = figuresById.get(segment);
          if (!figure) {
            return (
              <span key={`missing-${index}`} className="text-destructive">
                [[figure:{segment}]]
              </span>
            );
          }

          renderedFigureIds.add(figure.id);
          return <Figure key={figure.id} figure={figure} />;
        }

        if (!segment) return null;
        return variant === "solution"
          ? <SolutionRenderer key={`text-${index}`} solution={segment} />
          : <LatexText key={`text-${index}`} text={segment} />;
      })}
      {[...figuresById.values()]
        .filter((figure) => !renderedFigureIds.has(figure.id))
        .map((figure) => <Figure key={figure.id} figure={figure} />)}
    </div>
  );
}

function Figure({ figure }: { figure: PracticeFigure }) {
  return (
    <figure className="mx-auto w-full max-w-2xl overflow-hidden rounded-xl border border-border bg-background md:max-w-xl">
      <img
        src={figure.url}
        alt={figure.alt ?? figure.caption ?? "Question figure"}
        className="max-h-128 w-full object-contain md:max-h-112"
        loading="lazy"
      />
      {figure.caption && (
        <figcaption className="border-t border-border px-3 py-2 text-center text-xs text-muted-foreground">
          {figure.caption}
        </figcaption>
      )}
    </figure>
  );
}
