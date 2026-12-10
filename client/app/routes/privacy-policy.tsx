import type { Route } from "./+types/privacy-policy";
import { Link } from "react-router";
import { LegalPage } from "~/components/legal/legal-page";

const sections = [
  { id: "information-we-collect", title: "Information we collect" },
  { id: "how-we-use-information", title: "How we use information" },
  { id: "services-and-storage", title: "Services and storage" },
  { id: "your-choices", title: "Your choices and rights" },
  { id: "contact", title: "Contact us" },
];

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Privacy Policy | Karatu" },
    {
      name: "description",
      content:
        "Learn how Karatu collects, uses, and protects information for students preparing for Cameroon GCE Ordinary and Advanced Level exams.",
    },
    { property: "og:type", content: "website" },
    { property: "og:title", content: "Privacy Policy | Karatu" },
    {
      property: "og:description",
      content:
        "How Karatu handles account details and study data for Cameroon GCE learners.",
    },
  ];
}

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      description="How we handle the information you share while using Karatu to prepare for Cameroon GCE exams."
      lastUpdated="December 10, 2026"
      sections={sections}
    >
      <section
        id="information-we-collect"
        aria-labelledby="information-we-collect-title"
        className="scroll-mt-24"
      >
        <h2
          id="information-we-collect-title"
          className="mb-3 font-heading text-xl font-semibold tracking-tight text-foreground"
        >
          Information we collect
        </h2>
        <p>
          Karatu is an online educational platform that helps students in
          Cameroon prepare for the General Certificate of Education (GCE)
          Ordinary and Advanced Level exams. To provide the service, we may
          collect:
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-6 marker:text-secondary">
          <li>
            Account details: your name and email address, provided through
            Facebook Login or email sign-up.
          </li>
          <li>
            Profile picture: an image provided by Facebook Login or added to
            your profile.
          </li>
          <li>
            Learning activity: study progress, quiz scores, and resources you
            save on the platform.
          </li>
        </ul>
      </section>

      <section
        id="how-we-use-information"
        aria-labelledby="how-we-use-information-title"
        className="scroll-mt-24"
      >
        <h2
          id="how-we-use-information-title"
          className="mb-3 font-heading text-xl font-semibold tracking-tight text-foreground"
        >
          How we use information
        </h2>
        <p>We use this information only to:</p>
        <ul className="mt-3 list-disc space-y-2 pl-6 marker:text-secondary">
          <li>authenticate you and maintain your account;</li>
          <li>personalize study materials for your learning needs; and</li>
          <li>track your exam preparation progress, including quiz results.</li>
        </ul>
        <p className="mt-3">
          We do not sell your personal data to third parties.
        </p>
      </section>

      <section
        id="services-and-storage"
        aria-labelledby="services-and-storage-title"
        className="scroll-mt-24"
      >
        <h2
          id="services-and-storage-title"
          className="mb-3 font-heading text-xl font-semibold tracking-tight text-foreground"
        >
          Services and storage
        </h2>
        <p>
          We use Facebook Login and Better Auth to support account
          authentication. Account and learning data, including study progress,
          quiz scores, and saved resources, are stored in a Supabase-hosted
          PostgreSQL database. These providers process or store information as
          needed to provide their services.
        </p>
        <p className="mt-3">
          We take reasonable steps to protect information and limit access to
          it. No online service can guarantee absolute security.
        </p>
      </section>

      <section
        id="your-choices"
        aria-labelledby="your-choices-title"
        className="scroll-mt-24"
      >
        <h2
          id="your-choices-title"
          className="mb-3 font-heading text-xl font-semibold tracking-tight text-foreground"
        >
          Your choices and rights
        </h2>
        <p>
          You can view and update profile information in your account settings.
          You may also request access to or deletion of your personal data. To
          request deletion, email us from the address registered to your
          account; see our{" "}
          <Link
            to="/data-deletion"
            className="font-medium text-primary underline underline-offset-4 hover:text-secondary focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            data deletion instructions
          </Link>
          .
        </p>
      </section>

      <section
        id="contact"
        aria-labelledby="contact-title"
        className="scroll-mt-24 border-t border-border pt-6"
      >
        <h2
          id="contact-title"
          className="mb-3 font-heading text-xl font-semibold tracking-tight text-foreground"
        >
          Contact us
        </h2>
        <p>
          For privacy questions or requests to access, update, or delete your
          information, contact{" "}
          <a
            href="mailto:masteryourstudies@gmail.com"
            className="font-medium text-primary underline underline-offset-4 hover:text-secondary focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            masteryourstudies@gmail.com
          </a>
          .
        </p>
      </section>
    </LegalPage>
  );
}
