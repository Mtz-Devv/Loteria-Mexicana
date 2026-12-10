import { useState } from 'react';
import { useCard } from '../context/CardsContext';
import { assetUrl } from '../api/config';

const SIZES = {
  xs: { emoji: 'text-lg', name: 'hidden', check: 'size-4 text-[10px]' },
  sm: { emoji: 'text-2xl', name: 'text-[8px]', check: 'size-5 text-xs' },
  md: { emoji: 'text-4xl', name: 'text-xs', check: 'size-8 text-lg' },
  lg: { emoji: 'text-7xl', name: 'text-lg', check: 'size-10 text-xl' },
};

/** Carta Pokémon a partir de un id o una casilla de la API. */
export default function LoteriaCard({ card: cardRef, size = 'md', marked = false, highlight = false, shaking = false, onClick, className = '', ...rest }) {
  const card = useCard(cardRef);
  const [imageFailed, setImageFailed] = useState(false);
  const s = SIZES[size];

  if (!card?.nombre) {
    return <div className={`aspect-[5/7] w-full rounded border border-[#d6d3c9] bg-[#f5f2eb] ${className}`} aria-hidden />;
  }

  const Tag = onClick ? 'button' : 'div';
  const label = `${card.id}. ${card.nombre}${card.tipo ? `, tipo ${card.tipo}` : ''}${marked ? ' (marcada)' : ''}`;

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      title={label}
      aria-label={label}
      className={[
        'relative block aspect-[5/7] w-full select-none overflow-hidden rounded bg-white text-center',
        highlight ? 'border-2 border-amber-500 ring-2 ring-amber-400' : shaking ? 'border-2 border-red-600' : 'border border-[#d6d3c9]',
        onClick ? 'cursor-pointer hover:border-[#0f4c5c]' : '',
        className,
      ].join(' ')}
      {...rest}
    >
      {card.imagen_url && !imageFailed ? (
        <img
          src={assetUrl(card.imagen_url)}
          alt=""
          draggable={false}
          loading="lazy"
          onError={() => setImageFailed(true)}
          className={`h-full w-full object-cover ${marked ? 'opacity-50' : ''}`}
        />
      ) : (
        // Respaldo si la imagen no carga: emoji + nombre
        <span className={`flex h-full flex-col items-center justify-center gap-1 p-1 ${marked ? 'opacity-50' : ''}`}>
          <span className={`${s.emoji} leading-none`} aria-hidden>{card.emoji}</span>
          <span className={`w-full truncate ${s.name}`}>{card.nombre}</span>
        </span>
      )}
      {marked && (
        <span
          aria-hidden
          className={`pointer-events-none absolute left-1/2 top-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-emerald-700 font-bold text-white ${s.check}`}
        >
          ✓
        </span>
      )}
    </Tag>
  );
}
