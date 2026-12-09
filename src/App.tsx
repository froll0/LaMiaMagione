import { useState } from 'react';
import { getFacility } from './data/facilities';
import { TURN_DAYS } from './data/orders';
import {
  addRoom,
  applyEvent,
  defenderCapacity,
  enlargeRoom,
  removeRoom,
  resolveTurn,
  rollEvent,
  sampleBastion,
  updateHireling,
  setOrder,
  setTask,
  setSetup,
  cancelProject,
  dismissArmy,
  releaseCreature,
  takeFromStash,
  addToStash,
  dismissBoon,
  type BastionEvent,
} from './model/bastion';
import type { Bastion, TurnResult } from './model/types';
import { BastionMap, type BuildIntent } from './components/BastionMap';
import { BuildPanel } from './components/BuildPanel';
import { HirelingEditor } from './components/HirelingEditor';
import { StaffView, type HirelingRef } from './components/StaffView';
import { StashView } from './components/StashView';
import { EventScreen } from './components/EventScreen';
import { Icon } from './components/Icon';
import { Overview } from './components/Overview';
import { RoomPanel } from './components/RoomPanel';
import { TurnResults } from './components/TurnResults';
import { useBastion } from './useBastion';

type Mode = 'map' | 'build' | 'staff' | 'stash';
type Overlay =
  | { kind: 'results'; results: TurnResult[]; eventDue: boolean }
  | { kind: 'event'; event: BastionEvent; alt?: BastionEvent }
  | null;

/** Tira un evento; con la Pace interiore tira anche un secondo risultato tra cui scegliere. */
function newEvent(b: Bastion, exclude?: string): Overlay {
  const event = rollEvent(b, undefined, undefined, exclude);
  const alt = b.boons.some((x) => x.kind === 'meditation') ? rollEvent(b, undefined, undefined, exclude) : undefined;
  return { kind: 'event', event, alt };
}

export default function App() {
  const [bastion, setBastion] = useBastion();
  const [mode, setMode] = useState<Mode>('map');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [intent, setIntent] = useState<BuildIntent | null>(null);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [maintain, setMaintain] = useState(false);
  const [hirelingRef, setHirelingRef] = useState<HirelingRef | null>(null);

  const selected = bastion.rooms.find((r) => r.id === selectedId) ?? null;
  const editRoom = hirelingRef ? bastion.rooms.find((r) => r.id === hirelingRef.roomId) : undefined;
  const editHireling = editRoom?.hirelings.find((h) => h.id === hirelingRef?.hirelingId);
  const lastEvent = bastion.log.find((e) => e.kind === 'event');

  function switchMode(next: Mode) {
    setMode(next);
    setIntent(null);
    setSelectedId(null);
    setHirelingRef(null);
  }

  function endTurn() {
    const outcome = resolveTurn(bastion, { maintain });
    setBastion(outcome.bastion);
    setMaintain(false);
    setOverlay({ kind: 'results', results: outcome.results, eventDue: outcome.eventDue });
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img className="brand__logo" src="./logo.webp" alt="" width={44} height={44} />
          <div>
            <div className="brand__name">{bastion.name}</div>
            <div className="muted small">
              Bastione di livello {bastion.level} · Turno {bastion.turn}
            </div>
          </div>
        </div>
        <div className="hud">
          <span className="chip">
            <span className="coin" />
            <b>{bastion.gold.toLocaleString('it-IT')}</b>
            <span className="muted">mo</span>
          </span>
          <span className="chip">
            <Icon name="shield" size={22} className="ember" />
            <b>{bastion.defenders}</b>
            <span className="muted">/ {defenderCapacity(bastion)} difensori</span>
          </span>
          <span className="chip">
            <Icon name="people" size={22} className="teal" />
            <b>{bastion.rooms.reduce((n, r) => n + r.hirelings.length, 0)}</b>
            <span className="muted">gregari</span>
          </span>
          {(bastion.idleTurns > 0 || bastion.abandoned) && (
            <span className="chip chip--warn" title="Turni consecutivi senza ordini: al livello del personaggio i gregari se ne vanno">
              <Icon name="lock" size={20} className="ember" />
              <b>{bastion.abandoned ? 'Abbandonata' : `${bastion.idleTurns}/${bastion.level}`}</b>
              {!bastion.abandoned && <span className="muted">turni senza ordini</span>}
            </span>
          )}
          <span className="chip">
            <Icon name="clock" size={22} className="lilac" />
            <b>Giorno {bastion.day}</b>
          </span>
        </div>
      </header>

      <nav className="sidenav" aria-label="Modalità">
        <button type="button" className={mode === 'map' ? 'nav nav--on' : 'nav'} onClick={() => switchMode('map')} aria-label="Mappa" title="Mappa">
          <Icon name="map" />
        </button>
        <button type="button" className={mode === 'build' ? 'nav nav--on' : 'nav'} onClick={() => switchMode('build')} aria-label="Costruisci" title="Costruisci">
          <Icon name="build" />
        </button>
        <button type="button" className={mode === 'staff' ? 'nav nav--on' : 'nav'} onClick={() => switchMode('staff')} aria-label="Gregari" title="Gregari">
          <Icon name="people" />
        </button>
        <button type="button" className={mode === 'stash' ? 'nav nav--on' : 'nav'} onClick={() => switchMode('stash')} aria-label="Forziere" title="Forziere">
          <Icon name="gem" />
          {bastion.stash.length + bastion.boons.length > 0 && <span className="nav__badge">{bastion.stash.length + bastion.boons.length}</span>}
        </button>
        <button
          type="button"
          className="nav"
          onClick={() => setOverlay(newEvent(bastion))}
          aria-label="Tira un evento"
          title="Tira un evento"
        >
          <Icon name="dice" />
        </button>
      </nav>

      <main className="stage">
        {mode === 'staff' ? (
          <StaffView bastion={bastion} selected={hirelingRef} onSelect={setHirelingRef} />
        ) : mode === 'stash' ? (
          <StashView
            bastion={bastion}
            onTake={(id, qty) => setBastion(takeFromStash(bastion, id, qty))}
            onAdd={(name, qty) => setBastion(addToStash(bastion, name, qty))}
            onDismissBoon={(id) => setBastion(dismissBoon(bastion, id))}
          />
        ) : (
        <BastionMap
          bastion={bastion}
          selectedId={selectedId}
          onSelect={(id) => {
            setSelectedId(id);
            setHirelingRef(null);
          }}
          build={mode === 'build' ? intent : null}
          onPlace={(x, y) => {
            if (!intent) return;
            setBastion(addRoom(bastion, intent.facilityId, intent.size, x, y));
            setIntent(null);
          }}
        />
        )}
        <div className="stage__bar">
          {mode === 'build' ? (
            <div className="ticker">
              {intent ? (
                <>
                  <b className="cinzel">{getFacility(intent.facilityId).name}</b>
                  <span className="muted">Clicca su uno spazio libero della mappa</span>
                  <button type="button" className="btn btn--ghost" onClick={() => setIntent(null)}>
                    Annulla
                  </button>
                </>
              ) : (
                <span className="muted">Scegli una stanza dal catalogo</span>
              )}
            </div>
          ) : (
            <div className="ticker">
              {lastEvent ? (
                <>
                  <span className="ticker__badge">{lastEvent.roll ?? '•'}</span>
                  <span>
                    {lastEvent.title}
                    {lastEvent.detail && <span className="muted"> · {lastEvent.detail}</span>}
                  </span>
                </>
              ) : (
                <span className="muted">Dai gli ordini alle stanze, poi concludi il turno.</span>
              )}
            </div>
          )}
          <label className={`switch ${maintain ? 'switch--on' : ''}`} title="Tutta la magione su Mantenere: nessun ordine, si tira un evento">
            <input type="checkbox" checked={maintain} onChange={(e) => setMaintain(e.target.checked)} />
            <span className="switch__track" aria-hidden="true" />
            <span>
              <b>Mantenere</b>
              <small>tutta la magione</small>
            </span>
          </label>
          <button type="button" className="btn btn--gold btn--big" onClick={endTurn}>
            Fine turno · {TURN_DAYS} giorni <Icon name="arrow" size={20} strokeWidth={2.4} />
          </button>
        </div>
      </main>

      <aside className="side">
        {editRoom && editHireling ? (
          <HirelingEditor
            key={editHireling.id}
            room={editRoom}
            hireling={editHireling}
            onChange={(patch) => setBastion(updateHireling(bastion, editRoom.id, editHireling.id, patch))}
            onClose={() => setHirelingRef(null)}
          />
        ) : mode === 'build' ? (
          <BuildPanel bastion={bastion} intent={intent} onPick={setIntent} />
        ) : selected ? (
          <RoomPanel
            key={selected.id}
            bastion={bastion}
            room={selected}
            maintain={maintain}
            onEnlarge={() => setBastion(enlargeRoom(bastion, selected.id))}
            onOrder={(o) => setBastion(setOrder(bastion, selected.id, o))}
            onTask={(taskId, params) => setBastion(setTask(bastion, selected.id, taskId, params))}
            onSetup={(key, value) => setBastion(setSetup(bastion, selected.id, key, value))}
            onCancelProject={() => setBastion(cancelProject(bastion, selected.id))}
            onDismissArmy={() => setBastion(dismissArmy(bastion, selected.id))}
            onReleaseCreature={(i) => setBastion(releaseCreature(bastion, selected.id, i))}
            onRemove={() => {
              if (confirm(`Demolire ${getFacility(selected.facilityId).name}?`)) {
                setBastion(removeRoom(bastion, selected.id));
                setSelectedId(null);
              }
            }}
            onHireling={(hirelingId) => setHirelingRef({ roomId: selected.id, hirelingId })}
            onClose={() => setSelectedId(null)}
          />
        ) : (
          <Overview
            bastion={bastion}
            onRename={(name) => setBastion({ ...bastion, name })}
            onLevel={(level) => setBastion({ ...bastion, level })}
            onWalls={(wallsComplete) => setBastion({ ...bastion, wallsComplete })}
            onDefenders={(defenders) => setBastion({ ...bastion, defenders })}
            onReset={() => {
              setBastion(sampleBastion());
              setSelectedId(null);
            }}
          />
        )}
      </aside>

      {overlay?.kind === 'results' && (
        <TurnResults
          bastion={bastion}
          results={overlay.results}
          eventDue={overlay.eventDue}
          onEvent={() => setOverlay(newEvent(bastion))}
          onClose={() => setOverlay(null)}
        />
      )}
      {overlay?.kind === 'event' && (
        <EventScreen
          key={`${overlay.event.roll}-${overlay.event.event.id}-${overlay.alt?.roll ?? ''}`}
          bastion={bastion}
          event={overlay.event}
          alternative={overlay.alt}
          onSwap={() => overlay.alt && setOverlay({ kind: 'event', event: overlay.alt, alt: overlay.event })}
          onReroll={(forced) => setOverlay(forced ? { kind: 'event', event: rollEvent(bastion, undefined, forced) } : newEvent(bastion))}
          onConfirm={(choice) => {
            const next = applyEvent(bastion, overlay.event, choice);
            setBastion(next);
            // Occasione colta: la magione attira attenzione e si tira un altro evento.
            const again = overlay.event.event.id === 'extraordinary-opportunity' && choice?.pay && next.gold !== bastion.gold;
            setOverlay(again ? newEvent(next, 'extraordinary-opportunity') : null);
          }}
        />
      )}
    </div>
  );
}
