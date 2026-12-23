import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, test, vi } from "vitest";

import App from "./App";

const http = vi.hoisted(() => ({
  post: vi.fn(),
  get: vi.fn()
}));

vi.mock("axios", () => ({
  default: {
    create: () => http,
    isAxiosError: (error: unknown) =>
      typeof error === "object" && error !== null && "isAxiosError" in error
  }
}));

afterEach(() => {
  vi.clearAllMocks();
  document.body.innerHTML = "";
  window.history.replaceState({}, "", "/");
});

test("registration_form_displays_all_labels_and_password_requirements_in_spanish", async () => {
  window.history.replaceState({}, "", "/operator/register");
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    );
  });

  expect(container.textContent).toContain("Registrar una academia");
  expect(Array.from(container.querySelectorAll("label")).map((label) => label.textContent)).toEqual([
    "Clave de operador",
    "Nombre de la academia",
    "Teléfono de la academia",
    "Nombre del administrador",
    "Correo electrónico del administrador",
    "Contraseña del administrador"
  ]);
  expect(container.textContent).toContain(
    "Al menos 12 caracteres, una letra mayúscula, un número y uno de estos caracteres: - ! # = ?."
  );
  expect(container.querySelector('button[type="submit"]')?.textContent).toBe("Registrar academia");

  await act(async () => root.unmount());
});

test("registration form submits details and displays server errors and success", async () => {
  window.history.replaceState({}, "", "/operator/register");
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  http.post
    .mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 422, data: { detail: "Password needs an uppercase letter." } }
    })
    .mockResolvedValueOnce({ data: {} });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    );
  });

  const values = {
    "Operator secret": "test-operator-secret",
    "Academy name": "Acme Dance Academy",
    "Academy phone": "+1-555-555-0100",
    "Administrator name": "Jamie Chen",
    "Administrator email": "jamie@example.com",
    "Administrator password": "DanceHub!2026"
  };
  for (const [labelText, value] of Object.entries(values)) {
    const label = Array.from(container.querySelectorAll("label")).find(
      (element) => element.textContent?.trim() === labelText
    );
    expect(label, `Missing label: ${labelText}`).toBeDefined();
    const input = document.getElementById(label!.htmlFor);
    expect(input).toBeInstanceOf(HTMLInputElement);
    (input as HTMLInputElement).value = value;
  }

  const form = container.querySelector("form");
  expect(form).not.toBeNull();
  await act(async () => {
    form!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  expect(http.post).toHaveBeenCalledWith(
    "/api/v1/operator/registration",
    {
      academy_name: "Acme Dance Academy",
      academy_phone: "+1-555-555-0100",
      administrator_name: "Jamie Chen",
      administrator_email: "jamie@example.com",
      administrator_password: "DanceHub!2026"
    },
    { headers: { "X-Operator-Secret": "test-operator-secret" } }
  );
  expect(container.textContent).toContain("Password needs an uppercase letter.");

  await act(async () => {
    form!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(container.textContent).toContain("Academy registered");

  await act(async () => root.unmount());
});
