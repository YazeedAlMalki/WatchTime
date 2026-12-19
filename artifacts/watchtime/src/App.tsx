import { lazy, Suspense, type ReactElement } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Route, Router as WouterRouter, Switch, useLocation } from "wouter";

import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { queryClient } from "@/lib/query-client";
import LandingPage from "@/pages/landing";
import PrivacyPage from "@/pages/legal/privacy";
import TermsPage from "@/pages/legal/terms";
import SupportPage from "@/pages/legal/support";
import CreditsPage from "@/pages/legal/credits";
import { LegalLinks } from "@/pages/legal/legal-layout";

const AuthenticatedApp = lazy(() => import("@/authenticated-app"));
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function hasSessionHint(): boolean {
  return (
    document.cookie.split(";").some((cookie) => {
      const name = cookie.trim().split("=")[0];
      return name === "__session" || name === "__client";
    }) ||
    window.localStorage.getItem("watchtime.devDemoActive") === "1"
  );
}

function PublicLanding() {
  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-background">
      <PublicNavbar />
      <main className="flex w-full flex-1 flex-col">
        <LandingPage />
      </main>
    </div>
  );
}

// Legal/credits pages are public documents: they must load without Clerk or a session.
const PUBLIC_DOCUMENTS = {
  "/privacy": PrivacyPage,
  "/terms": TermsPage,
  "/support": SupportPage,
  "/credits": CreditsPage,
} as const;

function PublicDocument({ Page }: { Page: () => ReactElement }) {
  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-background">
      <PublicNavbar />
      <main className="flex w-full flex-1 flex-col">
        <Page />
      </main>
      <footer className="border-t border-border bg-card py-6 text-sm">
        <LegalLinks />
      </footer>
    </div>
  );
}

function SessionLoading() {
  return <div className="min-h-[100dvh] bg-background" aria-label="Loading session" />;
}

function AppRouter() {
  const [location] = useLocation();
  const isPublicDocument = location in PUBLIC_DOCUMENTS;
  const needsAuth = (location !== "/" && !isPublicDocument) || hasSessionHint();

  if (!needsAuth) {
    return (
      <Switch>
        <Route path="/" component={PublicLanding} />
        {Object.entries(PUBLIC_DOCUMENTS).map(([path, Page]) => (
          <Route key={path} path={path}>
            <PublicDocument Page={Page} />
          </Route>
        ))}
      </Switch>
    );
  }

  return (
    <Suspense fallback={<SessionLoading />}>
      <AuthenticatedApp />
    </Suspense>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={basePath}>
        <AppRouter />
      </WouterRouter>
    </QueryClientProvider>
  );
}