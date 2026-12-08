import type { SizeId } from '../model/types';

export interface SizeDef {
  id: SizeId;
  name: string;
  /** Lato in quadretti: la stanza occupa side × side quadretti. */
  side: number;
  squares: number;
  build: { gold: number; days: number };
  /** Costo per ampliare DA questa dimensione alla successiva. */
  enlarge?: { to: SizeId; gold: number; days: number };
}

// Verificati sulla DMG 2024 (tabelle Facility Space, Adding e Enlarging Basic Facilities).
export const SIZES: Record<SizeId, SizeDef> = {
  cramped: {
    id: 'cramped',
    name: 'Angusta',
    side: 2,
    squares: 4,
    build: { gold: 500, days: 20 },
    enlarge: { to: 'roomy', gold: 500, days: 25 },
  },
  roomy: {
    id: 'roomy',
    name: 'Spaziosa',
    side: 4,
    squares: 16,
    build: { gold: 1000, days: 45 },
    enlarge: { to: 'vast', gold: 2000, days: 80 },
  },
  vast: {
    id: 'vast',
    name: 'Vasta',
    side: 6,
    squares: 36,
    build: { gold: 3000, days: 125 },
  },
};
