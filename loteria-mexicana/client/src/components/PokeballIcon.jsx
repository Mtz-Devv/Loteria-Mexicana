/** Pokébola en SVG (marcador de casillas, decoración y favicon). */
export default function PokeballIcon({ className = '', title, style }) {
  return (
    <svg viewBox="0 0 100 100" className={className} style={style} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <circle cx="50" cy="50" r="45" fill="#ffffff" />
      <path d="M5 50a45 45 0 0 1 90 0z" fill="#CC2936" />
      <ellipse cx="32" cy="26" rx="12" ry="7" fill="#ffffff" opacity="0.45" transform="rotate(-30 32 26)" />
      <circle cx="50" cy="50" r="45" fill="none" stroke="#1E293B" strokeWidth="7" />
      <line x1="5" y1="50" x2="95" y2="50" stroke="#1E293B" strokeWidth="7" />
      <circle cx="50" cy="50" r="14" fill="#ffffff" stroke="#1E293B" strokeWidth="7" />
      <circle cx="50" cy="50" r="5.5" fill="#ffffff" stroke="#1E293B" strokeWidth="2.5" />
    </svg>
  );
}
