import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    primary: { main: "#6d4aff" },
    success: { main: "#2e7d32" },
    error: { main: "#d32f2f" },
    info: { main: "#0288d1" },
    warning: { main: "#ed6c02" }
  }
});

export default theme;
