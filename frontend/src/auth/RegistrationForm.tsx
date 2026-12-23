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
      <main className="registration">
        <p>La academia se registró correctamente.</p>
        {signOut.isError ? (
          <>
            <p role="alert">No se pudo cerrar la sesión. Inténtalo de nuevo.</p>
            <button type="button" onClick={() => signOut.mutate()}>Reintentar</button>
          </>
        ) : <p>Cerrando la sesión...</p>}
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
    <main className="registration">
      {registration.isError && showErrorToast && (
        <Toast message={errorMessage} role="alert" onDismiss={() => setShowErrorToast(false)} />
      )}
      <h1>Registrar una academia</h1>
      <section>
        <form onSubmit={submit}>
          <label htmlFor="operator-secret">Clave de operador</label>
          <input id="operator-secret" name="operator_secret" type="password" required />
          <label htmlFor="academy-name">Nombre de la academia</label>
          <input id="academy-name" name="academy_name" required />
          <label htmlFor="academy-phone">Teléfono de la academia</label>
          <input id="academy-phone" name="academy_phone" type="tel" required />
          <label htmlFor="administrator-name">Nombre del administrador</label>
          <input id="administrator-name" name="administrator_name" required />
          <label htmlFor="administrator-email">Correo electrónico del administrador</label>
          <input id="administrator-email" name="administrator_email" type="email" required />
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
          <button type="submit" disabled={registration.isPending}>Registrar academia</button>
          {registration.isError ? <p>{errorMessage}</p> : null}
        </form>
      </section>
    </main>
  );
}
