import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function FullScreenLoader() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#f5f2eb]">
      <p role="status" className="font-semibold text-[#0f4c5c]">Cargando...</p>
    </div>
  );
}

/** Rutas privadas: sin nombre/token → pantalla de entrada (recordando a dónde iba). */
export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/entrar" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** Pantalla de entrada: si ya hay sesión, manda al inicio. */
export function PublicOnlyRoute() {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (user) return <Navigate to="/inicio" replace />;
  return <Outlet />;
}
