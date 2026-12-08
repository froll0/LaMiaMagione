import { getFacility, specialSlotsForLevel } from '../data/facilities';
import { eventForRoll, type EventDef } from '../data/events';
import { ORDERS, TURN_DAYS } from '../data/orders';
import { SIZES } from '../data/sizes';
import { defaultRng, rollD100, rollMany, type Rng } from './dice';
import type { Bastion, LogEntry, OrderId, Room, SizeId, TurnResult } from './types';

/** Dimensioni della mappa in quadretti, mura comprese. */
export const GRID_W = 22;
export const GRID_H = 17;
/** Spessore delle mura perimetrali in quadretti: lì non si costruisce. */
export const WALL = 1;

let idCounter = 0;
export function newId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

export function sideOf(size: SizeId): number {
  return SIZES[size].side;
}

export function isUnderConstruction(room: Room): boolean {
  return (room.buildDaysLeft ?? 0) > 0;
}

export function specialRooms(b: Bastion): Room[] {
  return b.rooms.filter((r) => getFacility(r.facilityId).kind === 'special');
}

export function freeSpecialSlots(b: Bastion): number {
  return specialSlotsForLevel(b.level) - specialRooms(b).length;
}

/** Posti letto per i difensori: 12 per caserma spaziosa, 25 per una vasta. */
export function defenderCapacity(b: Bastion): number {
  return b.rooms
    .filter((r) => r.facilityId === 'barrack' && !isUnderConstruction(r))
    .reduce((sum, r) => sum + (r.size === 'vast' ? 25 : 12), 0);
}

function overlaps(ax: number, ay: number, as: number, bx: number, by: number, bs: number): boolean {
  return ax < bx + bs && bx < ax + as && ay < by + bs && by < ay + as;
}

export type PlaceCheck = { ok: true } | { ok: false; reason: string };

export function canPlace(b: Bastion, size: SizeId, x: number, y: number, ignoreRoomId?: string): PlaceCheck {
  const s = sideOf(size);
  if (x < WALL || y < WALL || x + s > GRID_W - WALL || y + s > GRID_H - WALL) {
    return { ok: false, reason: 'Fuori dalle mura' };
  }
  const hit = b.rooms.find(
    (r) => r.id !== ignoreRoomId && overlaps(x, y, s, r.x, r.y, sideOf(r.size)),
  );
  if (hit) return { ok: false, reason: `Si sovrappone a: ${getFacility(hit.facilityId).name}` };
  return { ok: true };
}

export type BuildCheck = { ok: true; gold: number; days: number } | { ok: false; reason: string };

/** Verifica se una struttura si può aggiungere (slot, livello, oro), a prescindere dalla posizione. */
export function canBuild(b: Bastion, facilityId: string, size: SizeId): BuildCheck {
  const f = getFacility(facilityId);
  if (f.kind === 'special') {
    if ((f.level ?? 0) > b.level) return { ok: false, reason: `Richiede il livello ${f.level}` };
    if (freeSpecialSlots(b) <= 0) return { ok: false, reason: 'Nessuno slot speciale libero' };
    if (b.rooms.some((r) => r.facilityId === facilityId)) return { ok: false, reason: 'Già presente' };
    // Le strutture speciali si ottengono salendo di livello: nessun costo.
    return { ok: true, gold: 0, days: 0 };
  }
  const cost = SIZES[size].build;
  if (b.gold < cost.gold) return { ok: false, reason: `Servono ${cost.gold} mo` };
  return { ok: true, gold: cost.gold, days: cost.days };
}

function log(b: Bastion, entry: Omit<LogEntry, 'id' | 'turn' | 'day'>): LogEntry {
  return { id: newId('log'), turn: b.turn, day: b.day, ...entry };
}

export function addRoom(b: Bastion, facilityId: string, size: SizeId, x: number, y: number): Bastion {
  const build = canBuild(b, facilityId, size);
  if (!build.ok) throw new Error(build.reason);
  const place = canPlace(b, size, x, y);
  if (!place.ok) throw new Error(place.reason);
  const f = getFacility(facilityId);
  const room: Room = {
    id: newId('room'),
    facilityId,
    size,
    x,
    y,
    hirelings: Array.from({ length: f.hirelings }, (_, i) => `Gregario ${i + 1}`),
    order: 'maintain',
    buildDaysLeft: build.days > 0 ? build.days : undefined,
  };
  return {
    ...b,
    gold: b.gold - build.gold,
    rooms: [...b.rooms, room],
    log: [
      log(b, {
        kind: 'build',
        title: build.days > 0 ? `Cantiere aperto: ${f.name}` : `Nuova struttura: ${f.name}`,
        detail: build.days > 0 ? `${build.gold} mo · pronta tra ${build.days} giorni` : undefined,
      }),
      ...b.log,
    ],
  };
}

export function removeRoom(b: Bastion, roomId: string): Bastion {
  return { ...b, rooms: b.rooms.filter((r) => r.id !== roomId) };
}

export function setOrder(b: Bastion, roomId: string, order: OrderId): Bastion {
  return {
    ...b,
    rooms: b.rooms.map((r) => {
      if (r.id !== roomId) return r;
      const f = getFacility(r.facilityId);
      if (order !== 'maintain' && !f.orders.includes(order)) {
        throw new Error(`${f.name} non può eseguire l'ordine ${ORDERS[order].name}`);
      }
      return { ...r, order };
    }),
  };
}

export function setProject(b: Bastion, roomId: string, label: string, daysTotal: number): Bastion {
  return {
    ...b,
    rooms: b.rooms.map((r) =>
      r.id === roomId ? { ...r, project: { label, daysTotal, daysDone: 0 } } : r,
    ),
  };
}

export interface AttackResult {
  dice: number[];
  sides: number;
  lost: number;
}

/**
 * Attacco: 6 dadi, ogni 1 è un difensore perso. Con un'Armeria i dadi diventano d8.
 * Da verificare sul manuale (anche l'effetto delle mura difensive).
 */
export function rollAttack(b: Bastion, rng: Rng = defaultRng): AttackResult {
  const sides = b.rooms.some((r) => r.facilityId === 'armory' && !isUnderConstruction(r)) ? 8 : 6;
  const dice = rollMany(6, sides, rng);
  const ones = dice.filter((d) => d === 1).length;
  return { dice, sides, lost: Math.min(ones, b.defenders) };
}

export interface BastionEvent {
  tens: number;
  units: number;
  roll: number;
  event: EventDef;
  attack?: AttackResult;
}

export function rollEvent(b: Bastion, rng: Rng = defaultRng, forcedRoll?: number): BastionEvent {
  const d = forcedRoll ? { tens: forcedRoll === 100 ? 0 : Math.floor(forcedRoll / 10) * 10, units: forcedRoll % 10, total: forcedRoll } : rollD100(rng);
  const event = eventForRoll(d.total);
  return {
    tens: d.tens,
    units: d.units,
    roll: d.total,
    event,
    attack: event.id === 'attack' ? rollAttack(b, rng) : undefined,
  };
}

/** Applica un evento già tirato e lo scrive nella cronaca. */
export function applyEvent(b: Bastion, ev: BastionEvent): Bastion {
  const lost = ev.attack?.lost ?? 0;
  const detail = ev.attack
    ? `${ev.attack.dice.length}d${ev.attack.sides}: ${ev.attack.dice.join(', ')} · ${lost === 0 ? 'nessun difensore perso' : `${lost} ${lost === 1 ? 'difensore perso' : 'difensori persi'}`}`
    : ev.event.summary;
  return {
    ...b,
    defenders: b.defenders - lost,
    log: [log(b, { kind: 'event', title: ev.event.name, detail, roll: ev.roll }), ...b.log],
  };
}

export interface TurnOutcome {
  bastion: Bastion;
  results: TurnResult[];
  /** Vero se ogni struttura speciale era su Mantenere: va tirato un evento. */
  eventDue: boolean;
}

/** Risolve un turno del bastione: avanza di 7 giorni ed esegue gli ordini. */
export function resolveTurn(b: Bastion): TurnOutcome {
  const results: TurnResult[] = [];
  const entries: LogEntry[] = [];
  let defenders = b.defenders;
  const capacity = defenderCapacity(b);
  const next = { ...b, turn: b.turn + 1, day: b.day + TURN_DAYS };

  const rooms = b.rooms.map((room): Room => {
    const f = getFacility(room.facilityId);
    if (isUnderConstruction(room)) {
      const left = Math.max(0, (room.buildDaysLeft ?? 0) - TURN_DAYS);
      if (left === 0) {
        entries.push(log(next, { kind: 'build', title: `${f.name} completata` }));
        return { ...room, buildDaysLeft: undefined };
      }
      return { ...room, buildDaysLeft: left };
    }
    if (f.kind !== 'special' || room.order === 'maintain') return room;

    const base = { roomId: room.id, facilityId: f.id, order: room.order };
    if (room.order === 'recruit' && f.id === 'barrack') {
      const gained = Math.max(0, Math.min(4, capacity - defenders));
      defenders += gained;
      results.push({
        ...base,
        title: gained > 0 ? `+${gained} difensori` : 'Caserma piena',
        detail: `${defenders} / ${capacity} difensori`,
        highlight: gained > 0 ? 'good' : undefined,
      });
      return room;
    }
    if (room.project) {
      const daysDone = Math.min(room.project.daysTotal, room.project.daysDone + TURN_DAYS);
      if (daysDone >= room.project.daysTotal) {
        results.push({ ...base, title: `${room.project.label} completato`, detail: 'Pronto da ritirare', highlight: 'magic' });
        return { ...room, project: undefined };
      }
      results.push({ ...base, title: room.project.label, detail: `${daysDone} / ${room.project.daysTotal} giorni` });
      return { ...room, project: { ...room.project, daysDone } };
    }
    results.push({ ...base, title: `${ORDERS[room.order].name}: eseguito`, detail: 'Il Master stabilisce il risultato' });
    return room;
  });

  for (const r of results) {
    entries.push(log(next, { kind: 'order', title: `${getFacility(r.facilityId).name}: ${r.title}`, detail: r.detail }));
  }

  const specials = rooms.filter((r) => getFacility(r.facilityId).kind === 'special' && !isUnderConstruction(r));
  const eventDue = specials.length > 0 && specials.every((r) => r.order === 'maintain');

  return {
    bastion: { ...next, rooms, defenders, log: [...entries.reverse(), ...b.log] },
    results,
    eventDue,
  };
}

/** Una magione d'esempio per il primo avvio. */
export function sampleBastion(): Bastion {
  const room = (facilityId: string, size: SizeId, x: number, y: number, extra: Partial<Room> = {}): Room => ({
    id: newId('room'),
    facilityId,
    size,
    x,
    y,
    hirelings: [],
    order: 'maintain',
    ...extra,
  });
  return {
    version: 1,
    name: 'Rocca di Brinaluce',
    level: 9,
    turn: 1,
    day: 1,
    gold: 1240,
    defenders: 8,
    rooms: [
      room('barrack', 'roomy', 1, 1, { hirelings: ['Aldo'], order: 'recruit' }),
      room('smithy', 'roomy', 6, 1, { hirelings: ['Borin', 'Mara'], order: 'craft', project: { label: 'Spada lunga +1', daysTotal: 10, daysDone: 0 } }),
      room('library', 'roomy', 11, 1, { hirelings: ['Elian'] }),
      room('bedroom', 'roomy', 16, 1),
      room('garden', 'roomy', 1, 6, { hirelings: ['Selva'], order: 'harvest' }),
      room('courtyard', 'vast', 7, 6),
      room('kitchen', 'cramped', 14, 6),
      room('storage', 'cramped', 17, 6),
      room('dining-room', 'roomy', 14, 9),
    ],
    log: [],
  };
}
