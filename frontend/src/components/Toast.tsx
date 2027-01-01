import Alert from "@mui/material/Alert";

import "./Toast.css";

export default function Toast({
  message,
  onDismiss,
  role,
  closeLabel = "Cerrar notificación",
  scheme = role === "alert" ? "alert" : "success"
}: {
  message: string;
  onDismiss: () => void;
  role?: "status" | "alert";
  closeLabel?: string;
  scheme?: "success" | "alert" | "info" | "warning";
}) {
  const severity = scheme === "alert" ? "error" : scheme;
  return (
    <Alert
      className="toast"
      severity={severity}
      role={role ?? (scheme === "alert" ? "alert" : "status")}
      onClose={onDismiss}
      closeText={closeLabel}
      sx={{ border: 1, borderColor: `${severity}.main`, alignItems: "center" }}
    >
      {message}
    </Alert>
  );
}
