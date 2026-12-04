import { Footer } from "./Footer";
import { Features } from "./Features";
import { Hero } from "./Hero";
import CTASection from "./CTA";
import type { Route } from "./+types/home";
import "./home.css";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Karatu | GCE courses, practice, and study resources" },
    {
      name: "description",
      content: "Prepare for your GCE exams with focused video lessons, practice papers, and study resources in one place.",
    },
  ];
}

export default function Home() {
  return (
    <div className="home-page">
      <Hero />
      <Features />
      <CTASection />
      <Footer />
    </div>
  );
}
