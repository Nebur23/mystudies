import { ArrowRight } from "lucide-react";
import { Link } from "react-router";

export const CTASection = () => (
  <section className="home-cta">
    <div className="home-container grid gap-8 py-12 sm:py-16 md:grid-cols-[1fr_auto] md:items-center md:py-20">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold text-[#f4c968]">Start with one good session</p>
        <h2 className="home-display mt-3 text-4xl leading-[1.02] text-white sm:text-5xl">
          Your next step is ready when you are.
        </h2>
        <p className="mt-4 max-w-xl text-sm leading-6 text-white/75 sm:text-base">
          Choose a lesson, try a paper, or gather the resources you need for revision.
        </p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row md:flex-col">
        <Link to="/sign-up" className="home-button-marker">
          Create an account
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
        <Link
          to="/courses"
          className="inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-semibold text-white underline decoration-white/40 underline-offset-4 transition hover:decoration-white focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Browse courses
        </Link>
      </div>
    </div>
  </section>
);

export default CTASection;
