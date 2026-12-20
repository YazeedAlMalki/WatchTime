import type { ReactNode } from "react";
import { Link } from "wouter";
import { AlertTriangle } from "lucide-react";
import { APP_NAME } from "@workspace/app-config";

export const LEGAL_LAST_UPDATED = "2026-12-19";

export function LegalPage({
  title,
  draft = true,
  children,
}: {
  title: string;
  draft?: boolean;
  children: ReactNode;
}) {
  return (
    <article className="container mx-auto max-w-3xl px-4 sm:px-8 py-12 text-foreground">
      <h1 className="font-display text-4xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {APP_NAME} · Last updated {LEGAL_LAST_UPDATED}
      </p>
      {draft && (
        <div
          role="note"
          className="mt-6 flex gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm leading-6"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" aria-hidden="true" />
          <p>
            <strong>DRAFT — not legal advice and not yet reviewed by a lawyer.</strong> This
            document describes what the service does today. It may change before launch, and
            names, addresses and contact details marked in [square brackets] are placeholders.
          </p>
        </div>
      )}
      <div className="mt-8 space-y-8 text-base leading-7">{children}</div>
      <nav aria-label="Legal pages" className="mt-12 border-t border-border pt-6 text-sm">
        <LegalLinks />
      </nav>
    </article>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="font-display text-2xl font-bold">{title}</h2>
      <div className="mt-3 space-y-3 text-muted-foreground [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-6">
        {children}
      </div>
    </section>
  );
}

export function LegalLinks({ className = "" }: { className?: string }) {
  const link = "text-muted-foreground underline-offset-4 hover:text-foreground hover:underline";
  return (
    <div className={`flex flex-wrap justify-center gap-x-6 gap-y-2 ${className}`}>
      <Link href="/privacy" className={link}>Privacy Policy</Link>
      <Link href="/terms" className={link}>Terms of Use</Link>
      <Link href="/support" className={link}>Support</Link>
      <Link href="/credits" className={link}>Credits</Link>
    </div>
  );
}
