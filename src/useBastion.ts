import { useEffect, useState } from 'react';
import { sampleBastion } from './model/bastion';
import type { Bastion } from './model/types';

const KEY = 'lamiamagione.bastion.v1';

function load(): Bastion {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Bastion;
      if (parsed.version === 1) return parsed;
    }
  } catch {
    // Dati corrotti o storage non disponibile: si riparte dalla magione d'esempio.
  }
  return sampleBastion();
}

/** Stato della magione, salvato in automatico sul dispositivo. */
export function useBastion() {
  const [bastion, setBastion] = useState<Bastion>(load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(bastion));
    } catch {
      // Storage pieno o disabilitato: l'app continua a funzionare in memoria.
    }
  }, [bastion]);
  return [bastion, setBastion] as const;
}
