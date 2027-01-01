import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, test, vi } from "vitest";

import App from "../App";
import { fetchHealthMessage, signInAdministrator } from "../api/services";
import SignInForm from "./SignInForm";

const http = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  config: undefined as unknown
}));

vi.mock("axios", () => ({
  default: {
    create: (config: unknown) => {
      http.config = config;
      return http;
    },
    isAxiosError: (error: unknown) =>
      typeof error === "object" && error !== null && "isAxiosError" in error
  }
}));

afterEach(() => {
  vi.clearAllMocks();
  document.body.innerHTML = "";
  window.history.replaceState({}, "", "/");
});

test("frontend_auth_requests_send_cookies", () => {
  expect(http.config).toMatchObject({ withCredentials: true });
});

test("sign_in_distinguishes_invalid_credentials_from_service_failures", async () => {
  const credentials = { email: "jamie@example.com", password: "wrong-password" };
  const serviceFailure = { isAxiosError: true, response: { status: 503 } };
  const networkFailure = { isAxiosError: true };
  http.post
    .mockRejectedValueOnce({ isAxiosError: true, response: { status: 401 } })
    .mockRejectedValueOnce(serviceFailure)
    .mockRejectedValueOnce(networkFailure);

  await expect(signInAdministrator(credentials)).rejects.toMatchObject({
    name: "InvalidCredentialsError"
  });
  await expect(signInAdministrator(credentials)).rejects.toBe(serviceFailure);
  await expect(signInAdministrator(credentials)).rejects.toBe(networkFailure);
});

test("app_renews_expired_access_and_retries_request", async () => {
  http.get
    .mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 401 }
    })
    .mockResolvedValueOnce({ data: { message: "DanceHub CRM is ready" } });
  http.post.mockResolvedValueOnce({ data: { message: "Session renewed." } });

  await expect(fetchHealthMessage()).resolves.toBe("DanceHub CRM is ready");

  expect(http.post).toHaveBeenCalledWith("/api/v1/auth/refresh");
  expect(http.get).toHaveBeenCalledTimes(2);
  expect(http.get).toHaveBeenLastCalledWith("/api/v1/health");
});

test("app_restores_crm_home_after_browser_reload_with_valid_cookie", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  http.get.mockResolvedValueOnce({
    data: {
      name: "Jamie Chen",
      email: "jamie@example.com",
      academy_name: "Acme Dance Academy"
    }
  });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    );
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  expect(container.textContent).toContain("Acme Dance Academy");
  expect(container.textContent).toContain("Jamie Chen");

  await act(async () => root.unmount());
});

test("app_restores_session_after_reload_with_valid_refresh_cookie", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  http.get
    .mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 401 }
    })
    .mockResolvedValueOnce({
      data: {
        name: "Jamie Chen",
        email: "jamie@example.com",
        academy_name: "Acme Dance Academy"
      }
    })
    .mockResolvedValueOnce({ data: { message: "Backend is running" } });
  http.post.mockResolvedValueOnce({ data: { message: "Session renewed." } });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    );
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  expect(http.post).toHaveBeenCalledWith("/api/v1/auth/refresh");
  expect(container.textContent).toContain("Acme Dance Academy");
  expect(container.textContent).toContain("Jamie Chen");

  await act(async () => root.unmount());
});

test("session_check_loading_message_is_in_spanish", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  http.get.mockImplementationOnce(() => new Promise(() => {}));

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    );
  });

  expect(container.textContent).toContain("Comprobando tu sesión...");

  await act(async () => root.unmount());
});

test("session_check_failure_message_is_in_spanish", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  http.get.mockRejectedValueOnce({
    isAxiosError: true,
    response: { status: 503 }
  });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    );
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  expect(container.querySelector('[role="alert"]')?.textContent).toBe(
    "No se pudo verificar tu sesión."
  );

  await act(async () => root.unmount());
});

test("signed_out_app_renders_email_and_password_fields", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  http.post.mockRejectedValueOnce({
    isAxiosError: true,
    response: { status: 401 }
  });
  http.get.mockRejectedValueOnce({
    isAxiosError: true,
    response: { status: 401 }
  });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    );
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  expect(container.querySelector('input[type="email"]')).not.toBeNull();
  expect(container.querySelector('input[type="password"]')).not.toBeNull();

  await act(async () => root.unmount());
});

test("sign_in_screen_exposes_english_and_spanish_language_choices", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <SignInForm />
      </QueryClientProvider>
    );
  });

  const buttonLabels = Array.from(container.querySelectorAll("button"))
    .map((button) => button.textContent?.trim());

  expect(buttonLabels).toContain("English");
  expect(buttonLabels).toContain("Español");

  await act(async () => root.unmount());
});

test("choosing_english_translates_sign_in_content_and_validation", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  http.post.mockRejectedValueOnce({
    isAxiosError: true,
    response: { status: 401 }
  });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <SignInForm />
      </QueryClientProvider>
    );
  });

  const englishButton = Array.from(container.querySelectorAll("button")).find(
    (button) => button.textContent?.trim() === "English"
  );
  await act(async () => {
    englishButton!.dispatchEvent(new Event("click", { bubbles: true }));
  });

  expect(container.querySelector("h1")?.textContent).toBe("Sign in to DanceHub");
  expect(container.querySelector('label[for="email"]')?.textContent).toBe("Email");
  expect(container.querySelector('label[for="password"]')?.textContent).toBe("Password");
  expect(container.querySelector('button[type="submit"]')?.textContent).toBe("Sign in");

  (document.getElementById("email") as HTMLInputElement).value = "jamie@example.com";
  (document.getElementById("password") as HTMLInputElement).value = "wrong-password";
  await act(async () => {
    container.querySelector("form")!.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true })
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  expect(container.querySelector('[role="alert"]')?.textContent).toBe(
    "Email or password is incorrect."
  );

  await act(async () => root.unmount());
});

test("choosing_spanish_translates_sign_in_content_and_validation", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  http.post.mockRejectedValueOnce({
    isAxiosError: true,
    response: { status: 401 }
  });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <SignInForm />
      </QueryClientProvider>
    );
  });

  const buttons = Array.from(container.querySelectorAll("button"));
  await act(async () => {
    buttons.find((button) => button.textContent?.trim() === "English")!.click();
  });
  (document.getElementById("email") as HTMLInputElement).value = "jamie@example.com";
  (document.getElementById("password") as HTMLInputElement).value = "wrong-password";
  await act(async () => {
    container.querySelector("form")!.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true })
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(container.querySelector('[role="alert"]')?.textContent).toBe(
    "Email or password is incorrect."
  );
  await act(async () => {
    buttons.find((button) => button.textContent?.trim() === "Español")!.click();
  });

  expect(container.querySelector("h1")?.textContent).toBe("Inicia sesión en DanceHub");
  expect(container.querySelector('label[for="email"]')?.textContent).toBe("Correo electrónico");
  expect(container.querySelector('label[for="password"]')?.textContent).toBe("Contraseña");
  expect(container.querySelector('button[type="submit"]')?.textContent).toBe("Iniciar sesión");
  expect(container.querySelector('[role="alert"]')?.textContent).toBe(
    "El correo electrónico o la contraseña son incorrectos."
  );

  await act(async () => root.unmount());
});

test("failed_sign_in_shows_an_error_toast_and_marks_fields_invalid", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  http.post.mockRejectedValueOnce({
    isAxiosError: true,
    response: { status: 401 }
  });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <SignInForm />
      </QueryClientProvider>
    );
  });
  (document.getElementById("email") as HTMLInputElement).value = "jamie@example.com";
  (document.getElementById("password") as HTMLInputElement).value = "wrong-password";
  await act(async () => {
    container.querySelector("form")!.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true })
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  const alert = container.querySelector('[role="alert"]');
  expect(alert?.textContent).toContain("El correo electrónico o la contraseña son incorrectos.");
  expect(alert?.querySelector('button[aria-label="Cerrar notificación"]')).not.toBeNull();
  expect(container.querySelector("#email")?.getAttribute("aria-invalid")).toBe("true");
  expect(container.querySelector("#password")?.getAttribute("aria-invalid")).toBe("true");

  await act(async () => root.unmount());
});

test.each([
  ["server", { isAxiosError: true, response: { status: 503 } }],
  ["network", { isAxiosError: true }]
])("sign_in_shows_localized_service_error_for_%s_failure", async (_kind, failure) => {
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  http.post.mockRejectedValueOnce(failure);

  await act(async () => {
    root.render(<QueryClientProvider client={queryClient}><SignInForm /></QueryClientProvider>);
  });
  (document.getElementById("email") as HTMLInputElement).value = "jamie@example.com";
  (document.getElementById("password") as HTMLInputElement).value = "some-password";
  await act(async () => {
    container.querySelector("form")!.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true })
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  expect(container.querySelector('[role="alert"]')?.textContent)
    .toContain("No se pudo iniciar sesión. Inténtalo de nuevo.");
  expect(container.querySelector("#email")?.getAttribute("aria-invalid")).not.toBe("true");
  expect(container.querySelector("#password")?.getAttribute("aria-invalid")).not.toBe("true");
  await act(async () => {
    Array.from(container.querySelectorAll("button"))
      .find((button) => button.textContent?.trim() === "English")!.click();
  });
  expect(container.querySelector('[role="alert"]')?.textContent)
    .toContain("Could not sign in. Please try again.");
  await act(async () => root.unmount());
});

test("dismissed_sign_in_error_toast_returns_after_another_failed_attempt", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const failure = { isAxiosError: true, response: { status: 401 } };
  http.post.mockRejectedValueOnce(failure).mockRejectedValueOnce(failure);

  await act(async () => {
    root.render(<QueryClientProvider client={queryClient}><SignInForm /></QueryClientProvider>);
  });
  (document.getElementById("email") as HTMLInputElement).value = "jamie@example.com";
  (document.getElementById("password") as HTMLInputElement).value = "wrong-password";
  const form = container.querySelector("form")!;
  await act(async () => {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  await act(async () => {
    container.querySelector<HTMLButtonElement>('button[aria-label="Cerrar notificación"]')!.click();
  });
  expect(container.querySelector('[role="alert"]')).toBeNull();
  expect(container.querySelector("#email")?.getAttribute("aria-invalid")).toBe("true");
  expect(container.querySelector("#password")?.getAttribute("aria-invalid")).toBe("true");

  await act(async () => {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(container.querySelector('[role="alert"]')?.textContent)
    .toContain("El correo electrónico o la contraseña son incorrectos.");
  expect(http.post).toHaveBeenCalledTimes(2);
  await act(async () => root.unmount());
});

test("switching_language_updates_the_visible_toast_and_close_label", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  http.post.mockRejectedValueOnce({ isAxiosError: true, response: { status: 401 } });

  await act(async () => {
    root.render(<QueryClientProvider client={queryClient}><SignInForm /></QueryClientProvider>);
  });
  (document.getElementById("email") as HTMLInputElement).value = "jamie@example.com";
  (document.getElementById("password") as HTMLInputElement).value = "wrong-password";
  await act(async () => {
    container.querySelector("form")!.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true })
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(container.querySelector('[role="alert"]')?.textContent)
    .toContain("El correo electrónico o la contraseña son incorrectos.");
  expect(container.querySelector('button[aria-label="Cerrar notificación"]')).not.toBeNull();

  await act(async () => {
    Array.from(container.querySelectorAll("button"))
      .find((button) => button.textContent?.trim() === "English")!.click();
  });
  expect(container.querySelector('[role="alert"]')?.textContent)
    .toContain("Email or password is incorrect.");
  expect(container.querySelector('button[aria-label="Close notification"]')).not.toBeNull();
  await act(async () => root.unmount());
});

test("signed_out_sign_in_labels_and_actions_are_in_spanish", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  http.get.mockRejectedValueOnce({
    isAxiosError: true,
    response: { status: 401 }
  });
  http.post.mockRejectedValueOnce({
    isAxiosError: true,
    response: { status: 401 }
  });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    );
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  expect(container.querySelector("h1")?.textContent).toBe("Inicia sesión en DanceHub");
  expect(container.querySelector('label[for="email"]')?.textContent).toBe("Correo electrónico");
  expect(container.querySelector('label[for="password"]')?.textContent).toBe("Contraseña");
  expect(container.querySelector('button[type="submit"]')?.textContent).toBe("Iniciar sesión");

  await act(async () => root.unmount());
});

test("sign_in_form_submits_credentials_and_returns_administrator_session", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  const administrator = {
    name: "Jamie Chen",
    email: "jamie@example.com",
    academy_name: "Acme Dance Academy"
  };
  const onSignIn = vi.fn();
  http.post.mockResolvedValueOnce({ data: { message: "Signed in." } });
  http.get.mockResolvedValueOnce({ data: administrator });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <SignInForm onSignIn={onSignIn} />
      </QueryClientProvider>
    );
  });

  (document.getElementById("email") as HTMLInputElement).value = "jamie@example.com";
  (document.getElementById("password") as HTMLInputElement).value = "DanceHub!2026";
  await act(async () => {
    container.querySelector("form")!.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true })
    );
  });

  expect(http.post).toHaveBeenCalledWith("/api/v1/auth/login", {
    email: "jamie@example.com",
    password: "DanceHub!2026"
  });
  expect(http.get).toHaveBeenCalledWith("/api/v1/auth/me");
  expect(onSignIn).toHaveBeenCalledWith(administrator);

  await act(async () => root.unmount());
});

test("sign_in_form_displays_generic_error_for_invalid_credentials", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  http.post.mockRejectedValueOnce({
    isAxiosError: true,
    response: { status: 401 }
  });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <SignInForm />
      </QueryClientProvider>
    );
  });
  (document.getElementById("email") as HTMLInputElement).value = "jamie@example.com";
  (document.getElementById("password") as HTMLInputElement).value = "wrong-password";
  await act(async () => {
    container.querySelector("form")!.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true })
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  expect(container.querySelector('[role="alert"]')?.textContent).toBe(
    "El correo electrónico o la contraseña son incorrectos."
  );

  await act(async () => root.unmount());
});

test("successful_sign_in_displays_crm_home", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  http.post
    .mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 401 }
    })
    .mockResolvedValueOnce({ data: { message: "Signed in." } });
  http.get
    .mockRejectedValueOnce({ isAxiosError: true, response: { status: 401 } })
    .mockResolvedValueOnce({
      data: {
        name: "Jamie Chen",
        email: "jamie@example.com",
        academy_name: "Acme Dance Academy"
      }
    })
    .mockResolvedValueOnce({ data: { message: "Backend is running" } });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    );
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  (document.getElementById("email") as HTMLInputElement).value = "jamie@example.com";
  (document.getElementById("password") as HTMLInputElement).value = "DanceHub!2026";
  await act(async () => {
    container.querySelector("form")!.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true })
    );
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  expect(container.textContent).toContain("Acme Dance Academy");
  expect(container.textContent).toContain("Jamie Chen");

  await act(async () => root.unmount());
});

test("signed_in_app_sign_out_returns_to_sign_in", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const container = document.getElementById("root")!;
  const root = createRoot(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  http.get
    .mockResolvedValueOnce({
      data: {
        name: "Jamie Chen",
        email: "jamie@example.com",
        academy_name: "Acme Dance Academy"
      }
    })
    .mockResolvedValueOnce({ data: { message: "Backend is running" } });
  http.post.mockResolvedValueOnce({ data: { message: "Signed out." } });

  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    );
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  const signOutButton = Array.from(container.querySelectorAll("button")).find(
    (button) => button.textContent?.trim() === "Sign out"
  );
  expect(signOutButton).toBeDefined();
  await act(async () => {
    signOutButton!.dispatchEvent(new Event("click", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  expect(http.post).toHaveBeenCalledWith("/api/v1/auth/logout");
  expect(container.textContent).toContain("Inicia sesión en DanceHub");

  await act(async () => root.unmount());
});
