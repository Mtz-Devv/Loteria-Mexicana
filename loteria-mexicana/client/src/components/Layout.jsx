import { useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);

  const handleLogout = async () => {
    setLeaving(true);
    await logout(); // revoca el token, sale de la sala y limpia la sesión
    navigate('/entrar', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex flex-col gap-4 bg-[#0f4c5c] p-4 text-white md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0">
        <Link to="/inicio" className="text-xl font-bold text-amber-300">
          Lotería Pokémon
        </Link>

        <div className="border-t border-white/20 pt-3 text-sm">
          <span className="block text-xs uppercase tracking-wide text-white/70">Sesión activa</span>
          <span className="block truncate font-semibold" title={user?.username}>
            {user?.username}
          </span>
        </div>

        <nav className="text-sm">
          <Link to="/inicio" className="block rounded px-2 py-1.5 hover:bg-white/10">
            Inicio / Salas
          </Link>
        </nav>

        <button
          type="button"
          onClick={handleLogout}
          disabled={leaving}
          className="action-btn mt-auto w-full bg-amber-500 px-3 py-2 text-sm text-slate-900 hover:bg-amber-400"
        >
          {leaving ? 'Saliendo...' : 'Cerrar sesión'}
        </button>
      </aside>

      <main className="w-full min-w-0 flex-1 px-4 py-6 md:px-8">
        <div className="mx-auto max-w-7xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
