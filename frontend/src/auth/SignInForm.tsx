import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { signInAdministrator, type AdministratorSession } from "../api/services";

const signInText = {
  en: {
    title: "Sign in to DanceHub",
    email: "Email",
    password: "Password",
    submit: "Sign in",
    error: "Email or password is incorrect."
  },
  es: {
    title: "Inicia sesión en DanceHub",
    email: "Correo electrónico",
    password: "Contraseña",
    submit: "Iniciar sesión",
    error: "El correo electrónico o la contraseña son incorrectos."
  }
};

export default function SignInForm({
  onSignIn
}: {
  onSignIn?: (session: AdministratorSession) => void;
} = {}) {
  const [language, setLanguage] = useState<"en" | "es">("es");
  const text = signInText[language];
  const signIn = useMutation({
    mutationFn: signInAdministrator,
    onSuccess: (session) => onSignIn?.(session)
  });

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
          <input id="email" name="email" type="email" autoComplete="username" required />
          <label htmlFor="password">{text.password}</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
          <button type="submit" disabled={signIn.isPending}>{text.submit}</button>
          {signIn.isError && <p role="alert">{text.error}</p>}
        </form>
      </section>
    </main>
  );
}
