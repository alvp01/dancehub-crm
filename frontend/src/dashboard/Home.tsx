import { useQuery } from "@tanstack/react-query";

import { fetchHealthMessage, type AdministratorSession } from "../api/services";

export default function Home({
  administrator,
  onSignOut,
  signOutError
}: {
  administrator: AdministratorSession;
  onSignOut: () => void;
  signOutError: boolean;
}) {
  const healthQuery = useQuery({
    queryKey: ["health-message"],
    queryFn: fetchHealthMessage
  });

  return (
    <main>
      <p className="eyebrow">Dance academy CRM</p>
      <h1>{administrator.academy_name}</h1>
      <p>Signed in as {administrator.name}</p>
      <button type="button" onClick={onSignOut}>Sign out</button>
      {signOutError && <p role="alert">Could not sign out. Please try again.</p>}
      <section aria-live="polite">
        {healthQuery.isPending && <p>Connecting to the backend...</p>}
        {healthQuery.isError && <p>Could not reach the backend.</p>}
        {healthQuery.data && <p>{healthQuery.data}</p>}
      </section>
    </main>
  );
}
