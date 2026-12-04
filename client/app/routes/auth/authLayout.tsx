import { Link, Outlet } from "react-router";
import Logo from "~/components/logo";
import { StudyIllustration } from "~/components/StudyIllustration";
import "./auth.css";

export default function AuthLayout() {
  return (
    <div className="auth-page flex min-h-dvh flex-col">
      <header className="auth-topbar">
        <div className="auth-container flex min-h-16 items-center justify-between gap-4">
          <Logo
            className="h-10 dark:invert-0"
            logo={{ alt: "Karatu" }}
          />
          <Link
            to="/"
            className="auth-home-link inline-flex min-h-11 items-center text-sm font-bold"
          >
            Back to home
          </Link>
        </div>
      </header>

      <main className="auth-container auth-main flex-1">
        <aside aria-labelledby="auth-panel-title" className="auth-aside">
          <p className="auth-kicker">A steady study routine starts here</p>
          <h1
            id="auth-panel-title"
            className="auth-display mt-4 text-4xl leading-[1.02] text-(--home-ink) sm:text-5xl"
          >
            Make today&apos;s study time count.
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-6 text-(--home-muted) sm:text-base">
            Sign in to pick up where you left off, or create an account to find
            your next topic.
          </p>
          <div className="auth-benefits mt-7 max-w-lg">
            <p className="auth-benefit">
              <span className="auth-benefit-mark" aria-hidden="true" />
              Focused lessons
            </p>
            <p className="auth-benefit">
              <span className="auth-benefit-mark" aria-hidden="true" />
              Exam-style practice
            </p>
            <p className="auth-benefit">
              <span className="auth-benefit-mark" aria-hidden="true" />
              Revision resources
            </p>
          </div>
          <div className="auth-illustration">
            <StudyIllustration className="auth-study-illustration" />
          </div>
        </aside>

        <section className="auth-form-stage" aria-label="Account access">
          <Outlet />
        </section>
      </main>

      <footer className="auth-container auth-footer">
        For O-Level and A-Level GCE learners in Cameroon.
      </footer>
    </div>
  );
}
