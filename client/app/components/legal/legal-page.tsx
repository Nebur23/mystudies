import type { ReactNode } from "react";

type LegalPageSection = {
  id: string;
  title: string;
};

type LegalPageProps = {
  title: string;
  description: string;
  lastUpdated: string;
  sections: LegalPageSection[];
  children: ReactNode;
};

export function LegalPage({
  title,
  description,
  lastUpdated,
  sections,
  children,
}: LegalPageProps) {
  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground sm:px-6 lg:py-14">
      <div className="mx-auto max-w-6xl">
        <header className="mb-9 border-b border-border pb-7 sm:mb-11 sm:pb-9">
          <p className="mb-3 text-sm font-medium text-primary">
            Karatu · Cameroon GCE exam preparation
          </p>
          <h1 className="max-w-3xl font-heading text-3xl font-semibold tracking-tight text-foreground text-pretty sm:text-4xl">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            {description}
          </p>
          <p className="mt-5 text-sm text-muted-foreground">
            Last updated: <time dateTime="2026-12-10">{lastUpdated}</time>
          </p>
        </header>

        <div className="grid items-start gap-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-14">
          <nav
            aria-label="On this page"
            className="border-l-2 border-secondary pl-4 lg:sticky lg:top-8"
          >
            <p className="mb-3 text-sm font-semibold text-foreground">
              On this page
            </p>
            <ul className="space-y-2.5">
              {sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="text-sm leading-5 text-muted-foreground underline-offset-4 hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <article className="min-w-0 max-w-3xl space-y-9 text-sm leading-7 text-muted-foreground sm:text-base">
            {children}
          </article>
        </div>
      </div>
    </main>
  );
}
