import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, test, vi } from "vitest";

import App from "../App";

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
  vi.resetAllMocks();
  document.body.innerHTML = "";
  window.history.replaceState({}, "", "/");
});

test("authenticated administrator visiting registration is redirected to the dashboard", async () => {
  window.history.replaceState({}, "", "/operator/register");
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  http.get
    .mockResolvedValueOnce({
      data: { name: "Jamie Chen", email: "jamie@example.com", academy_name: "Acme Dance Academy" }
    })
    .mockResolvedValueOnce({ data: { message: "Backend is running" } });

  await act(async () => {
    root.render(<QueryClientProvider client={queryClient}><App /></QueryClientProvider>);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });

  expect(window.location.pathname).toBe("/");
  expect(container.textContent).toContain("Acme Dance Academy");
  expect(container.textContent).toContain("Jamie Chen");
  expect(container.querySelector("form")).toBeNull();
  await act(async () => root.unmount());
});

test("registration stays unavailable when the session check fails", async () => {
  window.history.replaceState({}, "", "/operator/register");
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  http.get.mockRejectedValueOnce({ isAxiosError: true, response: { status: 503 } });

  await act(async () => {
    root.render(<QueryClientProvider client={queryClient}><App /></QueryClientProvider>);
  });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });

  expect(container.querySelector('[role="alert"]')?.textContent)
    .toBe("No se pudo verificar tu sesión.");
  expect(container.querySelector("form")).toBeNull();
  expect(window.location.pathname).toBe("/operator/register");
  expect(http.post).not.toHaveBeenCalled();
  await act(async () => root.unmount());
});

test("registration_form_displays_all_labels_and_password_requirements_in_spanish", async () => {
  window.history.replaceState({}, "", "/operator/register");
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  http.get.mockRejectedValueOnce({ isAxiosError: true, response: { status: 401 } });
  http.post.mockRejectedValueOnce({ isAxiosError: true, response: { status: 401 } });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    );
  });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });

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

test("registration displays errors and signs out a session started after the form opens", async () => {
  window.history.replaceState({}, "", "/operator/register");
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  let sessionActive = false;
  http.get.mockRejectedValueOnce({ isAxiosError: true, response: { status: 401 } });
  http.post
    .mockRejectedValueOnce({ isAxiosError: true, response: { status: 401 } })
    .mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 422, data: { detail: "Password needs an uppercase letter." } }
    })
    .mockImplementationOnce(async () => {
      sessionActive = true;
      return { data: {} };
    })
    .mockImplementationOnce(async () => {
      expect(sessionActive).toBe(true);
      sessionActive = false;
      return { data: { message: "Signed out." } };
    });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    );
  });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });

  const values = {
    "Clave de operador": "test-operator-secret",
    "Nombre de la academia": "Acme Dance Academy",
    "Teléfono de la academia": "+1-555-555-0100",
    "Nombre del administrador": "Jamie Chen",
    "Correo electrónico del administrador": "jamie@example.com",
    "Contraseña del administrador": "DanceHub!2026"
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
  const errorToast = container.querySelector('[role="alert"].toast');
  expect(errorToast?.textContent).toContain("Revisa los datos y la contraseña");
  expect(window.location.pathname).toBe("/operator/register");
  await act(async () => {
    (errorToast!.querySelector('button[aria-label="Cerrar notificación"]') as HTMLButtonElement).click();
  });
  expect(container.querySelector('[role="alert"].toast')).toBeNull();
  expect(container.textContent).toContain("Revisa los datos y la contraseña");

  await act(async () => {
    form!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(http.post).toHaveBeenLastCalledWith("/api/v1/auth/logout");
  expect(sessionActive).toBe(false);
  expect(queryClient.getQueryData(["administrator-session"])).toBeNull();
  expect(window.location.pathname).toBe("/");
  expect(container.querySelector("h1")?.textContent).toBe("Inicia sesión en DanceHub");
  expect(container.querySelector('[role="status"]')?.textContent)
    .toContain("Academia registrada correctamente.");

  await act(async () => root.unmount());
});

test("sign-out failure after registration can be retried without registering again", async () => {
  window.history.replaceState({}, "", "/operator/register");
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  http.get.mockRejectedValueOnce({ isAxiosError: true, response: { status: 401 } });
  http.post
    .mockRejectedValueOnce({ isAxiosError: true, response: { status: 401 } })
    .mockResolvedValueOnce({ data: {} })
    .mockRejectedValueOnce(new Error("Service unavailable"))
    .mockResolvedValueOnce({ data: {} });

  await act(async () => {
    root.render(<QueryClientProvider client={queryClient}><App /></QueryClientProvider>);
  });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
  const form = container.querySelector("form")!;
  for (const [name, value] of Object.entries({
    operator_secret: "test-operator-secret",
    academy_name: "Acme Dance Academy",
    academy_phone: "+1-555-555-0100",
    administrator_name: "Jamie Chen",
    administrator_email: "jamie@example.com",
    administrator_password: "DanceHub!2026"
  })) {
    (form.elements.namedItem(name) as HTMLInputElement).value = value;
  }
  await act(async () => {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });

  expect(container.textContent).toContain("La academia se registró correctamente.");
  expect(container.querySelector('[role="alert"]')?.textContent)
    .toContain("No se pudo cerrar la sesión");
  expect(window.location.pathname).toBe("/operator/register");
  expect(container.querySelector("form")).toBeNull();
  await act(async () => {
    container.querySelector("button")!.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
  expect(http.post.mock.calls.filter(([url]) => url === "/api/v1/operator/registration"))
    .toHaveLength(1);
  expect(window.location.pathname).toBe("/");
  expect(container.querySelector('[role="status"]')?.textContent)
    .toContain("Academia registrada correctamente.");
  await act(async () => root.unmount());
});
