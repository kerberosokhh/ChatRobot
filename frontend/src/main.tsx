import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { PrivateRoute } from "./components/auth/PrivateRoute";
import { ToastContainer } from "./components/ui/ToastContainer";
import { ParticleBackground } from "./components/ui/ParticleBackground";
import { ChatPage } from "./pages/ChatPage";
import { LoginPage } from "./pages/LoginPage";
import { SettingsPage } from "./pages/SettingsPage";
import { HealthPage } from "./pages/HealthPage";
import { DevUiPage } from "./pages/DevUiPage";
import { useAuthStore } from "./stores/authStore";
import { useChatStore } from "./stores/chatStore";
import "./index.css";

function AppBootstrap() {
  const bootstrapAuth = useAuthStore((s) => s.bootstrap);
  useEffect(() => {
    bootstrapAuth();
  }, [bootstrapAuth]);
  return null;
}

function LogoutPage() {
  const signOut = useAuthStore((s) => s.signOut);
  const resetChat = useChatStore((s) => s.reset);
  useEffect(() => {
    signOut();
    resetChat();
  }, [signOut, resetChat]);
  return <Navigate to="/login" replace />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AppBootstrap />
      <ToastContainer />
      <Routes>
        <Route
          path="/login"
          element={
            <div className="auth-shell">
              <ParticleBackground />
              <LoginPage />
            </div>
          }
        />
        <Route element={<PrivateRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<ChatPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>
        <Route path="/logout" element={<LogoutPage />} />
        <Route path="/dev/health" element={<HealthPage />} />
        <Route path="/dev/ui" element={<DevUiPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);
