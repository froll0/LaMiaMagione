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
  setTask,
  setSetup,
  addRoom as add,
  takeFromStash,
  dismissBoon,
  lieutenantCount,
} from './bastion';
import { planFor } from './tasks';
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
    const next = applyEvent(b, ev, { pay: true });
    expect(next.gold).toBe(b.gold - 300);
    const h = next.rooms.find((r) => r.id === ev.criminal!.roomId)!.hirelings.find((x) => x.id === ev.criminal!.hirelingId)!;
    expect(h.away).toBeUndefined();
  });

  it("Gregario criminale: se l'ultimo viene arrestato la struttura chiude, poi arriva un sostituto gratis", () => {
    const b = sampleBastion();
    const ev = rollEvent(b, seq(0.01, face(1, 6)), 57);
    const target = b.rooms.find((r) => r.id === ev.criminal!.roomId)!;
    expect(target.hirelings).toHaveLength(1);
    let next = applyEvent(b, ev, { pay: false });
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

/** Magione col livello dato e una sola struttura speciale, pronta a ricevere ordini. */
function withSpecial(facilityId: string, level = 17, gold = 10000) {
  let b: Bastion = { ...empty(level), gold };
  const size = getFacility(facilityId).size;
  b = add(b, facilityId, size, 1, 1);
  return { b, id: b.rooms[0].id };
}
const stashQty = (b: Bastion, name: string) => b.stash.find((s) => s.name === name)?.qty ?? 0;

describe('opzioni degli ordini', () => {
  it('il Giardino raccoglie secondo il tipo scelto e finisce nel Forziere', () => {
    let { b, id } = withSpecial('garden');
    b = setSetup(b, id, 'garden', 'food');
    b = setTask(b, id, 'garden-harvest');
    const out = resolveTurn(b);
    expect(stashQty(out.bastion, 'Razione (1 giorno)')).toBe(100);
    expect(out.results[0].items).toEqual(['Razione (1 giorno) ×100']);
    expect(room(out.bastion, 'garden').order).toBe('harvest');
  });

  it('cambiare tipo di giardino richiede 21 giorni senza ordini', () => {
    let { b, id } = withSpecial('garden');
    b = setSetup(b, id, 'garden', 'herb');
    expect(b.rooms[0].busyDays).toBeUndefined();
    b = setSetup(b, id, 'garden', 'poison');
    expect(b.rooms[0].busyDays).toBe(21);
    expect(canOrder(b, id, 'harvest').ok).toBe(false);
    b = resolveTurn(resolveTurn(resolveTurn(b).bastion).bastion).bastion;
    expect(canOrder(b, id, 'harvest').ok).toBe(true);
  });

  it('la Fucina fabbrica a metà prezzo, un giorno ogni 10 mo diviso tra i due gregari', () => {
    let { b, id } = withSpecial('smithy');
    b = setTask(b, id, 'smithy-tools', { item: 'Armatura a piastre', price: '1500' });
    const plan = planFor(b, b.rooms[0]);
    expect(plan).toMatchObject({ ok: true, plan: { cost: 750, days: 75 } });
    const out = resolveTurn(b);
    expect(out.bastion.gold).toBe(10000 - 750);
    expect(room(out.bastion, 'smithy').project).toMatchObject({ daysTotal: 75, daysDone: 7 });
    expect(room(out.bastion, 'smithy').task).toBeUndefined();
  });

  it('oggetti magici: 200 mo e 10 giorni per un non comune, metà per i consumabili, solo dal livello 9', () => {
    let { b, id } = withSpecial('workshop', 5);
    b = setTask(b, id, 'workshop-magic', { item: 'Borsa conservante', rarity: 'uncommon' });
    expect(planFor(b, b.rooms[0])).toMatchObject({ ok: false });
    b = { ...b, level: 9 };
    // Tre gregari: 10 giorni diventano 4.
    expect(planFor(b, b.rooms[0])).toMatchObject({ ok: true, plan: { cost: 200, days: 4 } });
    b = setTask(b, id, 'workshop-magic', { consumable: 'yes' });
    expect(planFor(b, b.rooms[0])).toMatchObject({ ok: true, plan: { cost: 100, days: 2 } });
  });

  it('pergamene con tempi e costi del Manuale del Giocatore', () => {
    let { b, id } = withSpecial('scriptorium');
    b = setTask(b, id, 'spell-scroll', { spell: 'Palla di fuoco', level: '3' });
    expect(planFor(b, b.rooms[0])).toMatchObject({ ok: true, plan: { cost: 150, days: 5 } });
    const out = resolveTurn(b);
    expect(stashQty(out.bastion, 'Pergamena magica: Palla di fuoco')).toBe(1);
  });

  it('la copia di un libro usa un libro vuoto del Forziere', () => {
    let { b, id } = withSpecial('scriptorium');
    b = { ...b, stash: [{ id: 'x', name: 'Libro vuoto', qty: 1, source: 't', turn: 1 }] };
    b = setTask(b, id, 'book-replica', { title: 'Bestiario' });
    const out = resolveTurn(b).bastion;
    expect(out.gold).toBe(10000);
    expect(stashQty(out, 'Libro vuoto')).toBe(0);
    expect(stashQty(out, 'Copia di «Bestiario»')).toBe(1);
  });

  it('la Sala da gioco tira d100 e poi i d6 della fascia', () => {
    let { b, id } = withSpecial('gaming-hall');
    b = setTask(b, id, 'gambling');
    // d100 = 90 (4d6), dadi 6,6,6,6 → 240 mo
    const out = resolveTurn(b, { rng: seq(0.95, 0.05, ...[6, 6, 6, 6].map((n) => face(n, 6))) });
    expect(out.bastion.gold).toBe(10000 + 240);
  });

  it('il Magazzino vende con il ricarico del livello e compra entro il limite', () => {
    let { b, id } = withSpecial('storehouse', 9);
    b = setTask(b, id, 'store-sell', { goods: 'Seta', value: '1000' });
    expect(resolveTurn(b).bastion.gold).toBe(10000 + 1200);
    b = setTask(b, id, 'store-buy', { goods: 'Spezie', value: '3000' });
    expect(planFor(b, b.rooms[0])).toMatchObject({ ok: false });
  });

  it('serve abbastanza oro, altrimenti l\'ordine non parte', () => {
    let { b, id } = withSpecial('menagerie', 17, 100);
    b = setTask(b, id, 'menagerie-creature', { creature: 'owlbear' });
    const out = resolveTurn(b);
    expect(out.results[0].highlight).toBe('bad');
    expect(out.bastion.defenders).toBe(0);
  });

  it('il Serraglio aggiunge creature che contano come difensori, fino a 4 grandi', () => {
    let { b, id } = withSpecial('menagerie');
    for (let i = 0; i < 4; i++) b = resolveTurn(setTask(b, id, 'menagerie-creature', { creature: 'lion' })).bastion;
    expect(b.defenders).toBe(4);
    expect(b.rooms[0].creatures).toHaveLength(4);
    b = setTask(b, id, 'menagerie-creature', { creature: 'jackal' });
    expect(planFor(b, b.rooms[0])).toMatchObject({ ok: false, reason: 'Il Serraglio è pieno' });
  });

  it('Osservatorio e Cerchio: il dado decide', () => {
    let { b, id } = withSpecial('observatory');
    b = setTask(b, id, 'eldritch', { charm: 'heroism' });
    expect(resolveTurn(b, { rng: seq(face(3, 6)) }).bastion.boons[0].name).toBe('Amuleto dell\'eroismo');
    expect(resolveTurn(b, { rng: seq(face(4, 6)) }).bastion.boons).toHaveLength(0);
    let c = withSpecial('teleportation-circle');
    const caster = resolveTurn(setTask(c.b, c.id, 'invite-caster'), { rng: seq(face(2, 6)) }).bastion.boons[0];
    expect(caster).toMatchObject({ kind: 'spellcaster', endsOnAttack: true });
    expect(caster.untilDay).toBe(1 + 7 + 14);
  });

  it('i benefici a tempo scadono', () => {
    let { b, id } = withSpecial('training-area');
    b = setSetup(b, id, 'trainer', 'weapon');
    b = resolveTurn(setTask(b, id, 'training')).bastion;
    expect(b.boons[0]).toMatchObject({ name: 'Esperto di armi', untilDay: 15 });
    b = resolveTurn({ ...b, rooms: b.rooms.map((r) => ({ ...r, order: null })) }).bastion;
    expect(b.boons).toHaveLength(0);
  });

  it('il Teatro prova 14 giorni e poi dà il dado del livello', () => {
    let { b, id } = withSpecial('theater', 13);
    b = setTask(b, id, 'theater-show');
    b = resolveTurn(b).bastion;
    expect(b.rooms[0].project?.daysDone).toBe(7);
    b = resolveTurn(b).bastion;
    expect(b.boons[0].name).toBe('Dado del teatro (d8)');
  });

  it('Sala della guerra: luogotenenti tolgono dadi all\'attacco, l\'esercito va sfamato', () => {
    let { b, id } = withSpecial('war-room', 17, 1000);
    expect(lieutenantCount(b)).toBe(2);
    expect(rollAttack(b, seq(0.5)).dice).toHaveLength(4);
    b = setTask(b, id, 'soldiers', { lts: '2', mounted: 'no' });
    b = resolveTurn(b).bastion;
    expect(b.rooms[0].army).toEqual({ guards: 200, mounted: false });
    // 200 mo al giorno per 7 giorni: con 1000 mo non basta, l'esercito si scioglie.
    const out = resolveTurn(b);
    expect(out.bastion.rooms[0].army).toBeUndefined();
    expect(out.results.some((r) => r.title === 'L\'esercito si scioglie')).toBe(true);
  });

  it('la gilda dei muratori chiude le mura', () => {
    let { b, id } = withSpecial('guildhall');
    b = setSetup(b, id, 'guild', 'masons');
    b = setTask(b, id, 'guild-assignment', { squares: '5', closes: 'yes' });
    expect(resolveTurn(b).bastion.wallsComplete).toBe(true);
  });
});

describe('eventi rimasti', () => {
  it('Visitatori, Rifugiati e Ospite in fuga portano 1d6 × 100 mo', () => {
    const b = sampleBastion();
    expect(applyEvent(b, rollEvent(b, seq(0.01, face(4, 6)), 65)).gold).toBe(b.gold + 400);
    const ref = applyEvent(b, rollEvent(b, seq(face(2, 4), face(3, 4), face(5, 6)), 85));
    expect(ref.gold).toBe(b.gold + 500);
    expect(ref.boons[0]).toMatchObject({ kind: 'refugees', name: '5 rifugiati', endsOnAttack: true });
    expect(applyEvent(b, rollEvent(b, seq(face(2, 4), face(1, 6)), 74)).gold).toBe(b.gold + 100);
  });

  it('il mercenario è un difensore in più, il mostro ospite evita le perdite', () => {
    let b = applyEvent(sampleBastion(), rollEvent(sampleBastion(), seq(face(3, 4)), 74));
    expect(b.defenders).toBe(9);
    b = applyEvent(b, rollEvent(b, seq(face(4, 4)), 74));
    const atk = rollEvent(b, seq(0.01), 53);
    expect(atk.attack).toMatchObject({ guardian: true, lost: 0 });
    b = applyEvent(b, atk);
    expect(b.defenders).toBe(9);
    expect(b.boons.some((x) => x.kind === 'guardian')).toBe(false);
    b = dismissBoon(b, b.boons.find((x) => x.kind === 'mercenary')!.id);
    expect(b.defenders).toBe(8);
  });

  it('l\'attacco fa andare via rifugiati e incantatori', () => {
    let b = sampleBastion();
    b = applyEvent(b, rollEvent(b, seq(0.3), 85));
    b = applyEvent(b, rollEvent(b, seq(0.9), 53));
    expect(b.boons).toHaveLength(0);
  });

  it('Richiesta d\'aiuto: con 10 o più ricompensa piena, altrimenti metà e un difensore perso', () => {
    const b = sampleBastion();
    const ev = rollEvent(b, seq(face(4, 6)), 95);
    expect(applyEvent(b, ev, { send: 2 }, seq(face(5, 6), face(6, 6))).gold).toBe(b.gold + 400);
    const bad = applyEvent(b, ev, { send: 2 }, seq(face(1, 6), face(2, 6)));
    expect([bad.gold, bad.defenders]).toEqual([b.gold + 200, 7]);
    expect(applyEvent(b, ev, { send: 0 }).gold).toBe(b.gold);
  });

  it('Occasione straordinaria: si paga 500 mo e il nuovo tiro non ripete l\'occasione', () => {
    const b = sampleBastion();
    const ev = rollEvent(b, seq(0.5), 60);
    expect(applyEvent(b, ev, { pay: true }).gold).toBe(b.gold - 500);
    expect(applyEvent(b, ev, { pay: false }).gold).toBe(b.gold);
    // primo tiro 60 (occasione) scartato, poi 07
    const again = rollEvent(b, seq(0.6, 0.05, 0.05, 0.75), undefined, 'extraordinary-opportunity');
    expect(again.event.id).not.toBe('extraordinary-opportunity');
  });

  it('Tesoro e Scoperta magica finiscono nel Forziere', () => {
    const b = sampleBastion();
    const t = rollEvent(b, seq(0.9, 0.5), 99);
    expect(t.treasure?.label).toBe('Oggetto magico non comune');
    expect(stashQty(applyEvent(b, t), 'Oggetto magico non comune')).toBe(1);
    expect(stashQty(applyEvent(b, rollEvent(b, seq(0.5), 81)), 'Pozione o pergamena non comune')).toBe(1);
  });

  it('la Pace interiore si consuma al primo evento', () => {
    let b: Bastion = { ...sampleBastion(), boons: [{ id: 'm', kind: 'meditation', name: 'Pace interiore', detail: '' }] };
    b = applyEvent(b, rollEvent(b, seq(0.1), 10));
    expect(b.boons).toHaveLength(0);
  });

  it('il Forziere si svuota pezzo per pezzo', () => {
    let b = sampleBastion();
    const id = b.stash[0].id;
    b = takeFromStash(b, id);
    expect(b.stash[0].qty).toBe(1);
    b = takeFromStash(b, id);
    expect(b.stash).toHaveLength(0);
  });
});

describe('incuria', () => {
  it('tanti turni senza ordini quanti il livello e i gregari se ne vanno', () => {
    let b: Bastion = { ...sampleBastion(), level: 5 };
    b = { ...b, rooms: b.rooms.map((r) => ({ ...r, order: null, task: undefined })) };
    for (let i = 0; i < 4; i++) b = resolveTurn(b).bastion;
    expect([b.idleTurns, b.abandoned]).toEqual([4, undefined]);
    const out = resolveTurn(b);
    expect(out.bastion.abandoned).toBe(true);
    expect(out.bastion.rooms.every((r) => r.hirelings.length === 0)).toBe(true);
    expect(canOrder(out.bastion, room(out.bastion, 'barrack').id, 'recruit').ok).toBe(false);
  });

  it('Mantenere conta come ordine', () => {
    let b: Bastion = { ...sampleBastion(), idleTurns: 3 };
    b = { ...b, rooms: b.rooms.map((r) => ({ ...r, order: null })) };
    expect(resolveTurn(b, { maintain: true }).bastion.idleTurns).toBe(0);
  });
});

describe('salvataggi', () => {
  it('converte la versione 1 (Mantenere per stanza, gregari come testo) nella 4', () => {
    const old = {
      ...sampleBastion(),
      version: 1,
      wallsComplete: undefined,
      stash: undefined,
      boons: undefined,
      idleTurns: undefined,
      rooms: [{ ...sampleBastion().rooms[2], order: 'maintain', hirelings: ['Ilda'] }],
    };
    const b = migrate(old)!;
    expect(b.version).toBe(4);
    expect(b.stash).toEqual([]);
    expect(b.boons).toEqual([]);
    expect(b.idleTurns).toBe(0);
    expect(b.wallsComplete).toBe(false);
    expect(b.rooms[0].order).toBeNull();
    expect(b.rooms[0].hirelings[0]).toMatchObject({ name: 'Ilda', species: 'Umano' });
    expect(b.rooms[0].hirelings[0].id).toBeTruthy();
  });
});
