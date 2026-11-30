import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { UiProvider } from "@/context/UiContext";
import { AppRoutes } from "@/routes";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <UiProvider>
          <AppRoutes />
        </UiProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
