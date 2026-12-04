import { Link } from "react-router";
import Logo from "~/components/logo";

const navigation = [
  { label: "Courses", href: "/courses" },
  { label: "Practice papers", href: "/practice" },
  { label: "Study library", href: "/library" },
  { label: "Create an account", href: "/sign-up" },
];

export const Footer = () => (
  <footer className="home-footer">
    <div className="home-container grid gap-8 py-9 sm:grid-cols-[1fr_auto] sm:items-end">
      <div>
        <Logo className="h-10" logo={{ alt: "Karatu" }} />
        <p className="mt-3 max-w-md text-sm leading-6 text-(--home-muted)">
          Clear lessons, exam practice, and useful resources for GCE learners.
        </p>
        <a
          href="mailto:masteryourstudies100@gmail.com"
          className="mt-3 inline-flex min-h-11 items-center text-sm font-medium"
        >
          Contact Karatu
        </a>
      </div>

      <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 sm:justify-end">
        {navigation.map(({ label, href }) => (
          <Link key={href} to={href} className="inline-flex min-h-11 items-center text-sm">
            {label}
          </Link>
        ))}
      </nav>

      <p className="border-t border-(--home-rule) pt-5 text-xs text-(--home-muted) sm:col-span-2">
        Karatu · Learning support for students in Cameroon
      </p>
    </div>
  </footer>
);

export default Footer;
