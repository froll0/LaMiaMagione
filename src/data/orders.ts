import type { OrderId } from '../model/types';

export interface OrderDef {
  id: OrderId;
  name: string;
  icon: string;
}

export const ORDERS: Record<OrderId, OrderDef> = {
  craft: { id: 'craft', name: 'Fabbricare', icon: 'anvil' },
  empower: { id: 'empower', name: 'Potenziare', icon: 'spark' },
  harvest: { id: 'harvest', name: 'Raccogliere', icon: 'leaf' },
  maintain: { id: 'maintain', name: 'Mantenere', icon: 'home' },
  recruit: { id: 'recruit', name: 'Reclutare', icon: 'shield' },
  research: { id: 'research', name: 'Ricercare', icon: 'book' },
  trade: { id: 'trade', name: 'Commerciare', icon: 'cart' },
};

/** Durata di un turno del bastione, in giorni. */
export const TURN_DAYS = 7;
