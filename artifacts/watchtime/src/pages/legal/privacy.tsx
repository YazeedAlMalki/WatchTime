import { APP_NAME, SUPPORT_EMAIL } from "@workspace/app-config";
import { LegalPage, LegalSection } from "./legal-layout";

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <LegalSection title="1. Who is responsible">
        <p>
          {APP_NAME} is operated by <strong>[operator name and registered address — to be completed]</strong>.
          Questions about this policy: <a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> [placeholder address].
        </p>
      </LegalSection>

      <LegalSection title="2. What we collect">
        <p>This list reflects what the service actually stores today.</p>
        <ul>
          <li>
            <strong>Account details.</strong> Your email address, display name and account ID, provided by our
            sign-in provider (Clerk) when you sign up or sign in, including when you use Google sign-in. We also
            store the rating region you choose and when your account was created.
          </li>
          <li>
            <strong>Your viewing activity.</strong> Titles on your watchlist, movies and episodes you mark as
            watched (with the date), and your Discover-by-Mood choices (saved and dismissed picks, ratings and
            feedback you give on suggestions).
          </li>
          <li>
            <strong>Imports.</strong> If you import a watch-history file, we keep the file name, a fingerprint of
            the file used to detect duplicates, and the rows we parsed from it so you can review and confirm them.
          </li>
          <li>
            <strong>Things you send us.</strong> Content-safety contributions (category, severity, optional
            description), reports about incorrect information, and feedback messages (with the page or title you
            were on). Feedback can be sent without an account; if you are signed in it is linked to your account.
          </li>
          <li>
            <strong>Usage counts that are not linked to your account.</strong> When anyone searches the catalog or
            opens a title or its safety information, we record the event type, the search text (shortened to 100 characters) or title name, and
            the time. These records do not contain your account ID, email or IP address.
          </li>
          <li>
            <strong>Abuse-prevention counters.</strong> To limit repeated requests, we keep short-lived counters
            keyed by your account ID, or by your IP address if you are not signed in.
          </li>
          <li>
            <strong>Server logs.</strong> Our API logs the request method, path (without query text), response
            status and a request ID. It does not log your IP address, cookies or authorization headers. Our hosting
            provider may keep its own network logs, including IP addresses.
          </li>
          <li>
            <strong>On your device.</strong> Sign-in cookies set by Clerk, and local settings such as language and
            Discover-by-Mood choices stored in your browser or app storage.
          </li>
        </ul>
        <p>
          We do not run advertising, do not sell personal data, and do not collect precise location, contacts or
          payment details.
        </p>
      </LegalSection>

      <LegalSection title="3. How we use it">
        <ul>
          <li>To provide the service: sign-in, tracking, recommendations and safety information.</li>
          <li>To review contributions, reports and feedback, and to keep the service safe from abuse.</li>
          <li>To understand which titles and searches are popular (using the account-free usage counts above).</li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Who else handles your data">
        <ul>
          <li>
            <strong>Clerk</strong> provides sign-in and holds your login credentials and account profile.
          </li>
          <li>
            <strong>Hosting and database providers</strong> run the servers and store the data above.{" "}
            <strong>[Providers not yet chosen — to be listed here.]</strong>
          </li>
          <li>
            <strong>Google Fonts.</strong> The website loads its fonts from Google, which receives your IP address
            and browser details when you open a page.
          </li>
          <li>
            <strong>Title information and artwork</strong> comes from TVmaze and Wikipedia (see Credits). We fetch
            catalog data on our servers; no information about you is sent to them. TV posters are loaded straight
            from TVmaze&apos;s image servers, which TVmaze permits, so your device contacts that server and it can
            see your IP address.
          </li>
        </ul>
        <p>We do not share your data with anyone else except where the law requires it.</p>
      </LegalSection>

      <LegalSection title="5. Where your data is processed">
        <p>
          <strong>Our hosting and database providers may be located outside Saudi Arabia</strong>, and so may Clerk
          and Google. By using the service you understand your data can be processed and stored in other countries.
          [The actual locations will be stated here once hosting is chosen.]
        </p>
      </LegalSection>

      <LegalSection title="6. How long we keep it">
        <ul>
          <li>Account data and your activity: until you delete your account.</li>
          <li>Account-free usage counts: kept until we remove them; there is currently no automatic expiry.</li>
          <li>Abuse-prevention counters: hours to a day, then removed automatically.</li>
          <li>Backups: [retention period to be completed once hosting is chosen].</li>
        </ul>
      </LegalSection>

      <LegalSection title="7. Deleting your account and your choices">
        <p>
          You can delete your account in the app under <strong>Profile → Delete account</strong>. This permanently
          removes your account, watchlist, watch history, imports, Discover-by-Mood data, safety contributions,
          reports and feedback, and your sign-in account at Clerk.
        </p>
        <p>
          What remains: the account-free usage counts (they cannot be matched to you), and backups until they expire.
          The administrator account cannot be deleted from the app.
        </p>
        <p>
          To ask for a copy of your data, a correction, or help with deletion, email us at the address above.
          [Response time to be completed.]
        </p>
      </LegalSection>

      <LegalSection title="8. Children">
        <p>
          The service is not for children under 13, and we do not knowingly collect their data. [Minimum age to be
          confirmed with a lawyer; it may need to be higher in some countries.]
        </p>
      </LegalSection>

      <LegalSection title="9. Security">
        <p>
          The service is meant to be served over encrypted (HTTPS) connections, administrator access is restricted and secrets are kept out of the app. No system is
          perfectly secure, so we cannot guarantee absolute security.
        </p>
      </LegalSection>

      <LegalSection title="10. Saudi Arabia (PDPL) — NEEDS LAWYER REVIEW">
        <p>
          <strong>NEEDS LAWYER REVIEW.</strong> We have not yet assessed how Saudi Arabia&apos;s Personal Data
          Protection Law applies to this service, including rules on cross-border transfers, registration and
          user-rights procedures. <strong>This policy does not claim compliance with the PDPL or any other
          specific law.</strong> This section will be completed after legal review.
        </p>
      </LegalSection>

      <LegalSection title="11. Changes">
        <p>We will update the date at the top when this policy changes and tell you in the app for material changes.</p>
      </LegalSection>
    </LegalPage>
  );
}
