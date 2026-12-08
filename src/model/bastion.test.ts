import { describe, expect, it } from 'vitest';
import { eventForRoll } from '../data/events';
import { specialSlotsForLevel } from '../data/facilities';
import {
  addRoom,
  applyEvent,
  canBuild,
  canPlace,
  defenderCapacity,
  resolveTurn,
  rollEvent,
  sampleBastion,
  setOrder,
} from './bastion';
import { rollD100 } from './dice';
import type { Bastion } from './types';

/** Rng che restituisce in sequenza i valori dati (ciclando). */
function seq(...values: number[]) {
  let i = 0;
  return () => values[i++ % values.length];
}

function empty(level = 9): Bastion {
  return { ...sampleBastion(), level, rooms: [], defenders: 0 };
}

describe('slot speciali', () => {
  it('seguono il livello del personaggio', () => {
    expect([4, 5, 9, 13, 17, 20].map(specialSlotsForLevel)).toEqual([0, 2, 4, 5, 6, 6]);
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
    const one = addRoom(b, 'smithy', 'roomy', 1, 1);
    const two = addRoom(one, 'garden', 'roomy', 6, 1);
    expect(two.gold).toBe(b.gold);
    expect(canBuild(two, 'library', 'roomy').ok).toBe(false);
  });

  it('le strutture di base costano oro e tempo', () => {
    const b = addRoom(empty(), 'kitchen', 'roomy', 1, 1);
    expect(b.gold).toBe(1240 - 1000);
    expect(b.rooms[0].buildDaysLeft).toBe(45);
    expect(canBuild({ ...b, gold: 100 }, 'kitchen', 'cramped').ok).toBe(false);
  });
});

describe('turno', () => {
  it('fa avanzare i progetti e recluta difensori fino alla capienza', () => {
    let b = sampleBastion();
    expect(defenderCapacity(b)).toBe(12);
    const first = resolveTurn(b);
    b = first.bastion;
    expect(b.turn).toBe(2);
    expect(b.day).toBe(8);
    expect(b.defenders).toBe(12);
    const smithy = b.rooms.find((r) => r.facilityId === 'smithy')!;
    expect(smithy.project?.daysDone).toBe(7);
    expect(first.eventDue).toBe(false);

    const second = resolveTurn(b);
    expect(second.bastion.defenders).toBe(12);
    expect(second.results.find((r) => r.facilityId === 'smithy')?.highlight).toBe('magic');
    expect(second.bastion.rooms.find((r) => r.facilityId === 'smithy')!.project).toBeUndefined();
  });

  it("chiede un evento quando tutte le speciali mantengono", () => {
    let b = sampleBastion();
    for (const r of b.rooms) b = setOrder(b, r.id, 'maintain');
    expect(resolveTurn(b).eventDue).toBe(true);
  });

  it('completa i cantieri', () => {
    let b = addRoom(empty(), 'parlor', 'cramped', 1, 1);
    for (let i = 0; i < 3; i++) b = resolveTurn(b).bastion;
    expect(b.rooms[0].buildDaysLeft).toBeUndefined();
  });

  it('rifiuta ordini non permessi', () => {
    const b = sampleBastion();
    const smithy = b.rooms.find((r) => r.facilityId === 'smithy')!;
    expect(() => setOrder(b, smithy.id, 'recruit')).toThrow();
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

  it("l'attacco toglie un difensore per ogni 1", () => {
    const b = sampleBastion();
    // d100 → 53 (attacco), poi 6d6: 1, 4, 1, 6, 3, 5
    const ev = rollEvent(b, seq(0.5, 0.3, 0, 0.5, 0, 0.9, 0.4, 0.7));
    expect(ev.event.id).toBe('attack');
    expect(ev.attack?.dice).toEqual([1, 4, 1, 6, 3, 5]);
    expect(applyEvent(b, ev).defenders).toBe(6);
  });
});
