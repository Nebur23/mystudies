import type { Route } from "./+types/data-deletion";
import { LegalPage } from "~/components/legal/legal-page";

const sections = [
  { id: "self-service", title: "Option A: Self-service" },
  { id: "email-request", title: "Option B: Email request" },
  { id: "facebook-access", title: "Option C: Remove Facebook access" },
];

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Data Deletion Instructions | Karatu" },
    {
      name: "description",
      content:
        "Find out how to request deletion of your Karatu account and personal data, including information associated with Facebook Login.",
    },
    { property: "og:type", content: "website" },
    { property: "og:title", content: "Data Deletion Instructions | Karatu" },
    {
      property: "og:description",
      content:
        "Steps for Karatu users to request deletion of their account and associated learning data.",
    },
  ];
}

export default function DataDeletionPage() {
  return (
    <LegalPage
      title="Data Deletion Instructions"
      description="You can ask us to delete your Karatu account and the personal information associated with it, including data connected to Facebook Login."
      lastUpdated="December 10, 2026"
      sections={sections}
    >
      <section
        id="self-service"
        aria-labelledby="self-service-title"
        className="scroll-mt-24"
      >
        <h2
          id="self-service-title"
          className="mb-3 font-heading text-xl font-semibold tracking-tight text-foreground"
        >
          Option A: Self-service account deletion
        </h2>
        <p>
          Account deletion is not currently available as a self-service action
          in Account or Profile Settings. Please use the email request below.
        </p>
        <p className="mt-3">
          When a deletion request is completed, it covers your profile,
          authentication sessions, study progress, quiz scores, and saved
          resources stored for your account in Supabase.
        </p>
      </section>

      <section
        id="email-request"
        aria-labelledby="email-request-title"
        className="scroll-mt-24"
      >
        <h2
          id="email-request-title"
          className="mb-3 font-heading text-xl font-semibold tracking-tight text-foreground"
        >
          Option B: Request deletion by email
        </h2>
        <ol className="list-decimal space-y-3 pl-6 marker:font-semibold marker:text-primary">
          <li>
            Send an email from the address registered to your Karatu account.
          </li>
          <li>
            Use <strong className="font-semibold text-foreground">Data Deletion Request</strong>{" "}
            as the subject.
          </li>
          <li>
            Send it to{" "}
            <a
              href="mailto:masteryourstudies@gmail.com?subject=Data%20Deletion%20Request"
              className="font-medium text-primary underline underline-offset-4 hover:text-secondary focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              masteryourstudies@gmail.com
            </a>
            . We will verify the request and permanently delete the associated
            account data within 7 business days.
          </li>
        </ol>
      </section>

      <section
        id="facebook-access"
        aria-labelledby="facebook-access-title"
        className="scroll-mt-24 border-t border-border pt-6"
      >
        <h2
          id="facebook-access-title"
          className="mb-3 font-heading text-xl font-semibold tracking-tight text-foreground"
        >
          Option C: Remove Facebook access
        </h2>
        <p>
          To revoke Facebook Login access, open Facebook Settings, go to{" "}
          <strong className="font-semibold text-foreground">
            Apps and Websites
          </strong>
          , select Karatu, and choose the option to remove it. You can also open{" "}
          <a
            href="https://www.facebook.com/settings/?tab=applications"
            className="font-medium text-primary underline underline-offset-4 hover:text-secondary focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Facebook Apps and Websites settings
          </a>
          . Removing Facebook access does not delete your Karatu account or
          data; submit the email request above to ask us to delete them.
        </p>
      </section>
    </LegalPage>
  );
}
