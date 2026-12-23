import { useMutation } from "@tanstack/react-query";
import type { FormEvent } from "react";

import { signInAdministrator, type AdministratorSession } from "../api/services";

export default function SignInForm({
  onSignIn
}: {
  onSignIn?: (session: AdministratorSession) => void;
} = {}) {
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
        <h1>Inicia sesión en DanceHub</h1>
        <form onSubmit={submit}>
          <label htmlFor="email">Correo electrónico</label>
          <input id="email" name="email" type="email" autoComplete="username" required />
          <label htmlFor="password">Contraseña</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
          <button type="submit" disabled={signIn.isPending}>Iniciar sesión</button>
          {signIn.isError && <p role="alert">El correo electrónico o la contraseña son incorrectos.</p>}
        </form>
      </section>
    </main>
  );
}
