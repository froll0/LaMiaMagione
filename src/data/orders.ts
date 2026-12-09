import type { OrderId } from '../model/types';

export interface OrderDef {
  id: OrderId | 'maintain';
  name: string;
  icon: string;
}

export const ORDERS: Record<OrderId | 'maintain', OrderDef> = {
  craft: { id: 'craft', name: 'Fabbricare', icon: 'anvil' },
  empower: { id: 'empower', name: 'Potenziare', icon: 'spark' },
  harvest: { id: 'harvest', name: 'Raccogliere', icon: 'leaf' },
  maintain: { id: 'maintain', name: 'Mantenere', icon: 'home' },
  recruit: { id: 'recruit', name: 'Reclutare', icon: 'shield' },
  research: { id: 'research', name: 'Ricercare', icon: 'book' },
  trade: { id: 'trade', name: 'Commerciare', icon: 'cart' },
};

/** Costo per ampliare una struttura speciale da Spaziosa a Vasta (o da Angusta a Spaziosa). */
export const SPECIAL_ENLARGE_GOLD = 2000;

/** Durata di un turno del bastione, in giorni. */
export const TURN_DAYS = 7;
