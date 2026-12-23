import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import {
  fetchAdministratorSession,
  signOutAdministrator
} from "./api/services";
import RegistrationForm from "./auth/RegistrationForm";
import SignInForm from "./auth/SignInForm";
import Toast from "./components/Toast";
import Home from "./dashboard/Home";

export default function App() {
  const queryClient = useQueryClient();
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [showToast, setShowToast] = useState(false);

  if (registrationComplete) {
    return (
      <>
        {showToast && <Toast message="Academia registrada correctamente." onDismiss={() => setShowToast(false)} />}
        <SignInForm onSignIn={(administrator) => {
          queryClient.setQueryData(["administrator-session"], administrator);
          setRegistrationComplete(false);
        }} />
      </>
    );
  }

  return <AdministratorApp onRegistrationComplete={() => {
      queryClient.setQueryData(["administrator-session"], null);
      window.history.replaceState({}, "", "/");
      setShowToast(true);
      setRegistrationComplete(true);
  }} />;
}

function AdministratorApp({ onRegistrationComplete }: { onRegistrationComplete: () => void }) {
  const queryClient = useQueryClient();
  const sessionQuery = useQuery({
    queryKey: ["administrator-session"],
    queryFn: fetchAdministratorSession,
    retry: false
  });
  const signOut = useMutation({
    mutationFn: signOutAdministrator,
    onSuccess: () =>
      queryClient.setQueryData(["administrator-session"], null)
  });

  const isRegistration = window.location.pathname === "/operator/register";
  useEffect(() => {
    if (isRegistration && !sessionQuery.isFetching && !sessionQuery.isError && sessionQuery.data) {
      window.history.replaceState({}, "", "/");
    }
  }, [isRegistration, sessionQuery.isFetching, sessionQuery.isError, sessionQuery.data]);

  if (sessionQuery.isPending || (isRegistration && sessionQuery.isFetching)) {
    return <main><p>Comprobando tu sesión...</p></main>;
  }

  if (sessionQuery.isError) {
    return <main><p role="alert">No se pudo verificar tu sesión.</p></main>;
  }

  if (!sessionQuery.data) {
    if (isRegistration) {
      return <RegistrationForm onComplete={onRegistrationComplete} />;
    }
    return (
      <SignInForm
        onSignIn={(administrator) =>
          queryClient.setQueryData(["administrator-session"], administrator)
        }
      />
    );
  }

  return (
    <Home
      administrator={sessionQuery.data}
      onSignOut={() => signOut.mutate()}
      signOutError={signOut.isError}
    />
  );
}
