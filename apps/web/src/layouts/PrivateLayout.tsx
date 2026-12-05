import "./PrivateLayout.scss";
import { Navigate, Outlet } from "react-router-dom"
import { AdminSidebar } from "../admin/components/AdminSidebar";
import { ToastProvider } from "../admin/components/ToastProvider";
import { StatusBlock } from "../components/ui";
import { useAuthSession } from "../hooks/auth/useAuthSession";

export const PrivateLayout = () => {
  const { isAuthenticated, isCheckingAuth } = useAuthSession();

  if (isCheckingAuth) {
    return <div className="panel"><StatusBlock estado="cargando" mensaje="Validando sesión…" /></div>;
  }

  return isAuthenticated ? (
    <ToastProvider>
      <div className="panel">
        <AdminSidebar />
        <main className="panel__contenido">
          <Outlet />
        </main>
      </div>
    </ToastProvider>
  ) : (
    <Navigate to="/login" replace />
  );
};
