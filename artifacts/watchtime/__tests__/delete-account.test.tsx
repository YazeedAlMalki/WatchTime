import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  mutate: vi.fn(),
  signOut: vi.fn().mockResolvedValue(undefined),
  toast: vi.fn(),
}));

vi.mock("@workspace/api-client-react", () => ({
  useDeleteMe: () => ({ isPending: false, mutate: mocks.mutate }),
}));
vi.mock("@clerk/react", () => ({ useClerk: () => ({ signOut: mocks.signOut }) }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: mocks.toast }) }));

import { DeleteAccountSection } from "@/components/profile/delete-account";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  mocks.mutate.mockReset();
  mocks.signOut.mockClear();
  mocks.toast.mockClear();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  document.body.innerHTML = "";
});

function typeInto(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  act(() => {
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("DeleteAccountSection", () => {
  it("does not offer deletion to the administrator", () => {
    act(() => root.render(<DeleteAccountSection isAdmin />));
    expect(container.textContent).toContain("administrator account cannot be deleted");
    expect(container.querySelector("button")).toBeNull();
  });

  it("requires typing DELETE, then deletes and signs out", async () => {
    act(() => root.render(<DeleteAccountSection isAdmin={false} />));
    const trigger = container.querySelector("button") as HTMLButtonElement;
    act(() => trigger.click());

    const input = document.body.querySelector("#delete-account-confirm") as HTMLInputElement;
    expect(input).not.toBeNull();
    const confirm = Array.from(document.body.querySelectorAll("button")).find(
      (b) => b.textContent === "Delete my account",
    ) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);

    typeInto(input, "delete");
    expect(confirm.disabled).toBe(true);
    typeInto(input, "DELETE");
    expect(confirm.disabled).toBe(false);

    act(() => confirm.click());
    expect(mocks.mutate).toHaveBeenCalledTimes(1);
    const [vars, callbacks] = mocks.mutate.mock.calls[0];
    expect(vars).toEqual({ data: { confirm: "DELETE" } });

    await act(async () => {
      await callbacks.onSuccess();
    });
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
  });

  it("tells the user to retry when only the sign-in account removal failed", () => {
    act(() => root.render(<DeleteAccountSection isAdmin={false} />));
    act(() => (container.querySelector("button") as HTMLButtonElement).click());
    typeInto(document.body.querySelector("#delete-account-confirm") as HTMLInputElement, "DELETE");
    const confirm = Array.from(document.body.querySelectorAll("button")).find(
      (b) => b.textContent === "Delete my account",
    ) as HTMLButtonElement;
    act(() => confirm.click());
    const [, callbacks] = mocks.mutate.mock.calls[0];
    act(() => callbacks.onError({ status: 502 }));
    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Almost done", variant: "destructive" }),
    );
  });
});
