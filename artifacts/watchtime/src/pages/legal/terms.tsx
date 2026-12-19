import { APP_NAME, SUPPORT_EMAIL } from "@workspace/app-config";
import { Link } from "wouter";
import { LegalPage, LegalSection } from "./legal-layout";

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Use">
      <LegalSection title="1. Using the service">
        <p>
          By creating an account or using {APP_NAME} you agree to these terms. If you do not agree, do not use the
          service. You must be at least 13 years old [minimum age to be confirmed with a lawyer].
        </p>
      </LegalSection>

      <LegalSection title="2. Your account">
        <p>
          Keep your sign-in details private and tell us if you think someone else has used your account. You can
          delete your account at any time from your profile; see the <Link href="/privacy" className="underline">Privacy Policy</Link>.
        </p>
      </LegalSection>

      <LegalSection title="3. Content-safety information is a guide, not a guarantee">
        <p>
          Safety and age-rating information is collected from named sources and from community contributions. It
          can be incomplete, out of date or wrong, and some titles have no safety information at all (shown as
          unavailable). Always use your own judgment, especially for children.
        </p>
      </LegalSection>

      <LegalSection title="4. What you contribute">
        <p>
          You can submit safety contributions, reports and feedback. Only submit content that is truthful and that
          you have the right to share. You keep your rights in it, and you give {APP_NAME} permission to store,
          review, edit for clarity, display and combine it (without your name) in community safety information.
          We may reject or remove contributions and may restrict accounts that abuse the service.
        </p>
      </LegalSection>

      <LegalSection title="5. Acceptable use">
        <ul>
          <li>Do not attack, overload, scrape at scale or try to break into the service.</li>
          <li>Do not submit unlawful, hateful, harassing or deliberately false content.</li>
          <li>Do not impersonate others or use another person&apos;s account.</li>
        </ul>
      </LegalSection>

      <LegalSection title="6. Third-party content">
        <p>
          Titles, descriptions and artwork come from third parties and belong to their owners; see{" "}
          <Link href="/credits" className="underline">Credits</Link>. Streaming availability and links, where shown,
          are informational only.
        </p>
      </LegalSection>

      <LegalSection title="7. Service changes and availability">
        <p>
          The service is provided as is and may change, be interrupted or be discontinued. We may suspend or end
          accounts that break these terms.
        </p>
      </LegalSection>

      <LegalSection title="8. Disclaimer and liability">
        <p>
          [Warranty disclaimer and limitation-of-liability wording to be written by a lawyer for the operator&apos;s
          jurisdiction.]
        </p>
      </LegalSection>

      <LegalSection title="9. Governing law">
        <p>[Governing law and courts to be decided with a lawyer.]</p>
      </LegalSection>

      <LegalSection title="10. Contact">
        <p>
          Email <a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> [placeholder
          address]. See also <Link href="/support" className="underline">Support</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
