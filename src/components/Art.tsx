import { useState } from 'react';
import { Icon } from './Icon';

/**
 * Illustrazione di una struttura: cerca `public/art/<id>.webp`.
 * Se l'immagine non c'è ancora, mostra un riquadro con l'icona.
 */
export function Art({ id, icon, className = '' }: { id: string; icon: string; className?: string }) {
  const [missing, setMissing] = useState(false);
  return (
    <div className={`art ${className}`}>
      {!missing && <img src={`./art/${id}.webp`} alt="" onError={() => setMissing(true)} />}
      {missing && <Icon name={icon} size={72} className="art__icon" strokeWidth={1.1} />}
    </div>
  );
}
