import { getFacility, specialSlotsForLevel } from '../data/facilities';
import { eventForRoll, type EventDef } from '../data/events';
import { ORDERS, SPECIAL_ENLARGE_GOLD, TURN_DAYS } from '../data/orders';
import { SIZES } from '../data/sizes';
import { defaultRng, roll, rollD100, rollMany, type Rng } from './dice';
import type { Bastion, LogEntry, OrderId, Room, SizeId, TurnResult } from './types';

/*
 * Regole del capitolo 8 della DMG 2024 (Bastioni), riassunte:
 * - un turno dura 7 giorni; a ogni turno si danno ordini alle strutture speciali
 *   OPPURE l'ordine Mantenere a tutta la magione (che esclude gli altri ordini);
 * - solo quando si dà Mantenere il Master tira sulla tabella degli eventi;
 * - le strutture speciali si ottengono salendo di livello, quelle di base si comprano.
 */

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

/** Lato occupato sulla mappa: durante un ampliamento conta già la dimensione finale. */
export function footprint(room: Room): number {
  return sideOf(room.enlargingTo ?? room.size);
}

export function isUnderConstruction(room: Room): boolean {
  return (room.buildDaysLeft ?? 0) > 0;
}

export function isShutDown(room: Room): boolean {
  return (room.shutdownTurns ?? 0) > 0;
}

/** La stanza può lavorare in questo turno. */
export function isOperational(room: Room): boolean {
  return !isUnderConstruction(room) && !isShutDown(room);
}

export function isSpecial(room: Room): boolean {
  return getFacility(room.facilityId).kind === 'special';
}

export function specialRooms(b: Bastion): Room[] {
  return b.rooms.filter(isSpecial);
}

export function freeSpecialSlots(b: Bastion): number {
  return specialSlotsForLevel(b.level) - specialRooms(b).length;
}

export function hirelingsFor(facilityId: string, size: SizeId): number {
  const f = getFacility(facilityId);
  return size === 'vast' && f.hirelingsVast ? f.hirelingsVast : f.hirelings;
}

/** Posti letto per i difensori: 12 per caserma Spaziosa, 25 per una Vasta. */
export function defenderCapacity(b: Bastion): number {
  return b.rooms
    .filter((r) => r.facilityId === 'barrack' && !isUnderConstruction(r))
    .reduce((sum, r) => sum + (r.size === 'vast' ? 25 : 12), 0);
}

/** Costo per rifornire l'Armeria: 100 mo + 100 per difensore, dimezzato con una Fucina. */
export function armoryStockCost(b: Bastion): number {
  const base = 100 + 100 * b.defenders;
  return b.rooms.some((r) => r.facilityId === 'smithy') ? Math.floor(base / 2) : base;
}

function overlaps(ax: number, ay: number, as: number, bx: number, by: number, bs: number): boolean {
  return ax < bx + bs && bx < ax + as && ay < by + bs && by < ay + as;
}

export type Check = { ok: true } | { ok: false; reason: string };

export function canPlace(b: Bastion, size: SizeId, x: number, y: number, ignoreRoomId?: string): Check {
  const s = sideOf(size);
  if (x < WALL || y < WALL || x + s > GRID_W - WALL || y + s > GRID_H - WALL) {
    return { ok: false, reason: 'Fuori dalle mura' };
  }
  const hit = b.rooms.find((r) => r.id !== ignoreRoomId && overlaps(x, y, s, r.x, r.y, footprint(r)));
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
    // Le strutture speciali non si comprano: arrivano salendo di livello.
    return { ok: true, gold: 0, days: 0 };
  }
  const cost = SIZES[size].build;
  if (b.gold < cost.gold) return { ok: false, reason: `Servono ${cost.gold} mo` };
  return { ok: true, gold: cost.gold, days: cost.days };
}

function log(b: Bastion, entry: Omit<LogEntry, 'id' | 'turn' | 'day'>): LogEntry {
  return { id: newId('log'), turn: b.turn, day: b.day, ...entry };
}

function withLog(b: Bastion, entry: Omit<LogEntry, 'id' | 'turn' | 'day'>): LogEntry[] {
  return [log(b, entry), ...b.log];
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
    hirelings: Array.from({ length: hirelingsFor(facilityId, size) }, (_, i) => `Gregario ${i + 1}`),
    order: null,
    buildDaysLeft: build.days > 0 ? build.days : undefined,
  };
  return {
    ...b,
    gold: b.gold - build.gold,
    rooms: [...b.rooms, room],
    log: withLog(b, {
      kind: 'build',
      title: build.days > 0 ? `Cantiere aperto: ${f.name}` : `Nuova struttura: ${f.name}`,
      detail: build.days > 0 ? `${build.gold} mo · pronta tra ${build.days} giorni` : undefined,
    }),
  };
}

export function removeRoom(b: Bastion, roomId: string): Bastion {
  return { ...b, rooms: b.rooms.filter((r) => r.id !== roomId) };
}

export type EnlargeCheck = { ok: true; to: SizeId; gold: number; days: number } | { ok: false; reason: string };

/**
 * Ampliamento: le strutture di base salgono di una categoria pagando oro e tempo;
 * le speciali solo se la descrizione lo prevede, per 2.000 mo (tempo non indicato: immediato).
 */
export function canEnlarge(b: Bastion, roomId: string): EnlargeCheck {
  const room = b.rooms.find((r) => r.id === roomId);
  if (!room) return { ok: false, reason: 'Stanza inesistente' };
  if (isUnderConstruction(room)) return { ok: false, reason: 'Lavori già in corso' };
  const f = getFacility(room.facilityId);
  let to: SizeId;
  let gold: number;
  let days: number;
  if (f.kind === 'basic') {
    const step = SIZES[room.size].enlarge;
    if (!step) return { ok: false, reason: 'Già alla dimensione massima' };
    ({ to, gold, days } = step);
  } else {
    if (!f.enlargeTo || f.enlargeTo === room.size) return { ok: false, reason: 'Non si può ampliare' };
    to = f.enlargeTo;
    gold = SPECIAL_ENLARGE_GOLD;
    days = 0;
  }
  if (b.gold < gold) return { ok: false, reason: `Servono ${gold.toLocaleString('it-IT')} mo` };
  const place = canPlace(b, to, room.x, room.y, room.id);
  if (!place.ok) return { ok: false, reason: `Non c'è spazio: ${place.reason.toLowerCase()}` };
  return { ok: true, to, gold, days };
}

export function enlargeRoom(b: Bastion, roomId: string): Bastion {
  const check = canEnlarge(b, roomId);
  if (!check.ok) throw new Error(check.reason);
  let name = '';
  const rooms = b.rooms.map((r): Room => {
    if (r.id !== roomId) return r;
    name = getFacility(r.facilityId).name;
    if (check.days > 0) return { ...r, enlargingTo: check.to, buildDaysLeft: check.days };
    const extra = hirelingsFor(r.facilityId, check.to) - r.hirelings.length;
    const hirelings = [...r.hirelings, ...Array.from({ length: Math.max(0, extra) }, (_, i) => `Gregario ${r.hirelings.length + i + 1}`)];
    return { ...r, size: check.to, hirelings };
  });
  return {
    ...b,
    gold: b.gold - check.gold,
    rooms,
    log: withLog(b, {
      kind: 'build',
      title: `${name}: ampliamento a ${SIZES[check.to].name}`,
      detail: check.days > 0 ? `${check.gold} mo · pronto tra ${check.days} giorni` : `${check.gold} mo`,
    }),
  };
}

/** Verifica se un ordine si può dare a una stanza. null = togliere l'ordine. */
export function canOrder(b: Bastion, roomId: string, order: OrderId | null): Check {
  const room = b.rooms.find((r) => r.id === roomId);
  if (!room) return { ok: false, reason: 'Stanza inesistente' };
  if (order === null) return { ok: true };
  const f = getFacility(room.facilityId);
  if (!f.orders.includes(order)) return { ok: false, reason: `${f.name} non può eseguire ${ORDERS[order].name}` };
  if (!isOperational(room)) return { ok: false, reason: isShutDown(room) ? 'Chiusa per questo turno' : 'In costruzione' };
  if (order === 'recruit' && f.id === 'barrack' && b.defenders >= defenderCapacity(b)) {
    return { ok: false, reason: 'Caserma piena' };
  }
  return { ok: true };
}

export function setOrder(b: Bastion, roomId: string, order: OrderId | null): Bastion {
  const check = canOrder(b, roomId, order);
  if (!check.ok) throw new Error(check.reason);
  return { ...b, rooms: b.rooms.map((r) => (r.id === roomId ? { ...r, order } : r)) };
}

export function setProject(b: Bastion, roomId: string, label: string, daysTotal: number): Bastion {
  return {
    ...b,
    rooms: b.rooms.map((r) => (r.id === roomId ? { ...r, project: { label, daysTotal, daysDone: 0 } } : r)),
  };
}

export interface AttackResult {
  dice: number[];
  sides: number;
  lost: number;
  wallsBonus: boolean;
  armoryUsed: boolean;
}

/**
 * Attacco: 6d6, ogni 1 è un difensore perso. Mura complete: 2 dadi in meno.
 * Armeria rifornita: d8 al posto dei d6 (e l'equipaggiamento si consuma).
 */
export function rollAttack(b: Bastion, rng: Rng = defaultRng): AttackResult {
  const armoryUsed = b.rooms.some((r) => r.facilityId === 'armory' && r.stocked && !isUnderConstruction(r));
  const sides = armoryUsed ? 8 : 6;
  const count = b.wallsComplete ? 4 : 6;
  const dice = rollMany(count, sides, rng);
  const ones = dice.filter((d) => d === 1).length;
  return { dice, sides, lost: Math.min(ones, b.defenders), wallsBonus: b.wallsComplete, armoryUsed };
}

export interface BastionEvent {
  tens: number;
  units: number;
  roll: number;
  event: EventDef;
  attack?: AttackResult;
  /** Struttura speciale che resta chiusa il prossimo turno (attacco senza difensori, gregari perduti). */
  shutdownRoomId?: string;
}

function randomSpecial(b: Bastion, rng: Rng): Room | undefined {
  const specials = specialRooms(b).filter((r) => !isUnderConstruction(r));
  return specials.length ? specials[roll(specials.length, rng) - 1] : undefined;
}

export function rollEvent(b: Bastion, rng: Rng = defaultRng, forcedRoll?: number): BastionEvent {
  const d = forcedRoll
    ? { tens: forcedRoll === 100 ? 0 : Math.floor(forcedRoll / 10) * 10, units: forcedRoll % 10, total: forcedRoll }
    : rollD100(rng);
  const event = eventForRoll(d.total);
  const result: BastionEvent = { tens: d.tens, units: d.units, roll: d.total, event };
  if (event.id === 'attack') {
    result.attack = rollAttack(b, rng);
    if (b.defenders === 0) result.shutdownRoomId = randomSpecial(b, rng)?.id;
  }
  if (event.id === 'lost-hirelings') result.shutdownRoomId = randomSpecial(b, rng)?.id;
  return result;
}

/** Applica un evento già tirato e lo scrive nella cronaca. */
export function applyEvent(b: Bastion, ev: BastionEvent): Bastion {
  const lost = ev.attack?.lost ?? 0;
  const closed = ev.shutdownRoomId ? b.rooms.find((r) => r.id === ev.shutdownRoomId) : undefined;
  const parts: string[] = [];
  if (ev.attack) {
    parts.push(`${ev.attack.dice.length}d${ev.attack.sides}: ${ev.attack.dice.join(', ')}`);
    parts.push(lost === 0 ? 'nessun difensore perso' : `${lost} ${lost === 1 ? 'difensore perso' : 'difensori persi'}`);
  } else {
    parts.push(ev.event.summary);
  }
  if (closed) parts.push(`${getFacility(closed.facilityId).name} chiusa per un turno`);
  return {
    ...b,
    defenders: b.defenders - lost,
    rooms: b.rooms.map((r) => {
      let next = r;
      if (ev.attack?.armoryUsed && r.facilityId === 'armory') next = { ...next, stocked: false };
      if (r.id === ev.shutdownRoomId) next = { ...next, shutdownTurns: 1 };
      return next;
    }),
    log: withLog(b, { kind: 'event', title: ev.event.name, detail: parts.join(' · '), roll: ev.roll }),
  };
}

export interface TurnOutcome {
  bastion: Bastion;
  results: TurnResult[];
  /** Vero se è stato dato Mantenere: il Master tira un evento. */
  eventDue: boolean;
}

/**
 * Risolve un turno del bastione: avanzano 7 giorni, i cantieri e gli ordini.
 * Con `maintain` tutta la magione è su Mantenere: nessun ordine viene eseguito
 * e va tirato un evento.
 */
export function resolveTurn(b: Bastion, opts: { maintain?: boolean } = {}): TurnOutcome {
  const maintain = opts.maintain ?? false;
  const results: TurnResult[] = [];
  const entries: LogEntry[] = [];
  let defenders = b.defenders;
  let gold = b.gold;
  const capacity = defenderCapacity(b);
  const next = { ...b, turn: b.turn + 1, day: b.day + TURN_DAYS };

  const rooms = b.rooms.map((room): Room => {
    const f = getFacility(room.facilityId);
    if (isUnderConstruction(room)) {
      const left = Math.max(0, (room.buildDaysLeft ?? 0) - TURN_DAYS);
      if (left > 0) return { ...room, buildDaysLeft: left };
      entries.push(log(next, { kind: 'build', title: room.enlargingTo ? `${f.name} ampliata` : `${f.name} completata` }));
      return { ...room, size: room.enlargingTo ?? room.size, enlargingTo: undefined, buildDaysLeft: undefined };
    }
    if (isShutDown(room)) {
      // Resta ferma questo turno, poi torna operativa senza costi.
      return { ...room, shutdownTurns: (room.shutdownTurns ?? 1) - 1 || undefined };
    }
    if (maintain || f.kind !== 'special' || !room.order) return room;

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
    if (room.order === 'trade' && f.id === 'armory') {
      if (room.stocked) {
        results.push({ ...base, title: 'Armeria già rifornita', detail: 'Pronta per il prossimo attacco' });
        return room;
      }
      const cost = armoryStockCost({ ...b, defenders });
      if (gold < cost) {
        results.push({ ...base, title: 'Oro insufficiente', detail: `Servono ${cost} mo per rifornire l'Armeria`, highlight: 'bad' });
        return room;
      }
      gold -= cost;
      results.push({ ...base, title: 'Armeria rifornita', detail: `−${cost} mo · i difensori tirano d8`, highlight: 'good' });
      return { ...room, stocked: true };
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
  if (maintain) entries.push(log(next, { kind: 'info', title: 'Mantenere: la magione è stata curata dai gregari' }));

  return {
    bastion: { ...next, rooms, defenders, gold, log: [...entries.reverse(), ...b.log] },
    results,
    eventDue: maintain,
  };
}

/** Porta un salvataggio di una versione precedente al formato attuale. */
export function migrate(raw: unknown): Bastion | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown> & { version?: number; rooms?: Room[] };
  if (data.version === 2) return data as unknown as Bastion;
  if (data.version === 1 && Array.isArray(data.rooms)) {
    return {
      ...(data as unknown as Bastion),
      version: 2,
      wallsComplete: false,
      rooms: data.rooms.map((r) => ({ ...r, order: (r.order as string) === 'maintain' ? null : r.order })),
    };
  }
  return null;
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
    order: null,
    ...extra,
  });
  return {
    version: 2,
    name: 'Rocca di Brinaluce',
    level: 9,
    turn: 1,
    day: 1,
    gold: 1240,
    defenders: 8,
    wallsComplete: false,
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
