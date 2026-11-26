import { CssBaseline } from "@mui/material";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { BrowserRouter } from "react-router";

import { ThemeModeProvider } from "@/theme/ThemeModeProvider";
import AppRoutes from "@/routes";
import { AuthProvider } from "@/features/auth/context/AuthContext";

function App() {
  return (
    <ThemeModeProvider>
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
        <CssBaseline enableColorScheme />
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </LocalizationProvider>
    </ThemeModeProvider>
  );
}

export default App;
