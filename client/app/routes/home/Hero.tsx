import { Link } from "react-router";
import { ArrowRight, BookOpen, GraduationCap } from "lucide-react";
import { StudyIllustration } from "~/components/StudyIllustration";

export const Hero = () => {
  return (
    <section className="home-hero">
      <div className="home-container home-hero-layout grid min-h-[min(760px,calc(100svh-5rem))] grid-cols-1 items-center gap-10 py-12 sm:py-16 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12 lg:py-16">
        <div className="home-hero-copy flex flex-col items-start">
          <p className="home-kicker mb-5 inline-flex items-center gap-2">
            <GraduationCap size={17} aria-hidden="true" />
            For O-Level and A-Level GCE learners
          </p>

          <h1 className="home-display max-w-xl text-[clamp(3rem,6.5vw,5.5rem)] leading-[0.98] text-(--home-ink)">
            Make your next GCE paper feel doable.
          </h1>

          <p className="mt-5 max-w-lg text-base leading-7 text-(--home-muted) sm:text-lg sm:leading-8">
            Learn key ideas, practise with exam-style questions, and keep the
            resources you need close at hand.
          </p>

          <div className="mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link to="/courses" className="home-button-primary">
              Explore courses
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link to="/practice" className="home-button-secondary">
              <BookOpen size={17} aria-hidden="true" />
              Try a practice paper
            </Link>
          </div>

          <p className="home-hero-note mt-5 text-sm">
            Lessons, practice papers, and a study library—all in one place.
          </p>
        </div>

        <StudyIllustration className="home-hero-art" />
      </div>
    </section>
  );
};