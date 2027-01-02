import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { InvalidCredentialsError, signInAdministrator, type AdministratorSession } from "../api/services";
import Toast from "../components/Toast";
import { translations } from "../utils/i18n/translations";

export default function SignInForm({
  onSignIn
}: {
  onSignIn?: (session: AdministratorSession) => void;
} = {}) {
  const [language, setLanguage] = useState<keyof typeof translations>("es");
  const [showError, setShowError] = useState(false);
  const text = translations[language].signIn;
  const signIn = useMutation({
    mutationFn: signInAdministrator,
    onSuccess: (session) => onSignIn?.(session),
    onError: () => setShowError(true)
  });
  const invalidCredentials = signIn.error instanceof InvalidCredentialsError;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    signIn.mutate({
      email: String(data.get("email") ?? ""),
      password: String(data.get("password") ?? "")
    });
  }

  return (
    <main className="sign-in auth-shell">
      <section className="auth-card">
        <aside className="auth-brand" aria-label="DanceHub">
          <div className="brand-mark" aria-hidden="true">
            <span>D</span>
            <span>H</span>
          </div>
          <div className="brand-copy">
            <p className="brand-name">DanceHub</p>
            <h2>{text.brandTitle}</h2>
            <p>{text.brandText}</p>
          </div>
          <div className="brand-rhythm" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
        </aside>
        <div className="auth-panel">
          <div className="language-switch" aria-label={text.languageLabel}>
            <button
              type="button"
              className={language === "en" ? "is-active" : undefined}
              aria-pressed={language === "en"}
              onClick={() => setLanguage("en")}
            >
              English
            </button>
            <button
              type="button"
              className={language === "es" ? "is-active" : undefined}
              aria-pressed={language === "es"}
              onClick={() => setLanguage("es")}
            >
              Español
            </button>
          </div>
          <h1>{text.title}</h1>
          <form onSubmit={submit}>
            <label htmlFor="email">{text.email}</label>
            <input id="email" name="email" type="email" autoComplete="username" aria-invalid={invalidCredentials} required />
            <label htmlFor="password">{text.password}</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              aria-invalid={invalidCredentials}
              required
            />
            <button type="submit" disabled={signIn.isPending}>{text.submit}</button>
          </form>
        </div>
      </section>
      {signIn.isError && showError && (
        <Toast
          scheme="alert"
          message={invalidCredentials ? text.error : text.serviceError}
          closeLabel={text.closeNotification}
          onDismiss={() => setShowError(false)}
        />
      )}
    </main>
  );
}
