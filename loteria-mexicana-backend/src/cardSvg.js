// Genera el SVG de cada carta: color por tipo, marca de agua de Pokébola, emoji, número, badge de tipo y nombre.

const escapeXml = (s) => String(s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]);

const cache = new Map();

/** Texto oscuro sobre colores claros (p. ej. amarillo Eléctrico) y blanco sobre oscuros. */
function badgeTextColor(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.55 ? '#1E293B' : '#ffffff';
}

export function renderCardSvg(card) {
  if (cache.has(card.id)) return cache.get(card.id);
  const num = String(card.id).padStart(2, '0');
  const name = escapeXml(card.nombre.toUpperCase());
  const tipo = escapeXml(card.tipo.toUpperCase());
  const nameSize = card.nombre.length > 9 ? 22 : 26;
  const badgeW = 16 + card.tipo.length * 10;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 350" role="img" aria-label="${escapeXml(`${card.id}. ${card.nombre}, tipo ${card.tipo}`)}">
  <defs>
    <radialGradient id="bg" cx="50%" cy="42%" r="70%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="55%" stop-color="${card.color}" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="${card.color}"/>
    </radialGradient>
    <clipPath id="art"><rect x="18" y="52" width="214" height="226" rx="12"/></clipPath>
  </defs>
  <rect x="5" y="5" width="240" height="340" rx="20" fill="#ffffff" stroke="#1E293B" stroke-width="10"/>
  <rect x="18" y="52" width="214" height="226" rx="12" fill="url(#bg)"/>
  <g clip-path="url(#art)" opacity="0.18" fill="none" stroke="#1E293B" stroke-width="12">
    <circle cx="125" cy="165" r="98"/>
    <line x1="27" y1="165" x2="223" y2="165"/>
    <circle cx="125" cy="165" r="30" fill="#1E293B" fill-opacity="0.15"/>
  </g>
  <text x="125" y="200" font-size="112" text-anchor="middle" font-family="'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif">${card.emoji}</text>
  <text x="22" y="40" font-size="24" font-weight="900" fill="#1E293B" font-family="'Arial Black',Arial,sans-serif">#${num}</text>
  <rect x="${228 - badgeW}" y="17" width="${badgeW}" height="26" rx="13" fill="${card.color}" stroke="#1E293B" stroke-width="2.5"/>
  <text x="${228 - badgeW / 2}" y="35" font-size="13" font-weight="900" text-anchor="middle" fill="${badgeTextColor(card.color)}" font-family="Arial,sans-serif">${tipo}</text>
  <rect x="18" y="288" width="214" height="44" rx="10" fill="#1E293B"/>
  <text x="125" y="${318 - (26 - nameSize) / 2}" font-size="${nameSize}" font-weight="900" text-anchor="middle" fill="#ffffff" letter-spacing="1" font-family="'Arial Black',Arial,sans-serif">${name}</text>
</svg>`;
  cache.set(card.id, svg);
  return svg;
}
