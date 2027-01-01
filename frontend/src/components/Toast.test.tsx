import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";

import Toast from "./Toast";

test("success toast announces its message and can be dismissed", async () => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const onDismiss = vi.fn();

  await act(async () => {
    root.render(<Toast message="Academia registrada." onDismiss={onDismiss} />);
  });

  expect(container.querySelector('[role="status"]')?.textContent)
    .toContain("Academia registrada.");
  const dismiss = container.querySelector('button[aria-label="Cerrar notificación"]');
  expect(dismiss).not.toBeNull();
  await act(async () => {
    dismiss!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
  expect(onDismiss).toHaveBeenCalledOnce();
  await act(async () => root.unmount());
  container.remove();
});

test("alert toast announces an error", async () => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);

  await act(async () => {
    root.render(<Toast scheme="alert" message="No se pudo registrar la academia." onDismiss={() => {}} />);
  });

  expect(container.querySelector('[role="alert"]')?.textContent)
    .toContain("No se pudo registrar la academia.");
  await act(async () => root.unmount());
  container.remove();
});

test("toast exposes the supplied close label", async () => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const onDismiss = vi.fn();

  await act(async () => {
    root.render(<Toast message="Error" onDismiss={onDismiss} closeLabel="Close notification" />);
  });

  const dismiss = container.querySelector<HTMLButtonElement>('button[aria-label="Close notification"]');
  expect(dismiss).not.toBeNull();
  await act(async () => dismiss!.click());
  expect(onDismiss).toHaveBeenCalledOnce();
  await act(async () => root.unmount());
  container.remove();
});
