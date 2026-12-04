import { ArrowUpRight, BookOpen, CircleCheck, FileText } from "lucide-react";
import { Link } from "react-router";

const studyPaths = [
  {
    icon: BookOpen,
    title: "Learn through lessons",
    description: "Follow focused video courses organized around your subjects and exam level.",
    link: "Explore courses",
    href: "/courses",
  },
  {
    icon: CircleCheck,
    title: "Practise with purpose",
    description: "Work through exam-style questions and check your understanding as you go.",
    link: "Find practice papers",
    href: "/practice",
  },
  {
    icon: FileText,
    title: "Keep resources close",
    description: "Browse study materials and return to the documents you need for revision.",
    link: "Browse the library",
    href: "/library",
  },
];

export function Features() {
  return (
    <section className="home-container home-paths" aria-labelledby="study-paths-title">
      <div className="mb-8 max-w-2xl sm:mb-10">
        <p className="home-kicker">Find your next step</p>
        <h2
          id="study-paths-title"
          className="home-display mt-3 text-4xl leading-[1.02] text-(--home-ink) sm:text-5xl"
        >
          One place for every part of revision.
        </h2>
        <p className="mt-4 max-w-xl text-base leading-7 text-(--home-muted)">
          Start with a lesson, test what you know, then return to the resources
          that help you keep going.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3 md:gap-5">
        {studyPaths.map(({ icon: Icon, title, description, link, href }) => (
          <article key={title} className="home-path-item">
            <span className="home-path-icon mb-5 grid size-12 place-items-center">
              <Icon size={19} aria-hidden="true" />
            </span>
            <h3 className="text-xl font-semibold text-(--home-ink)">{title}</h3>
            <p className="mt-2 min-h-14 text-sm leading-6 text-(--home-muted)">
              {description}
            </p>
            <Link to={href} className="home-path-link mt-3">
              {link}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
