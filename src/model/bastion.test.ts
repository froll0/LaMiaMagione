import { describe, expect, it } from 'vitest';
import { eventForRoll } from '../data/events';
import { getFacility, specialSlotsForLevel } from '../data/facilities';
import {
  addRoom,
  applyEvent,
  armoryStockCost,
  canBuild,
  canEnlarge,
  canOrder,
  canPlace,
  defenderCapacity,
  enlargeRoom,
  migrate,
  resolveTurn,
  rollAttack,
  rollEvent,
  sampleBastion,
  setOrder,
  updateHireling,
} from './bastion';
import { rollD100 } from './dice';
import type { Bastion } from './types';

/** Rng che restituisce in sequenza i valori dati (ciclando). */
function seq(...values: number[]) {
  let i = 0;
  return () => values[i++ % values.length];
}

/** Valore dell'rng che produce `face` su un dado a `sides` facce. */
const face = (n: number, sides: number) => (n - 0.5) / sides;

function empty(level = 9): Bastion {
  return { ...sampleBastion(), level, rooms: [], defenders: 0 };
}

const room = (b: Bastion, facilityId: string) => b.rooms.find((r) => r.facilityId === facilityId)!;

describe('dati verificati', () => {
  it('slot speciali per livello', () => {
    expect([4, 5, 9, 13, 17, 20].map(specialSlotsForLevel)).toEqual([0, 2, 4, 5, 6, 6]);
  });

  it('dimensioni, gregari e requisiti corretti', () => {
    expect(getFacility('stable').size).toBe('roomy');
    expect(getFacility('stable').enlargeTo).toBe('vast');
    expect(getFacility('teleportation-circle').prerequisite).toBeUndefined();
    expect(getFacility('guildhall').prerequisite).toBeDefined();
    expect(getFacility('workshop').hirelingsVast).toBe(5);
    expect(getFacility('pub').hirelingsVast).toBe(4);
  });
});

describe('posizionamento', () => {
  it('rifiuta le mura e le sovrapposizioni', () => {
    const b = sampleBastion();
    expect(canPlace(b, 'cramped', 0, 5).ok).toBe(false);
    expect(canPlace(b, 'roomy', 2, 2).ok).toBe(false);
    expect(canPlace(b, 'roomy', 1, 11).ok).toBe(true);
    expect(canPlace(b, 'vast', 17, 11).ok).toBe(false);
  });
});

describe('costruzione', () => {
  it('le speciali sono gratis ma limitate da livello e slot', () => {
    const b = empty(5);
    expect(canBuild(b, 'laboratory', 'roomy')).toEqual({ ok: false, reason: 'Richiede il livello 9' });
    const two = addRoom(addRoom(b, 'smithy', 'roomy', 1, 1), 'garden', 'roomy', 6, 1);
    expect(two.gold).toBe(b.gold);
    expect(canBuild(two, 'library', 'roomy').ok).toBe(false);
  });

  it('le strutture di base costano oro e tempo', () => {
    const b = addRoom(empty(), 'kitchen', 'roomy', 1, 1);
    expect(b.gold).toBe(1240 - 1000);
    expect(b.rooms[0].buildDaysLeft).toBe(45);
    expect(canBuild({ ...b, gold: 100 }, 'kitchen', 'cramped').ok).toBe(false);
  });

  it('i cantieri finiscono col passare dei turni', () => {
    let b = addRoom(empty(), 'parlor', 'cramped', 1, 1);
    for (let i = 0; i < 3; i++) b = resolveTurn(b).bastion;
    expect(b.rooms[0].buildDaysLeft).toBeUndefined();
  });
});

describe('ampliamento', () => {
  it('una base sale di una categoria con oro e tempo, occupando subito lo spazio', () => {
    let b = addRoom({ ...empty(), gold: 5000 }, 'storage', 'cramped', 1, 1);
    b = { ...b, rooms: b.rooms.map((r) => ({ ...r, buildDaysLeft: undefined })) };
    const id = b.rooms[0].id;
    expect(canEnlarge(b, id)).toEqual({ ok: true, to: 'roomy', gold: 500, days: 25 });
    b = enlargeRoom(b, id);
    expect(b.gold).toBe(4000);
    expect(canPlace(b, 'cramped', 3, 3).ok).toBe(false);
    for (let i = 0; i < 4; i++) b = resolveTurn(b).bastion;
    expect(b.rooms[0].size).toBe('roomy');
  });

  it('le speciali ampliabili costano 2.000 mo e guadagnano gregari', () => {
    let b = addRoom({ ...empty(), gold: 2500 }, 'workshop', 'roomy', 1, 1);
    expect(b.rooms[0].hirelings).toHaveLength(3);
    b = enlargeRoom(b, b.rooms[0].id);
    expect(b.rooms[0].size).toBe('vast');
    expect(b.rooms[0].hirelings).toHaveLength(5);
    expect(b.gold).toBe(500);
  });

  it('rifiuta chi non si può ampliare o non ha spazio', () => {
    const b = { ...sampleBastion(), gold: 9999 };
    expect(canEnlarge(b, room(b, 'smithy').id).ok).toBe(false);
    expect(canEnlarge(b, room(b, 'barrack').id).ok).toBe(false); // la Fucina è accanto
  });
});

describe('turno', () => {
  it('fa avanzare i progetti e recluta difensori fino alla capienza', () => {
    let b = sampleBastion();
    expect(defenderCapacity(b)).toBe(12);
    const first = resolveTurn(b);
    b = first.bastion;
    expect([b.turn, b.day, b.defenders]).toEqual([2, 8, 12]);
    expect(room(b, 'smithy').project?.daysDone).toBe(7);
    expect(first.eventDue).toBe(false);
    expect(canOrder(b, room(b, 'barrack').id, 'recruit').ok).toBe(false);

    const second = resolveTurn(b);
    expect(second.results.find((r) => r.facilityId === 'smithy')?.highlight).toBe('magic');
    expect(room(second.bastion, 'smithy').project).toBeUndefined();
  });

  it('Mantenere vale per tutta la magione: nessun ordine eseguito, evento dovuto', () => {
    const b = sampleBastion();
    const out = resolveTurn(b, { maintain: true });
    expect(out.eventDue).toBe(true);
    expect(out.results).toHaveLength(0);
    expect(out.bastion.defenders).toBe(8);
    expect(room(out.bastion, 'smithy').project?.daysDone).toBe(0);
  });

  it('rifiuta ordini non permessi e accetta "nessun ordine"', () => {
    const b = sampleBastion();
    expect(() => setOrder(b, room(b, 'smithy').id, 'recruit')).toThrow();
    expect(setOrder(b, room(b, 'smithy').id, null).rooms.find((r) => r.facilityId === 'smithy')!.order).toBeNull();
  });

  it("Commerciare rifornisce l'Armeria (metà prezzo con la Fucina)", () => {
    let b = addRoom({ ...sampleBastion(), level: 13 }, 'armory', 'roomy', 1, 11);
    b = setOrder(b, room(b, 'armory').id, 'trade');
    expect(armoryStockCost(b)).toBe(450);
    const out = resolveTurn(b).bastion;
    expect(room(out, 'armory').stocked).toBe(true);
    expect(out.gold).toBe(1240 - 650); // rifornita con 12 difensori dopo il reclutamento
  });
});

describe('eventi', () => {
  it('copre tutti i risultati del d100', () => {
    for (let n = 1; n <= 100; n++) expect(() => eventForRoll(n)).not.toThrow();
    expect(eventForRoll(53).id).toBe('attack');
    expect(eventForRoll(100).id).toBe('treasure');
  });

  it('il d100 con 00 e 0 vale 100', () => {
    expect(rollD100(seq(0, 0)).total).toBe(100);
    expect(rollD100(seq(0.5, 0.3)).total).toBe(53);
  });

  it("l'attacco toglie un difensore per ogni 1 su 6d6", () => {
    const b = sampleBastion();
    const ev = rollEvent(b, seq(0.5, 0.3, ...[1, 4, 1, 6, 3, 5].map((n) => face(n, 6))));
    expect(ev.attack?.dice).toEqual([1, 4, 1, 6, 3, 5]);
    expect(applyEvent(b, ev).defenders).toBe(6);
  });

  it('mura complete: 4 dadi; Armeria rifornita: d8 e poi si svuota', () => {
    let b = addRoom({ ...sampleBastion(), level: 13, wallsComplete: true }, 'armory', 'roomy', 1, 11);
    b = { ...b, rooms: b.rooms.map((r) => (r.facilityId === 'armory' ? { ...r, stocked: true } : r)) };
    const atk = rollAttack(b, seq(face(1, 8)));
    expect(atk.dice).toHaveLength(4);
    expect(atk.sides).toBe(8);
    const after = applyEvent(b, { tens: 50, units: 3, roll: 53, event: eventForRoll(53), attack: atk });
    expect(room(after, 'armory').stocked).toBe(false);
    expect(after.defenders).toBe(4);
  });

  it('senza difensori una struttura speciale chiude per un turno', () => {
    const b = { ...sampleBastion(), defenders: 0 };
    const ev = rollEvent(b, seq(0.5, 0.3, 0.5));
    expect(ev.shutdownRoomId).toBeDefined();
    let next = applyEvent(b, ev);
    const closed = next.rooms.find((r) => r.id === ev.shutdownRoomId)!;
    expect(closed.shutdownTurns).toBe(1);
    next = resolveTurn(next).bastion;
    expect(next.rooms.find((r) => r.id === closed.id)!.shutdownTurns).toBeUndefined();
  });
});

describe('gregari', () => {
  it('Gregario criminale: pagare la bustarella lo tiene in servizio', () => {
    const b = sampleBastion();
    const ev = rollEvent(b, seq(0.01, face(3, 6)), 57);
    expect(ev.criminal?.bribe).toBe(300);
    const next = applyEvent(b, ev, 'pay');
    expect(next.gold).toBe(b.gold - 300);
    const h = next.rooms.find((r) => r.id === ev.criminal!.roomId)!.hirelings.find((x) => x.id === ev.criminal!.hirelingId)!;
    expect(h.away).toBeUndefined();
  });

  it("Gregario criminale: se l'ultimo viene arrestato la struttura chiude, poi arriva un sostituto gratis", () => {
    const b = sampleBastion();
    const ev = rollEvent(b, seq(0.01, face(1, 6)), 57);
    const target = b.rooms.find((r) => r.id === ev.criminal!.roomId)!;
    expect(target.hirelings).toHaveLength(1);
    let next = applyEvent(b, ev, 'arrest');
    const arrested = next.rooms.find((r) => r.id === target.id)!;
    expect(next.gold).toBe(b.gold);
    expect(arrested.hirelings[0].away).toBe('arrested');
    expect(arrested.shutdownTurns).toBe(1);
    expect(canOrder(next, target.id, arrested.order ?? getFacility(target.facilityId).orders[0]).ok).toBe(false);
    next = resolveTurn(next).bastion;
    const after = next.rooms.find((r) => r.id === target.id)!;
    expect(after.hirelings).toHaveLength(1);
    expect(after.hirelings[0].away).toBeUndefined();
    expect(after.hirelings[0].id).not.toBe(target.hirelings[0].id);
    expect(after.shutdownTurns).toBeUndefined();
  });

  it('Gregari perduti: se ne vanno tutti da una struttura e tornano sostituiti', () => {
    const b = sampleBastion();
    const ev = rollEvent(b, seq(0.01), 78);
    const id = ev.shutdownRoomId!;
    let next = applyEvent(b, ev);
    expect(next.rooms.find((r) => r.id === id)!.hirelings.every((h) => h.away === 'left')).toBe(true);
    next = resolveTurn(next).bastion;
    const r = next.rooms.find((x) => x.id === id)!;
    expect(r.hirelings.every((h) => !h.away)).toBe(true);
    expect(r.hirelings.length).toBe(b.rooms.find((x) => x.id === id)!.hirelings.length);
  });

  it('la scheda del gregario si modifica senza toccare gli altri', () => {
    const b = sampleBastion();
    const r = b.rooms.find((x) => x.hirelings.length > 0)!;
    const next = updateHireling(b, r.id, r.hirelings[0].id, { name: 'Tobia', notes: 'ex contrabbandiere' });
    const h = next.rooms.find((x) => x.id === r.id)!.hirelings[0];
    expect(h).toMatchObject({ name: 'Tobia', notes: 'ex contrabbandiere', species: r.hirelings[0].species });
    expect(b.rooms.find((x) => x.id === r.id)!.hirelings[0].name).toBe(r.hirelings[0].name);
  });
});

describe('salvataggi', () => {
  it('converte la versione 1 (Mantenere per stanza, gregari come testo) nella 3', () => {
    const old = {
      ...sampleBastion(),
      version: 1,
      wallsComplete: undefined,
      rooms: [{ ...sampleBastion().rooms[2], order: 'maintain', hirelings: ['Ilda'] }],
    };
    const b = migrate(old)!;
    expect(b.version).toBe(3);
    expect(b.wallsComplete).toBe(false);
    expect(b.rooms[0].order).toBeNull();
    expect(b.rooms[0].hirelings[0]).toMatchObject({ name: 'Ilda', species: 'Umano' });
    expect(b.rooms[0].hirelings[0].id).toBeTruthy();
  });
});
