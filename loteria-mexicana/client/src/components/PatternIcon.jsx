import { PATTERN_PREVIEW, normalizePattern } from '../lib/patterns';

/** Mini matriz 4x4 que ilustra un patrón de victoria. */
export default function PatternIcon({ pattern, className = '' }) {
  const cells = new Set(PATTERN_PREVIEW[pattern] ?? PATTERN_PREVIEW[normalizePattern(pattern)] ?? []);
  return (
    <div className={`grid grid-cols-4 gap-0.5 ${className}`} aria-hidden>
      {Array.from({ length: 16 }, (_, i) => (
        <span key={i} className={`aspect-square border border-[#d6d3c9] ${cells.has(i) ? 'bg-[#0f4c5c]' : 'bg-white'}`} />
      ))}
    </div>
  );
}
