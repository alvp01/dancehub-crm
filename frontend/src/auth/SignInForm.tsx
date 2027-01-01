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
    <main className="sign-in">
      <section>
        <h1>{text.title}</h1>
        <form onSubmit={submit}>
          <div aria-label="Language">
            <button type="button" onClick={() => setLanguage("en")}>English</button>
            <button type="button" onClick={() => setLanguage("es")}>Español</button>
          </div>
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
      </section>
      {signIn.isError && showError && (
        <Toast scheme="alert" message={invalidCredentials ? text.error : text.serviceError} closeLabel={text.closeNotification} onDismiss={() => setShowError(false)} />
      )}
    </main>
  );
}
