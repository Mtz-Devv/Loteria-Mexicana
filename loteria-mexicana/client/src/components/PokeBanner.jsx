import PokeballIcon from './PokeballIcon';

/** Franja superior estilo Pokédex: banda roja, línea negra y Pokébolas que se balancean. */
export default function PokeBanner({ count = 16 }) {
  return (
    <div aria-hidden className="relative h-11 overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-5 bg-rojo" />
      <div className="absolute inset-x-0 top-5 h-1 bg-[#0B1220]" />
      <div className="relative flex justify-center gap-8 pt-1.5 sm:gap-12">
        {Array.from({ length: count }, (_, i) => (
          <PokeballIcon key={i} className="size-7 shrink-0 animate-sway drop-shadow" style={{ animationDelay: `${(i % 5) * -0.6}s` }} />
        ))}
      </div>
    </div>
  );
}
