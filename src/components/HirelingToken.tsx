import type { CSSProperties } from 'react';
import { speciesColor } from '../data/npc';
import type { Hireling } from '../model/types';

/** Segnalino rotondo con l'iniziale, colorato per specie. */
export function HirelingToken({ hireling, size = 40, className = '' }: { hireling: Hireling; size?: number; className?: string }) {
  const style = { '--tok': speciesColor(hireling.species), '--size': `${size}px` } as CSSProperties;
  return (
    <span className={`htoken ${hireling.away ? 'htoken--away' : ''} ${className}`} style={style} aria-hidden="true">
      {hireling.name.charAt(0)}
    </span>
  );
}
