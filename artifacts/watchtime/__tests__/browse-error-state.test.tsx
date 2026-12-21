import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  query: {} as Record<string, unknown>,
  refetch: vi.fn(),
}));

vi.mock("@workspace/api-client-react", () => ({
  useListTitles: () => mocks.query,
}));
vi.mock("@/components/ui/poster-card", () => ({
  PosterCard: ({ title }: { title: { name: string } }) => <div>{title.name}</div>,
}));
vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn() }));

import BrowsePage from "@/pages/browse";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  mocks.refetch.mockReset();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function renderWith(query: Record<string, unknown>) {
  mocks.query = { isLoading: false, isSuccess: false, isError: false, refetch: mocks.refetch, ...query };
  act(() => root.render(<BrowsePage />));
}

describe("BrowsePage error state", () => {
  it("shows a retryable error instead of 'No titles found' when loading fails", () => {
    renderWith({ isError: true, error: new Error("boom"), data: undefined });
    const alert = container.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain("Couldn't load titles");
    expect(alert?.textContent).toContain("Something went wrong");
    expect(container.textContent).not.toContain("No titles found");
    expect(container.textContent).not.toContain("Page 1");

    const retry = Array.from(container.querySelectorAll("button")).find((b) => b.textContent === "Try again");
    act(() => retry!.click());
    expect(mocks.refetch).toHaveBeenCalledTimes(1);
  });

  it("explains a 429 rate-limit response", () => {
    renderWith({ isError: true, error: Object.assign(new Error("429"), { status: 429 }), data: undefined });
    expect(container.querySelector('[role="alert"]')?.textContent).toContain("Too many requests");
  });

  it("still shows the empty state when the request succeeds with no results", () => {
    renderWith({ isSuccess: true, data: [] });
    expect(container.querySelector('[role="alert"]')).toBeNull();
    expect(container.textContent).toContain("No titles found");
  });
});
