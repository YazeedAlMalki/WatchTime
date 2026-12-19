import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// If any of these loaded, a legal page would depend on Clerk being reachable.
const authenticatedAppLoaded = vi.hoisted(() => ({ value: false }));
vi.mock("@/authenticated-app", () => {
  authenticatedAppLoaded.value = true;
  return { default: () => <h1>Authenticated shell</h1> };
});
vi.mock("@/pages/landing", () => ({ default: () => <h1>Public landing</h1> }));

import App from "@/App";

describe("public legal pages", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    document.cookie = "__session=; Max-Age=0; path=/";
    document.cookie = "__client=; Max-Age=0; path=/";
    window.localStorage.removeItem("watchtime.devDemoActive");
    authenticatedAppLoaded.value = false;
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  async function visit(path: string) {
    window.history.replaceState({}, "", path);
    await act(async () => {
      root.render(<App />);
    });
  }

  it("renders the privacy policy as a DRAFT without the authenticated app", async () => {
    await visit("/privacy");
    expect(container.textContent).toContain("Privacy Policy");
    expect(container.textContent).toContain("DRAFT");
    expect(container.textContent).toContain("outside Saudi Arabia");
    expect(container.textContent).toContain("NEEDS LAWYER REVIEW");
    // Never claims compliance.
    expect(container.textContent).toContain("does not claim compliance");
    expect(authenticatedAppLoaded.value).toBe(false);
  });

  it.each([
    ["/terms", "Terms of Use", "DRAFT"],
    ["/support", "Support", "DRAFT"],
    ["/credits", "TVmaze.com", "Wikipedia"],
  ])("renders %s publicly", async (path, ...expected) => {
    await visit(path);
    for (const text of expected) expect(container.textContent).toContain(text);
    expect(authenticatedAppLoaded.value).toBe(false);
  });
});
