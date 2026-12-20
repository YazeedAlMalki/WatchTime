import { APP_NAME, SUPPORT_EMAIL } from "@workspace/app-config";
import { Link } from "wouter";
import { LegalPage, LegalSection } from "./legal-layout";

export default function SupportPage() {
  return (
    <LegalPage title="Support" draft>
      <LegalSection title="Contact us">
        <p>
          Email <a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>. Tell us which device
          or browser you use and what happened. [This address is a placeholder and must be replaced with a monitored
          mailbox before launch.]
        </p>
      </LegalSection>
      <LegalSection title="Common questions">
        <ul>
          <li>
            <strong>Delete my account and data:</strong> sign in, open <em>Profile</em> and choose{" "}
            <em>Delete account</em>. The same option is in the {APP_NAME} app.
          </li>
          <li>
            <strong>Wrong or missing safety information:</strong> open the title, use <em>Report</em> on the safety
            section, or send feedback from within the app.
          </li>
          <li>
            <strong>Suggestions and bugs:</strong> signed-in users can use the <em>Feedback</em> page.
          </li>
          <li>
            <strong>Privacy questions:</strong> see the <Link href="/privacy" className="underline">Privacy Policy</Link>.
          </li>
        </ul>
      </LegalSection>
      <LegalSection title="Reporting a security problem">
        <p>
          If you find a security vulnerability, please email the address above with the subject &ldquo;Security&rdquo;
          rather than posting it publicly.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
