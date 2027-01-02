import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { useState, type FormEvent } from "react";

import { registerAcademy, signOutAdministrator } from "../api/services";
import Toast from "../components/Toast";

export default function RegistrationForm({ onComplete }: { onComplete: () => void }) {
  const [showErrorToast, setShowErrorToast] = useState(false);
  const signOut = useMutation({
    mutationFn: signOutAdministrator,
    onSuccess: onComplete
  });
  const registration = useMutation({
    mutationFn: ({ details, secret }: {
      details: Parameters<typeof registerAcademy>[0];
      secret: string;
    }) => registerAcademy(details, secret),
    onMutate: () => setShowErrorToast(false),
    onError: () => setShowErrorToast(true),
    onSuccess: () => signOut.mutate()
  });

  if (registration.isSuccess) {
    return (
      <main className="registration auth-shell auth-complete">
        <section className="auth-card compact-card">
          <div className="complete-mark" aria-hidden="true">DH</div>
          <p className="complete-title">La academia se registró correctamente.</p>
          {signOut.isError ? (
            <>
              <p role="alert">No se pudo cerrar la sesión. Inténtalo de nuevo.</p>
              <button type="button" onClick={() => signOut.mutate()}>Reintentar</button>
            </>
          ) : <p>Cerrando la sesión...</p>}
        </section>
      </main>
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    registration.mutate({
      secret: String(data.get("operator_secret") ?? ""),
      details: {
        academy_name: String(data.get("academy_name") ?? ""),
        academy_phone: String(data.get("academy_phone") ?? ""),
        administrator_name: String(data.get("administrator_name") ?? ""),
        administrator_email: String(data.get("administrator_email") ?? ""),
        administrator_password: String(data.get("administrator_password") ?? "")
      }
    });
  }

  let errorMessage = "No se pudo registrar la academia. Inténtalo de nuevo.";
  if (axios.isAxiosError(registration.error)) {
    switch (registration.error.response?.status) {
      case 403:
        errorMessage = "La clave de operador no es válida.";
        break;
      case 409:
        errorMessage = "El nombre, teléfono o correo ya están registrados. Revisa los datos.";
        break;
      case 422:
        errorMessage = "Revisa los datos y la contraseña e inténtalo de nuevo.";
        break;
    }
  }

  return (
    <main className="registration auth-shell">
      {registration.isError && showErrorToast && (
        <Toast
          message={errorMessage}
          role="alert"
          onDismiss={() => setShowErrorToast(false)}
        />
      )}
      <section className="auth-card registration-card">
        <aside className="auth-brand registration-brand" aria-label="DanceHub">
          <div className="brand-mark" aria-hidden="true">
            <span>D</span>
            <span>H</span>
          </div>
          <div className="brand-copy">
            <p className="brand-name">DanceHub</p>
            <h2>Una nueva academia comienza aquí.</h2>
            <p>Crea el centro y deja listo a su primer administrador.</p>
          </div>
          <div className="brand-rhythm" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
        </aside>
        <div className="auth-panel registration-panel">
          <h1>Registrar una academia</h1>
          <form onSubmit={submit}>
            <div className="registration-fields">
              <div className="field field-full">
                <label htmlFor="operator-secret">Clave de operador</label>
                <input id="operator-secret" name="operator_secret" type="password" required />
              </div>
              <div className="field">
                <label htmlFor="academy-name">Nombre de la academia</label>
                <input id="academy-name" name="academy_name" required />
              </div>
              <div className="field">
                <label htmlFor="academy-phone">Teléfono de la academia</label>
                <input id="academy-phone" name="academy_phone" type="tel" required />
              </div>
              <div className="field">
                <label htmlFor="administrator-name">Nombre del administrador</label>
                <input id="administrator-name" name="administrator_name" required />
              </div>
              <div className="field">
                <label htmlFor="administrator-email">Correo electrónico del administrador</label>
                <input id="administrator-email" name="administrator_email" type="email" required />
              </div>
              <div className="field field-full">
                <label htmlFor="administrator-password">Contraseña del administrador</label>
                <input
                  id="administrator-password"
                  name="administrator_password"
                  type="password"
                  aria-describedby="password-requirements"
                  required
                />
                <p id="password-requirements">
                  Al menos 12 caracteres, una letra mayúscula, un número y uno de estos caracteres: - ! # = ?.
                </p>
              </div>
            </div>
            <button type="submit" disabled={registration.isPending}>Registrar academia</button>
            {registration.isError ? <p className="form-error">{errorMessage}</p> : null}
          </form>
        </div>
      </section>
    </main>
  );
}
