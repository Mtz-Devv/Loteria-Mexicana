import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const TABS = [
  { id: 'login', label: 'Iniciar sesión' },
  { id: 'register', label: 'Crear cuenta' },
  { id: 'guest', label: 'Invitado' },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 6;

const inputClass = 'w-full rounded border border-[#d6d3c9] bg-[#faf9f6] px-3 py-2 text-sm focus:border-[#0f4c5c] focus:outline-none';

function Field({ label, extra, children }) {
  return (
    <label className="block">
      <span className="mb-1 flex justify-between text-sm font-semibold text-[#1c2826]">
        <span>{label}</span>
        {extra && <span className="font-normal text-slate-500">{extra}</span>}
      </span>
      {children}
    </label>
  );
}

/** Valida los campos de la pestaña activa; devuelve el mensaje de error o '' si todo está bien. */
function validate(tab, { identifier, password, username, email, nombre }) {
  if (tab === 'login') {
    if (!identifier.trim()) return 'Escribe tu correo o nombre de usuario.';
    if (!password) return 'Escribe tu contraseña.';
    return '';
  }
  if (tab === 'register') {
    const len = username.trim().length;
    if (len < 2 || len > 32) return 'Tu nombre de entrenador debe tener entre 2 y 32 caracteres.';
    if (!EMAIL_RE.test(email.trim())) return 'Escribe un correo electrónico válido.';
    if (password.length < MIN_PASSWORD) return `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`;
    return '';
  }
  const len = nombre.trim().length;
  if (len < 2 || len > 32) return 'Tu nombre de entrenador debe tener entre 2 y 32 caracteres.';
  return '';
}

/** Pantalla inicial: iniciar sesión, registrarse con contraseña o entrar como invitado. */
export default function EntryPage() {
  const { login, register, enter } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [tab, setTab] = useState('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const changeTab = (id) => {
    setTab(id);
    setError('');
    setPassword('');
  };

  const submit = async (e) => {
    e.preventDefault();
    const problem = validate(tab, { identifier, password, username, email, nombre });
    if (problem) return setError(problem);
    setError('');
    setBusy(true);
    try {
      if (tab === 'login') await login({ identifier: identifier.trim(), password });
      else if (tab === 'register') await register({ username: username.trim(), email: email.trim(), password });
      else await enter(nombre.trim());
      navigate(location.state?.from || '/inicio', { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const submitLabel = { login: 'Entrar', register: 'Crear cuenta', guest: 'Entrar como invitado' }[tab];

  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <div className="surface grid w-full max-w-3xl overflow-hidden md:grid-cols-[260px_1fr]">
        {/* Panel informativo */}
        <aside className="flex flex-col gap-4 bg-[#0f4c5c] p-6 text-white">
          <h1 className="text-2xl font-bold text-amber-300">Lotería Pokémon</h1>
          <p className="text-sm text-white/85">
            La lotería de siempre con cartas Pokémon: marca tu tablero y completa el patrón antes que nadie.
          </p>
          <ul className="list-disc space-y-2 pl-5 text-sm">
            <li>15 tableros 4×4 para elegir</li>
            <li>Contra la CPU o con hasta 5 jugadores</li>
            <li>Partidas en tiempo real</li>
          </ul>
        </aside>

        {/* Formulario */}
        <form onSubmit={submit} className="space-y-4 p-6" noValidate>
          <div role="tablist" aria-label="Forma de entrar" className="flex border-b border-[#d6d3c9]">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => changeTab(t.id)}
                className={`-mb-px flex-1 border-b-2 px-2 py-2 text-sm ${
                  tab === t.id ? 'border-[#0f4c5c] font-bold text-[#0f4c5c]' : 'border-transparent text-slate-500 hover:text-[#1c2826]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'login' && (
            <>
              <Field label="Correo o nombre de usuario">
                <input className={inputClass} value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" autoFocus />
              </Field>
              <Field label="Contraseña">
                <input type="password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
              </Field>
            </>
          )}

          {tab === 'register' && (
            <>
              <Field label="Nombre de entrenador" extra={`${username.trim().length}/32`}>
                <input className={inputClass} value={username} onChange={(e) => setUsername(e.target.value)} maxLength={40} autoComplete="nickname" autoFocus />
              </Field>
              <Field label="Correo electrónico">
                <input type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              </Field>
              <Field label="Contraseña" extra={`mínimo ${MIN_PASSWORD} caracteres`}>
                <input type="password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
              </Field>
            </>
          )}

          {tab === 'guest' && (
            <Field label="Nombre de entrenador" extra={`${nombre.trim().length}/32`}>
              <input className={inputClass} value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={40} autoComplete="nickname" autoFocus />
            </Field>
          )}

          {error && (
            <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="action-btn w-full bg-[#0f4c5c] py-2 text-white hover:bg-[#0b3a47]">
            {busy ? 'Un momento...' : submitLabel}
          </button>
          {tab === 'guest' && <p className="text-center text-xs text-slate-500">Sin contraseña, solo con tu nombre.</p>}
        </form>
      </div>
    </div>
  );
}
