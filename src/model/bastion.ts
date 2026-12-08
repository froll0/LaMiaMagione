import { getFacility, specialSlotsForLevel } from '../data/facilities';
import { eventForRoll, type EventDef } from '../data/events';
import { generateNpc } from '../data/npc';
import { ORDERS, SPECIAL_ENLARGE_GOLD, TURN_DAYS } from '../data/orders';
import { SIZES } from '../data/sizes';
import { defaultRng, roll, rollD100, rollMany, type Rng } from './dice';
import { armyUpkeepPerDay, defaultParams, getTask, planFor, SETUPS, tasksFor } from './tasks';
import type { Bastion, Boon, BoonKind, Hireling, LogEntry, OrderId, Reward, Room, SizeId, StashItem, TurnResult } from './types';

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

export function newHireling(rng: Rng = defaultRng): Hireling {
  return { id: newId('hir'), ...generateNpc(rng), notes: '' };
}

/** Gregari presenti (esclusi arrestati e andati via). */
export function activeHirelings(room: Room): Hireling[] {
  return room.hirelings.filter((h) => !h.away);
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
    hirelings: Array.from({ length: hirelingsFor(facilityId, size) }, () => newHireling()),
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
    const hirelings = [...r.hirelings, ...Array.from({ length: Math.max(0, extra) }, () => newHireling())];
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

export function updateHireling(b: Bastion, roomId: string, hirelingId: string, patch: Partial<Omit<Hireling, 'id'>>): Bastion {
  return {
    ...b,
    rooms: b.rooms.map((r) =>
      r.id === roomId ? { ...r, hirelings: r.hirelings.map((h) => (h.id === hirelingId ? { ...h, ...patch } : h)) } : r,
    ),
  };
}

/** Verifica se un ordine si può dare a una stanza. null = togliere l'ordine. */
export function canOrder(b: Bastion, roomId: string, order: OrderId | null): Check {
  const room = b.rooms.find((r) => r.id === roomId);
  if (!room) return { ok: false, reason: 'Stanza inesistente' };
  if (order === null) return { ok: true };
  if (b.abandoned) return { ok: false, reason: 'Magione abbandonata' };
  const f = getFacility(room.facilityId);
  if (!f.orders.includes(order)) return { ok: false, reason: `${f.name} non può eseguire ${ORDERS[order].name}` };
  if (!isOperational(room)) return { ok: false, reason: isShutDown(room) ? 'Chiusa per questo turno' : 'In costruzione' };
  if ((room.busyDays ?? 0) > 0) return { ok: false, reason: `Lavori interni: ${room.busyDays} giorni` };
  if (room.hirelings.length > 0 && activeHirelings(room).length === 0) return { ok: false, reason: 'Senza gregari' };
  if (order === 'recruit' && f.id === 'barrack' && housedDefenders(b) >= defenderCapacity(b)) {
    return { ok: false, reason: 'Caserma piena' };
  }
  return { ok: true };
}

/** Difensori che dormono in caserma: esclusi creature del Serraglio e mercenari ospiti. */
export function housedDefenders(b: Bastion): number {
  const creatures = b.rooms.reduce((n, r) => n + (r.creatures?.length ?? 0), 0);
  const mercenaries = b.boons.filter((x) => x.kind === 'mercenary').length;
  return Math.max(0, b.defenders - creatures - mercenaries);
}

function patchRoom(b: Bastion, roomId: string, fn: (r: Room) => Room): Bastion {
  return { ...b, rooms: b.rooms.map((r) => (r.id === roomId ? fn(r) : r)) };
}

/** Dà un ordine; se la struttura ha opzioni sceglie la prima, da cambiare poi con setTask. */
export function setOrder(b: Bastion, roomId: string, order: OrderId | null): Bastion {
  const check = canOrder(b, roomId, order);
  if (!check.ok) throw new Error(check.reason);
  return patchRoom(b, roomId, (r) => {
    if (r.order === order) return r;
    const first = order ? tasksFor(r.facilityId, order)[0] : undefined;
    return { ...r, order, task: first ? { id: first.id, params: defaultParams(first, b, r) } : undefined };
  });
}

/** Sceglie la variante dell'ordine e i suoi valori. */
export function setTask(b: Bastion, roomId: string, taskId: string, params: Record<string, string> = {}): Bastion {
  return patchRoom(b, roomId, (r) => {
    const t = getTask(taskId);
    if (!t || t.facilityId !== r.facilityId) return r;
    const base = r.task?.id === taskId ? r.task.params : defaultParams(t, b, r);
    return { ...r, order: t.order, task: { id: taskId, params: { ...base, ...params } } };
  });
}

/** Cambia un'impostazione della struttura; alcune (il tipo di giardino) richiedono giorni di lavoro. */
export function setSetup(b: Bastion, roomId: string, key: string, value: string): Bastion {
  return patchRoom(b, roomId, (r) => {
    const def = SETUPS[r.facilityId]?.find((d) => d.key === key);
    const changed = r.setup?.[key] !== undefined && r.setup[key] !== value;
    const busy = changed && def?.changeDays ? { busyDays: def.changeDays, order: null, task: undefined, project: undefined } : {};
    const next = { ...r, setup: { ...r.setup, [key]: value }, ...busy };
    // Le opzioni dipendono dall'impostazione: si ripartono dai valori predefiniti.
    const t = next.task ? getTask(next.task.id) : undefined;
    return t ? { ...next, task: { id: t.id, params: defaultParams(t, b, next) } } : next;
  });
}

export function setProject(b: Bastion, roomId: string, label: string, daysTotal: number): Bastion {
  return patchRoom(b, roomId, (r) => ({ ...r, project: { label, daysTotal, daysDone: 0 } }));
}

export function cancelProject(b: Bastion, roomId: string): Bastion {
  return patchRoom(b, roomId, (r) => ({ ...r, project: undefined }));
}

export function dismissArmy(b: Bastion, roomId: string): Bastion {
  return { ...patchRoom(b, roomId, (r) => ({ ...r, army: undefined })), log: withLog(b, { kind: 'info', title: 'Esercito congedato' }) };
}

export function releaseCreature(b: Bastion, roomId: string, index: number): Bastion {
  const room = b.rooms.find((r) => r.id === roomId);
  const name = room?.creatures?.[index];
  if (!room || !name) return b;
  return {
    ...patchRoom(b, roomId, (r) => ({ ...r, creatures: r.creatures!.filter((_, i) => i !== index) })),
    defenders: Math.max(0, b.defenders - 1),
    log: withLog(b, { kind: 'info', title: `${name} lasciato andare` }),
  };
}

/** Prende uno o più pezzi dal Forziere (consegnati al personaggio, usati o venduti). */
export function takeFromStash(b: Bastion, itemId: string, qty = 1): Bastion {
  const it = b.stash.find((s) => s.id === itemId);
  if (!it) return b;
  const left = it.qty - qty;
  return {
    ...b,
    stash: left > 0 ? b.stash.map((s) => (s.id === itemId ? { ...s, qty: left } : s)) : b.stash.filter((s) => s.id !== itemId),
    log: withLog(b, { kind: 'info', title: `Ritirato dal Forziere: ${it.name}${qty > 1 ? ` ×${qty}` : ''}` }),
  };
}

export function addToStash(b: Bastion, name: string, qty = 1, note?: string): Bastion {
  return { ...b, stash: mergeStash(b.stash, [{ name, qty, note }], 'A mano', b.turn) };
}

export function dismissBoon(b: Bastion, boonId: string): Bastion {
  const boon = b.boons.find((x) => x.id === boonId);
  if (!boon) return b;
  return {
    ...b,
    boons: b.boons.filter((x) => x.id !== boonId),
    // Il mercenario era un difensore in più.
    defenders: boon.kind === 'mercenary' ? Math.max(0, b.defenders - 1) : b.defenders,
    log: withLog(b, { kind: 'info', title: `Finito: ${boon.name}` }),
  };
}

function mergeStash(stash: StashItem[], items: { name: string; qty: number; note?: string }[], source: string, turn: number): StashItem[] {
  let out = stash;
  for (const it of items) {
    const same = out.find((s) => s.name === it.name && s.note === it.note);
    out = same
      ? out.map((s) => (s === same ? { ...s, qty: s.qty + it.qty } : s))
      : [...out, { id: newId('item'), name: it.name, qty: it.qty, note: it.note, source, turn }];
  }
  return out;
}

export interface AttackResult {
  dice: number[];
  sides: number;
  lost: number;
  wallsBonus: boolean;
  armoryUsed: boolean;
  /** Dadi tolti dai luogotenenti della Sala della guerra. */
  lieutenants: number;
  /** Un mostro amico ha difeso la magione: nessuna perdita. */
  guardian: boolean;
}

/** Luogotenenti alloggiati nel bastione (Sale della guerra completate). */
export function lieutenantCount(b: Bastion): number {
  return b.rooms.filter((r) => r.facilityId === 'war-room' && !isUnderConstruction(r)).reduce((n, r) => n + (r.lieutenants ?? 2), 0);
}

/**
 * Attacco: 6d6, ogni 1 è un difensore perso. Mura complete: 2 dadi in meno;
 * ogni luogotenente: un dado in meno. Armeria rifornita: d8 al posto dei d6
 * (e l'equipaggiamento si consuma). Un mostro ospite difende: nessuna perdita.
 */
export function rollAttack(b: Bastion, rng: Rng = defaultRng): AttackResult {
  const armoryUsed = b.rooms.some((r) => r.facilityId === 'armory' && r.stocked && !isUnderConstruction(r));
  const sides = armoryUsed ? 8 : 6;
  const lieutenants = Math.min(lieutenantCount(b), 6 - (b.wallsComplete ? 2 : 0));
  const count = 6 - (b.wallsComplete ? 2 : 0) - lieutenants;
  const dice = rollMany(count, sides, rng);
  const ones = dice.filter((d) => d === 1).length;
  const guardian = b.boons.some((x) => x.kind === 'guardian');
  return { dice, sides, lost: guardian ? 0 : Math.min(ones, b.defenders), wallsBonus: b.wallsComplete, armoryUsed, lieutenants, guardian };
}

export interface BastionEvent {
  tens: number;
  units: number;
  roll: number;
  event: EventDef;
  attack?: AttackResult;
  /** Struttura speciale che resta chiusa il prossimo turno (attacco senza difensori, gregari perduti). */
  shutdownRoomId?: string;
  /** Gregario criminale: chi è e quanto costa la bustarella per tenerlo. */
  criminal?: { roomId: string; hirelingId: string; bribe: number };
  /** Oro in arrivo (visitatori, ospite in fuga, rifugiati) o ricompensa piena della richiesta d'aiuto. */
  gold?: number;
  /** Ospite: risultato del d4. */
  guest?: 1 | 2 | 3 | 4;
  /** Rifugiati: quanti sono. */
  refugees?: number;
  /** Visitatori: struttura che vogliono usare. */
  visitRoomId?: string;
  /** Tesoro: tiro d100 e cosa si ottiene. */
  treasure?: { roll: number; label: string };
}

/** Scelte del giocatore nella schermata dell'evento. */
export interface EventChoice {
  /** Gregario criminale: paga la bustarella. Occasione straordinaria: paga 500 mo. */
  pay?: boolean;
  /** Richiesta d'aiuto: difensori inviati (0 = rifiuta). */
  send?: number;
}

export const OPPORTUNITY_COST = 500;

const TREASURE_TABLE: { max: number; label: string }[] = [
  { max: 40, label: 'Oggetto d\'arte da 25 mo' },
  { max: 63, label: 'Oggetto d\'arte da 250 mo' },
  { max: 73, label: 'Oggetto d\'arte da 750 mo' },
  { max: 75, label: 'Oggetto d\'arte da 2.500 mo' },
  { max: 90, label: 'Oggetto magico comune' },
  { max: 98, label: 'Oggetto magico non comune' },
  { max: 100, label: 'Oggetto magico raro' },
];

const GUEST_LABELS = {
  1: 'Un personaggio famoso: a fine soggiorno lascia una lettera di raccomandazione',
  2: 'Un fuggiasco chiede asilo: dopo 7 giorni lascia un dono in oro',
  3: 'Un mercenario: un difensore in più, finché non lo congedi',
  4: 'Un mostro amichevole: al prossimo attacco difende la magione e non perdi difensori',
} as const;

export function guestLabel(n: 1 | 2 | 3 | 4): string {
  return GUEST_LABELS[n];
}

function randomSpecial(b: Bastion, rng: Rng): Room | undefined {
  const specials = specialRooms(b).filter((r) => !isUnderConstruction(r));
  return specials.length ? specials[roll(specials.length, rng) - 1] : undefined;
}

/** Tira un evento. `exclude` serve all'Occasione straordinaria, che si ritira se esce di nuovo. */
export function rollEvent(b: Bastion, rng: Rng = defaultRng, forcedRoll?: number, exclude?: string): BastionEvent {
  let d = forcedRoll
    ? { tens: forcedRoll === 100 ? 0 : Math.floor(forcedRoll / 10) * 10, units: forcedRoll % 10, total: forcedRoll }
    : rollD100(rng);
  while (!forcedRoll && exclude && eventForRoll(d.total).id === exclude) d = rollD100(rng);
  const event = eventForRoll(d.total);
  const result: BastionEvent = { tens: d.tens, units: d.units, roll: d.total, event };
  const hundreds = () => roll(6, rng) * 100;
  switch (event.id) {
    case 'attack':
      result.attack = rollAttack(b, rng);
      if (b.defenders === 0 && !result.attack.guardian) result.shutdownRoomId = randomSpecial(b, rng)?.id;
      break;
    case 'lost-hirelings':
      result.shutdownRoomId = randomSpecial(b, rng)?.id;
      break;
    case 'criminal-hireling': {
      const pool = specialRooms(b).flatMap((r) => activeHirelings(r).map((h) => ({ roomId: r.id, hirelingId: h.id })));
      if (pool.length) result.criminal = { ...pool[roll(pool.length, rng) - 1], bribe: hundreds() };
      break;
    }
    case 'friendly-visitors':
      result.visitRoomId = randomSpecial(b, rng)?.id;
      result.gold = hundreds();
      break;
    case 'guest':
      result.guest = roll(4, rng) as 1 | 2 | 3 | 4;
      if (result.guest === 2) result.gold = hundreds();
      break;
    case 'refugees':
      result.refugees = roll(4, rng) + roll(4, rng);
      result.gold = hundreds();
      break;
    case 'request-for-aid':
      result.gold = hundreds();
      break;
    case 'treasure': {
      const t = rollD100(rng).total;
      result.treasure = { roll: t, label: TREASURE_TABLE.find((x) => t <= x.max)!.label };
      break;
    }
  }
  return result;
}

export function findHireling(b: Bastion, roomId: string, hirelingId: string): Hireling | undefined {
  return b.rooms.find((r) => r.id === roomId)?.hirelings.find((h) => h.id === hirelingId);
}

function boon(kind: BoonKind, name: string, detail: string, extra: Partial<Boon> = {}): Boon {
  return { id: newId('boon'), kind, name, detail, ...extra };
}

/**
 * Applica un evento già tirato e lo scrive nella cronaca.
 * `choice` raccoglie le decisioni del giocatore (bustarella, occasione, aiuto).
 */
export function applyEvent(b: Bastion, ev: BastionEvent, choice: EventChoice = {}, rng: Rng = defaultRng): Bastion {
  let lost = ev.attack?.lost ?? 0;
  let shutdownRoomId = ev.shutdownRoomId;
  let gold = b.gold;
  let defenders = b.defenders;
  let rooms = b.rooms;
  let stash = b.stash;
  // Chi aveva la Pace interiore l'ha usata per questo tiro.
  let boons = b.boons.filter((x) => x.kind !== 'meditation');
  const wallsComplete = b.wallsComplete;
  const parts: string[] = [];
  const addItem = (name: string, note?: string) => {
    stash = mergeStash(stash, [{ name, qty: 1, note }], ev.event.name, b.turn);
  };

  switch (ev.event.id) {
    case 'criminal-hireling': {
      if (!ev.criminal) {
        parts.push('Nessun gregario coinvolto');
        break;
      }
      const { roomId, hirelingId, bribe } = ev.criminal;
      const who = findHireling(b, roomId, hirelingId)?.name ?? 'Un gregario';
      if (choice.pay && gold >= bribe) {
        gold -= bribe;
        parts.push(`${who} resta: bustarella di ${bribe} mo`);
      } else {
        rooms = rooms.map((r) =>
          r.id === roomId ? { ...r, hirelings: r.hirelings.map((h) => (h.id === hirelingId ? { ...h, away: 'arrested' as const } : h)) } : r,
        );
        parts.push(`${who} è stato arrestato`);
        const room = rooms.find((r) => r.id === roomId)!;
        if (activeHirelings(room).length === 0) shutdownRoomId = roomId;
      }
      break;
    }
    case 'lost-hirelings':
      if (shutdownRoomId) rooms = rooms.map((r) => (r.id === shutdownRoomId ? { ...r, hirelings: r.hirelings.map((h) => ({ ...h, away: 'left' as const })) } : r));
      break;
    case 'attack': {
      const a = ev.attack!;
      parts.push(a.dice.length ? `${a.dice.length}d${a.sides}: ${a.dice.join(', ')}` : 'nessun dado da tirare');
      if (a.guardian) {
        parts.push('il mostro ospite difende la magione e se ne va');
        boons = boons.filter((x) => x.kind !== 'guardian');
      } else {
        parts.push(lost === 0 ? 'nessun difensore perso' : `${lost} ${lost === 1 ? 'difensore perso' : 'difensori persi'}`);
      }
      const leaving = boons.filter((x) => x.endsOnAttack);
      if (leaving.length) parts.push(`se ne vanno: ${leaving.map((x) => x.name).join(', ')}`);
      boons = boons.filter((x) => !x.endsOnAttack);
      break;
    }
    case 'extraordinary-opportunity':
      if (choice.pay && gold >= OPPORTUNITY_COST) {
        gold -= OPPORTUNITY_COST;
        parts.push(`Colta per ${OPPORTUNITY_COST} mo: si tira un altro evento`);
      } else {
        parts.push('Lasciata perdere');
      }
      break;
    case 'friendly-visitors': {
      const room = rooms.find((r) => r.id === ev.visitRoomId);
      gold += ev.gold ?? 0;
      parts.push(`+${ev.gold} mo${room ? ` per usare: ${getFacility(room.facilityId).name}` : ''}`);
      break;
    }
    case 'guest':
      switch (ev.guest) {
        case 1:
          addItem('Lettera di raccomandazione', 'segno di prestigio');
          parts.push('Un ospite illustre: lettera di raccomandazione nel Forziere');
          break;
        case 2:
          gold += ev.gold ?? 0;
          parts.push(`Un fuggiasco in cerca d'asilo: dono di ${ev.gold} mo`);
          break;
        case 3:
          defenders += 1;
          boons = [...boons, boon('mercenary', 'Mercenario ospite', 'Un difensore in più che non occupa posti in caserma')];
          parts.push('Un mercenario: +1 difensore');
          break;
        case 4:
          boons = [...boons, boon('guardian', 'Mostro amichevole', 'Al prossimo attacco difende la magione: nessun difensore perso')];
          parts.push('Un mostro amichevole veglia sulla magione');
          break;
      }
      break;
    case 'magical-discovery':
      addItem('Pozione o pergamena non comune', 'a tua scelta');
      parts.push('Un oggetto magico non comune (pozione o pergamena) nel Forziere');
      break;
    case 'refugees':
      gold += ev.gold ?? 0;
      boons = [...boons, boon('refugees', `${ev.refugees} rifugiati`, 'Restano finché non trovi loro una casa o la magione viene attaccata', { endsOnAttack: true })];
      parts.push(`${ev.refugees} rifugiati pagano ${ev.gold} mo per l'ospitalità`);
      break;
    case 'request-for-aid': {
      const send = Math.min(Math.max(0, Math.floor(choice.send ?? 0)), defenders);
      if (send === 0) {
        parts.push('Aiuto rifiutato');
        break;
      }
      const dice = rollMany(send, 6, rng);
      const total = dice.reduce((a, c) => a + c, 0);
      const reward = ev.gold ?? 0;
      if (total >= 10) {
        gold += reward;
        parts.push(`${send} difensori: ${dice.join('+')} = ${total}, problema risolto, +${reward} mo`);
      } else {
        gold += Math.floor(reward / 2);
        defenders -= 1;
        parts.push(`${send} difensori: ${dice.join('+')} = ${total}, risolto a fatica: +${Math.floor(reward / 2)} mo e un difensore perso`);
      }
      break;
    }
    case 'treasure':
      if (ev.treasure) {
        addItem(ev.treasure.label, 'tira sulla tabella della DMG');
        parts.push(`${ev.treasure.label} (d100: ${ev.treasure.roll})`);
      }
      break;
    default:
      parts.push(ev.event.summary);
  }

  const closed = shutdownRoomId ? rooms.find((r) => r.id === shutdownRoomId) : undefined;
  if (closed) parts.push(`${getFacility(closed.facilityId).name} chiusa per un turno`);
  if (ev.event.id !== 'attack') lost = 0;
  return {
    ...b,
    gold,
    wallsComplete,
    stash,
    boons,
    defenders: Math.max(0, defenders - lost),
    rooms: rooms.map((r) => {
      let next = r;
      if (ev.attack?.armoryUsed && r.facilityId === 'armory') next = { ...next, stocked: false };
      if (r.id === shutdownRoomId) next = { ...next, shutdownTurns: 1 };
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

const GAMBLING: { max: number; dice: number }[] = [
  { max: 50, dice: 1 },
  { max: 85, dice: 2 },
  { max: 95, dice: 4 },
  { max: 100, dice: 10 },
];

/** Consegna il frutto di un ordine; restituisce la carta del risultato. */
function grant(
  s: { b: Bastion; gold: number; defenders: number; stash: StashItem[]; boons: Boon[]; walls: boolean },
  room: Room,
  label: string,
  reward: Reward,
  rng: Rng,
): { room: Room; title: string; detail: string; highlight?: TurnResult['highlight']; items: string[] } {
  const f = getFacility(room.facilityId);
  const items: string[] = [];
  const details: string[] = [];
  let title = label;
  let highlight: TurnResult['highlight'] = 'good';
  let next = room;
  const giveItems = (list: { name: string; qty: number; note?: string }[]) => {
    s.stash = mergeStash(s.stash, list, f.name, s.b.turn + 1);
    items.push(...list.map((i) => (i.qty > 1 ? `${i.name} ×${i.qty}` : i.name)));
  };
  const giveBoon = (x: NonNullable<Reward['boon']>) => {
    const { days, ...rest } = x;
    s.boons = [...s.boons.filter((o) => !(o.kind === rest.kind && o.name === rest.name)), { id: newId('boon'), ...rest, untilDay: days ? s.b.day + TURN_DAYS + days : undefined }];
    details.push(days ? `${rest.detail} · per ${days} giorni` : rest.detail);
    highlight = 'magic';
  };

  if (reward.items?.length) giveItems(reward.items);
  if (reward.gold) {
    s.gold += reward.gold;
    details.push(`+${reward.gold.toLocaleString('it-IT')} mo`);
  }
  if (reward.defenders) s.defenders += reward.defenders;
  if (reward.creature) {
    next = { ...next, creatures: [...(next.creatures ?? []), reward.creature] };
    details.push('+1 difensore nel Serraglio');
  }
  if (reward.lieutenants) {
    next = { ...next, lieutenants: (next.lieutenants ?? 2) + reward.lieutenants };
    details.push(`${next.lieutenants} luogotenenti`);
  }
  if (reward.army) {
    next = { ...next, army: reward.army };
    details.push(`Costa ${armyUpkeepPerDay(reward.army)} mo al giorno`);
  }
  if (reward.walls) {
    s.walls = true;
    details.push('La magione è tutta cinta da mura');
  }
  if (reward.boon) giveBoon(reward.boon);

  switch (reward.roll) {
    case 'gambling': {
      const d = rollD100(rng).total;
      const row = GAMBLING.find((x) => d <= x.max)!;
      const win = rollMany(row.dice, 6, rng).reduce((a, c) => a + c, 0) * 10;
      s.gold += win;
      title = `Bisca: +${win} mo`;
      details.push(`d100 ${d} → ${row.dice}d6 × 10`);
      break;
    }
    case 'trinket': {
      const r = roll(6, rng);
      if (r % 2 === 0) {
        giveItems([{ name: 'Oggetto magico comune (Strumenti)', qty: 1, note: 'tira sulla tabella della DMG' }]);
        title = 'Trovato un cimelio magico';
        highlight = 'magic';
      } else {
        title = 'Nessun cimelio utile';
        highlight = undefined;
      }
      details.push(`dado: ${r}`);
      break;
    }
    case 'observatory': {
      const r = roll(6, rng);
      if (r % 2 === 1) {
        giveBoon({ kind: 'charm', name: reward.note ?? 'Amuleto', detail: 'Dono delle stelle, finché non lo usi' });
        title = `Le stelle donano: ${reward.note}`;
      } else {
        title = 'Il cielo tace';
        highlight = undefined;
      }
      details.unshift(`dado: ${r}`);
      break;
    }
    case 'spellcaster': {
      const r = roll(6, rng);
      if (r % 2 === 0) {
        const max = s.b.level >= 17 ? 8 : 4;
        giveBoon({ kind: 'spellcaster', name: 'Incantatore ospite', detail: `Lancia per te un incantesimo da mago fino al ${max}° livello (componenti a tuo carico)`, days: 14, endsOnAttack: true });
        title = 'Un incantatore accetta l\'invito';
      } else {
        title = 'L\'invito è declinato';
        highlight = undefined;
      }
      details.unshift(`dado: ${r}`);
      break;
    }
    case 'theater': {
      const die = s.b.level >= 17 ? 'd10' : s.b.level >= 13 ? 'd8' : 'd6';
      giveBoon({ kind: 'theater', name: `Dado del teatro (${die})`, detail: `Per chi ha partecipato, se le prove di Carisma (Intrattenere) CD 15 riescono più di quante falliscono` });
      title = 'Prove finite: si va in scena';
      break;
    }
  }
  if (reward.note) {
    if (reward.roll !== 'observatory') details.push(reward.note);
    if (!reward.items?.length && !reward.boon && !reward.roll && !reward.gold) highlight = 'magic';
  }
  return { room: next, title, detail: details.join(' · ') || (items.length ? 'Nel Forziere' : ''), highlight, items };
}

/**
 * Risolve un turno del bastione: avanzano 7 giorni, i cantieri e gli ordini.
 * Con `maintain` tutta la magione è su Mantenere: nessun ordine viene eseguito
 * e va tirato un evento.
 */
export function resolveTurn(b: Bastion, opts: { maintain?: boolean; rng?: Rng } = {}): TurnOutcome {
  const maintain = opts.maintain ?? false;
  const rng = opts.rng ?? defaultRng;
  const results: TurnResult[] = [];
  const entries: LogEntry[] = [];
  const capacity = defenderCapacity(b);
  const next = { ...b, turn: b.turn + 1, day: b.day + TURN_DAYS };
  const s = { b, gold: b.gold, defenders: b.defenders, stash: b.stash, boons: b.boons, walls: b.wallsComplete };
  const extras = b.defenders - housedDefenders(b);
  let ordered = maintain;

  const rooms = b.rooms.map((room): Room => {
    const f = getFacility(room.facilityId);
    if (isUnderConstruction(room)) {
      const left = Math.max(0, (room.buildDaysLeft ?? 0) - TURN_DAYS);
      if (left > 0) return { ...room, buildDaysLeft: left };
      entries.push(log(next, { kind: 'build', title: room.enlargingTo ? `${f.name} ampliata` : `${f.name} completata` }));
      return { ...room, size: room.enlargingTo ?? room.size, enlargingTo: undefined, buildDaysLeft: undefined };
    }
    let current = room;
    // L'esercito va sfamato ogni giorno, che si diano ordini o no.
    if (current.army) {
      const upkeep = armyUpkeepPerDay(current.army) * TURN_DAYS;
      const base = { roomId: room.id, facilityId: f.id, order: 'recruit' as const };
      if (s.gold >= upkeep) {
        s.gold -= upkeep;
        results.push({ ...base, title: `Esercito sfamato: −${upkeep.toLocaleString('it-IT')} mo`, detail: `${current.army.guards} guardie${current.army.mounted ? ' a cavallo' : ''}` });
      } else {
        results.push({ ...base, title: 'L\'esercito si scioglie', detail: `Servivano ${upkeep.toLocaleString('it-IT')} mo per sfamarlo`, highlight: 'bad' });
        current = { ...current, army: undefined };
      }
    }
    if ((current.busyDays ?? 0) > 0) {
      const left = Math.max(0, (current.busyDays ?? 0) - TURN_DAYS);
      if (left === 0) entries.push(log(next, { kind: 'build', title: `${f.name}: lavori interni finiti` }));
      return { ...current, busyDays: left || undefined };
    }
    if (isShutDown(current)) {
      // Resta ferma questo turno, poi torna operativa senza costi.
      return { ...current, shutdownTurns: (current.shutdownTurns ?? 1) - 1 || undefined };
    }
    if (maintain || f.kind !== 'special' || !current.order || b.abandoned) return current;
    if (current.hirelings.length > 0 && activeHirelings(current).length === 0) return current;
    ordered = true;

    const base = { roomId: room.id, facilityId: f.id, order: current.order };
    if (current.order === 'recruit' && f.id === 'barrack') {
      const housed = s.defenders - extras;
      const gained = Math.max(0, Math.min(4, capacity - housed));
      s.defenders += gained;
      results.push({
        ...base,
        title: gained > 0 ? `+${gained} difensori` : 'Caserma piena',
        detail: `${housed + gained} / ${capacity} in caserma`,
        highlight: gained > 0 ? 'good' : undefined,
      });
      return current;
    }
    if (current.order === 'trade' && f.id === 'armory') {
      if (current.stocked) {
        results.push({ ...base, title: 'Armeria già rifornita', detail: 'Pronta per il prossimo attacco' });
        return current;
      }
      const cost = armoryStockCost({ ...b, defenders: s.defenders });
      if (s.gold < cost) {
        results.push({ ...base, title: 'Oro insufficiente', detail: `Servono ${cost} mo per rifornire l'Armeria`, highlight: 'bad' });
        return current;
      }
      s.gold -= cost;
      results.push({ ...base, title: 'Armeria rifornita', detail: `−${cost} mo · i difensori tirano d8`, highlight: 'good' });
      return { ...current, stocked: true };
    }
    if (current.project) {
      const p = current.project;
      const daysDone = Math.min(p.daysTotal, p.daysDone + TURN_DAYS);
      if (daysDone >= p.daysTotal) {
        const g = grant(s, current, `${p.label}: completato`, p.output ?? {}, rng);
        results.push({ ...base, title: g.title, detail: g.detail || 'Pronto da ritirare', highlight: 'magic', items: g.items });
        return { ...g.room, project: undefined };
      }
      results.push({ ...base, title: p.label, detail: `${daysDone} / ${p.daysTotal} giorni` });
      return { ...current, project: { ...p, daysDone } };
    }
    const t = current.task ? getTask(current.task.id) : undefined;
    const planned = planFor({ ...b, gold: s.gold, stash: s.stash }, current);
    if (!t || !planned) {
      results.push({ ...base, title: `${ORDERS[current.order].name}: niente da fare`, detail: 'Scegli cosa devono fare i gregari', highlight: 'bad' });
      return current;
    }
    if (!planned.ok) {
      results.push({ ...base, title: `${t.name}: non eseguito`, detail: planned.reason, highlight: 'bad' });
      return current;
    }
    const plan = planned.plan;
    s.gold -= plan.cost;
    // Il libro vuoto per una copia esce dal Forziere.
    if (t.id === 'book-replica' && plan.cost === 0) {
      const blank = s.stash.find((x) => x.name === 'Libro vuoto' && x.qty > 0)!;
      s.stash = blank.qty > 1 ? s.stash.map((x) => (x === blank ? { ...x, qty: x.qty - 1 } : x)) : s.stash.filter((x) => x !== blank);
    }
    const after = (r: Room): Room => (t.once ? { ...r, task: undefined, order: r.project ? r.order : null } : r);
    const costNote = plan.cost ? `−${plan.cost.toLocaleString('it-IT')} mo` : '';
    if (plan.days > TURN_DAYS) {
      results.push({ ...base, title: `${plan.label}: iniziato`, detail: [costNote, `${TURN_DAYS} / ${plan.days} giorni`].filter(Boolean).join(' · ') });
      return after({ ...current, project: { label: plan.label, daysTotal: plan.days, daysDone: TURN_DAYS, output: plan.reward } });
    }
    const g = grant(s, current, plan.label, plan.reward, rng);
    results.push({ ...base, title: g.title, detail: [costNote, g.detail].filter(Boolean).join(' · '), highlight: g.highlight, items: g.items });
    return after(g.room);
  });

  for (const r of results) {
    entries.push(log(next, { kind: 'order', title: `${getFacility(r.facilityId).name}: ${r.title}`, detail: [r.detail === 'Nel Forziere' ? '' : r.detail, r.items?.length ? `Forziere: ${r.items.join(', ')}` : ''].filter(Boolean).join(' · ') }));
  }

  // Chi era assente (arrestato o andato via) viene sostituito senza costi a fine turno.
  let staffed = rooms.map((room): Room => {
    if (!room.hirelings.some((h) => h.away)) return room;
    const hirelings = room.hirelings.map((h) => {
      if (!h.away) return h;
      const fresh = newHireling();
      entries.push(log(next, { kind: 'info', title: `${getFacility(room.facilityId).name}: arriva ${fresh.name}`, detail: `al posto di ${h.name}` }));
      return fresh;
    });
    return { ...room, hirelings };
  });

  // I benefici a tempo scadono.
  const expired = s.boons.filter((x) => x.untilDay !== undefined && x.untilDay <= next.day);
  for (const x of expired) entries.push(log(next, { kind: 'info', title: `Finito: ${x.name}` }));
  s.boons = s.boons.filter((x) => !expired.includes(x));

  // Incuria: tanti turni senza ordini quanti il livello e i gregari se ne vanno.
  const hasSpecials = specialRooms(b).length > 0;
  let idleTurns = ordered || !hasSpecials ? 0 : b.idleTurns + 1;
  let abandoned = b.abandoned;
  if (!abandoned && hasSpecials && idleTurns >= b.level) {
    abandoned = true;
    staffed = staffed.map((r) => ({ ...r, hirelings: [], order: null, task: undefined, project: undefined }));
    s.defenders = 0;
    s.boons = [];
    results.push({ roomId: '', facilityId: specialRooms(b)[0].facilityId, order: 'maintain', title: 'La magione è abbandonata', detail: `${idleTurns} turni senza ordini: gregari e difensori se ne sono andati`, highlight: 'bad' });
    entries.push(log(next, { kind: 'event', title: 'La magione è abbandonata', detail: `${idleTurns} turni senza ordini` }));
  }
  if (maintain) entries.push(log(next, { kind: 'info', title: 'Mantenere: la magione è stata curata dai gregari' }));

  return {
    bastion: {
      ...next,
      rooms: staffed,
      defenders: s.defenders,
      gold: s.gold,
      stash: s.stash,
      boons: s.boons,
      wallsComplete: s.walls,
      idleTurns,
      abandoned,
      log: [...entries.reverse(), ...b.log],
    },
    results,
    eventDue: maintain,
  };
}

/** Porta un salvataggio di una versione precedente al formato attuale. */
export function migrate(raw: unknown): Bastion | null {
  if (!raw || typeof raw !== 'object') return null;
  type Old = Omit<Room, 'hirelings' | 'order'> & { hirelings: (string | Hireling)[]; order: string | null };
  const data = raw as Record<string, unknown> & { version?: number; rooms?: Old[]; wallsComplete?: boolean; stash?: StashItem[]; boons?: Boon[]; idleTurns?: number };
  if (!Array.isArray(data.rooms) || ![1, 2, 3, 4].includes(data.version ?? 0)) return null;
  // v1: Mantenere per stanza; v1-v2: gregari come semplici nomi; v1-v3: niente Forziere né benefici.
  return {
    ...(data as unknown as Bastion),
    version: 4,
    wallsComplete: data.wallsComplete ?? false,
    stash: data.stash ?? [],
    boons: data.boons ?? [],
    idleTurns: data.idleTurns ?? 0,
    rooms: data.rooms.map((r) => ({
      ...r,
      order: r.order === 'maintain' ? null : (r.order as OrderId | null),
      hirelings: r.hirelings.map((h) =>
        typeof h === 'string' ? { id: newId('hir'), name: h, species: 'Umano', trait: '', quirk: '', notes: '' } : h,
      ),
    })),
  };
}

/** Una magione d'esempio per il primo avvio. */
export function sampleBastion(): Bastion {
  const h = (name: string, species: string, trait: string, quirk: string): Hireling => ({ id: newId('hir'), name, species, trait, quirk, notes: '' });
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
    version: 4,
    name: 'Rocca di Brinaluce',
    level: 9,
    turn: 1,
    day: 1,
    gold: 1240,
    defenders: 8,
    wallsComplete: false,
    rooms: [
      room('barrack', 'roomy', 1, 1, { hirelings: [h('Aldo Ferraguto', 'Umano', 'Ex soldato disciplinato', 'zoppica per una vecchia ferita')], order: 'recruit' }),
      room('smithy', 'roomy', 6, 1, {
        hirelings: [h('Borin Sassofondo', 'Nano', 'Orgoglioso del proprio mestiere', 'canta mentre batte il ferro'), h('Mara Tizzone', 'Halfling', 'Curioso di tutto', 'colleziona sassi lisci')],
        order: 'craft',
        project: { label: 'Spada lunga +1', daysTotal: 10, daysDone: 0, output: { items: [{ name: 'Spada lunga +1', qty: 1, note: 'Non comune' }] } },
      }),
      room('library', 'roomy', 11, 1, { hirelings: [h('Elian Lanterna', 'Elfo', 'Distratto ma geniale', 'tiene un diario segreto')] }),
      room('bedroom', 'roomy', 16, 1),
      room('garden', 'roomy', 1, 6, { hirelings: [h('Selva Malva', 'Gnomo', 'Ottimista incrollabile', 'parla alle piante')],
        order: 'harvest',
        setup: { garden: 'herb' },
        task: { id: 'garden-harvest', params: { variant: 'kits' } },
      }),
      room('courtyard', 'vast', 7, 6),
      room('kitchen', 'cramped', 14, 6),
      room('storage', 'cramped', 17, 6),
      room('dining-room', 'roomy', 14, 9),
    ],
    stash: [{ id: newId('item'), name: 'Pozione di guarigione', qty: 2, source: 'Giardino', turn: 0 }],
    boons: [],
    idleTurns: 0,
    log: [],
  };
}
