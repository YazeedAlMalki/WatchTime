import { APP_NAME } from "@workspace/app-config";
import { LegalPage, LegalSection } from "./legal-layout";

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a className="underline" href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export default function CreditsPage() {
  return (
    <LegalPage title="Credits" draft={false}>
      <LegalSection title="Data sources">
        <ul>
          <li>
            <strong>TV data</strong> — show, episode, cast and schedule information comes from{" "}
            <Ext href="https://www.tvmaze.com">TVmaze.com</Ext> and is used under the{" "}
            <Ext href="https://creativecommons.org/licenses/by-sa/4.0/">Creative Commons Attribution-ShareAlike 4.0</Ext>{" "}
            licence. We may shorten or reformat it.
          </li>
          <li>
            <strong>Film summaries</strong> — descriptions come from{" "}
            <Ext href="https://www.wikipedia.org">Wikipedia</Ext>, text available under{" "}
            <Ext href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</Ext>. Each summary comes from
            the Wikipedia article of the same title; the article&apos;s page history lists its authors.
          </li>
          <li>
            <strong>Age classifications</strong> — official rating labels (such as MPAA, FSK, BBFC, CNC) are read from{" "}
            <Ext href="https://www.wikidata.org">Wikidata</Ext>, which is available under CC0.
          </li>
          <li>
            <strong>Artwork</strong> — posters and images belong to their respective owners and are shown to identify
            the title. TV posters are loaded from TVmaze&apos;s image servers, which its API terms allow.
          </li>
        </ul>
        <p>
          {APP_NAME} is not affiliated with or endorsed by TVmaze, Wikipedia, the Wikimedia Foundation or Wikidata.
        </p>
      </LegalSection>
      <LegalSection title="Software">
        <p>
          {APP_NAME} is built with open-source software. Fonts DM Sans and Outfit are used under the SIL Open Font
          License.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
