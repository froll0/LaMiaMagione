import { useState } from 'react';
import { EVENTS, formatRange } from '../data/events';
import { getFacility } from '../data/facilities';
import { findHireling, type BastionEvent, type EventChoice } from '../model/bastion';
import type { Bastion } from '../model/types';
import { Art } from './Art';
import { HirelingToken } from './HirelingToken';
import { Icon } from './Icon';

interface Props {
  bastion: Bastion;
  event: BastionEvent;
  onReroll: (forced?: number) => void;
  onConfirm: (choice?: EventChoice) => void;
}

function D10({ value, tone }: { value: string; tone: 'red' | 'bone' }) {
  return (
    <svg className={`d10 d10--${tone}`} viewBox="0 0 100 114" role="img" aria-label={`Dado: ${value}`}>
      <polygon points="50,2 96,40 82,96 50,112 18,96 4,40" className="d10__body" />
      <polygon points="50,2 70,62 50,74 30,62" className="d10__face" />
      <path d="M30 62L4 40M70 62L96 40M50 74V112M30 62L18 96M70 62L82 96" className="d10__edge" />
      <text x="50" y="57" textAnchor="middle" className="d10__num">
        {value}
      </text>
    </svg>
  );
}

export function EventScreen({ bastion, event, onReroll, onConfirm }: Props) {
  const [manual, setManual] = useState('');
  const isAttack = event.event.id === 'attack';
  const tensLabel = event.tens === 0 ? '00' : String(event.tens);
  const closedRoom = event.shutdownRoomId ? bastion.rooms.find((r) => r.id === event.shutdownRoomId) : undefined;
  const lost = event.event.id === 'lost-hirelings';
  const crim = event.criminal;
  const crimHireling = crim ? findHireling(bastion, crim.roomId, crim.hirelingId) : undefined;
  const crimRoom = crim ? bastion.rooms.find((r) => r.id === crim.roomId) : undefined;
  const lastStanding = crimRoom ? crimRoom.hirelings.filter((h) => !h.away).length <= 1 : false;

  return (
    <div className={`screen screen--event ${isAttack ? 'screen--danger' : ''}`} role="dialog" aria-modal="true" aria-labelledby="event-title">
      <div className="event">
        <section className="event__roll">
          <div className="event__dice">
            <D10 value={tensLabel} tone="red" />
            <D10 value={String(event.units)} tone="bone" />
          </div>
          <p className="event__number">{event.roll === 100 ? '00' : event.roll}</p>
          <h1 id="event-title" className="event__name" style={{ color: event.event.color }}>
            {event.event.name}
            {isAttack ? '!' : ''}
          </h1>
          <div className="row wrap center">
            <button type="button" className="btn btn--ghost" onClick={() => onReroll()}>
              Ritira il d100
            </button>
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                const n = Number(manual);
                if (n >= 1 && n <= 100) onReroll(n);
              }}
            >
              <input className="input-sm" type="number" min={1} max={100} value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Tiro del Master" aria-label="Tiro del Master (1-100)" />
              <button type="submit" className="btn btn--ghost">
                Usa
              </button>
            </form>
          </div>
        </section>

        <article className="event__card" style={{ borderColor: event.event.color }}>
          <Art key={event.event.id} id={`event-${event.event.id}`} icon={isAttack ? 'swords' : 'dice'} className="event__art" />
          <div className="event__body">
            <p className="overline">Evento · {formatRange(event.event)}</p>
            <h2 className="event__title">{event.event.name}</h2>
            <p>{event.event.summary}</p>
            {event.attack && (
              <>
                <p className="overline">
                  Tiro di difesa · {event.attack.dice.length}d{event.attack.sides}
                  {event.attack.wallsBonus && ' · mura: −2 dadi'}
                  {event.attack.armoryUsed && ' · armeria: d8'}
                </p>
                <div className="row wrap">
                  {event.attack.dice.map((d, i) => (
                    <span key={i} className={d === 1 ? 'die die--hit' : 'die'}>
                      {d}
                    </span>
                  ))}
                </div>
                <div className="card row">
                  <Icon name="shield" size={36} />
                  <div>
                    <b className="cinzel">{event.attack.lost === 0 ? 'Nessuna perdita' : `−${event.attack.lost} ${event.attack.lost === 1 ? 'difensore' : 'difensori'}`}</b>
                    <div className="muted">
                      Difensori: {bastion.defenders} → {bastion.defenders - event.attack.lost}
                    </div>
                  </div>
                </div>
              </>
            )}
            {closedRoom && (
              <div className="card card--bad row">
                <Icon name="lock" size={30} />
                <div>
                  <b className="cinzel">{getFacility(closedRoom.facilityId).name} chiusa</b>
                  <div className="muted">
                    {lost ? 'Se ne vanno tutti i gregari: ' : ''}non potrà essere usata nel prossimo turno
                    {lost ? ', poi arrivano i sostituti' : ''}
                  </div>
                  {lost && (
                    <div className="row wrap tokens-row">
                      {closedRoom.hirelings.map((h) => (
                        <span key={h.id} className="row tight">
                          <HirelingToken hireling={h} size={26} />
                          <small>{h.name}</small>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
            {crim && crimHireling && crimRoom ? (
              <>
                <div className="card row">
                  <HirelingToken hireling={crimHireling} size={52} />
                  <div>
                    <b className="cinzel">{crimHireling.name}</b>
                    <div className="muted">
                      {crimHireling.species} · {getFacility(crimRoom.facilityId).name}
                    </div>
                    {lastStanding && <div className="bad small">È l'ultimo gregario: se viene arrestato la struttura chiude per un turno</div>}
                  </div>
                </div>
                <div className="row wrap push-down">
                  <button
                    type="button"
                    className="btn btn--gold btn--big"
                    onClick={() => onConfirm('pay')}
                    disabled={bastion.gold < crim.bribe}
                    title={bastion.gold < crim.bribe ? 'Oro insufficiente' : undefined}
                  >
                    <span className="coin" /> Paga {crim.bribe} mo
                  </button>
                  <button type="button" className="btn btn--danger btn--big" onClick={() => onConfirm('arrest')}>
                    <Icon name="lock" size={20} /> Lascia arrestare
                  </button>
                </div>
              </>
            ) : (
              <button type="button" className="btn btn--gold btn--big push-down" onClick={() => onConfirm()}>
                Scrivi nella cronaca
              </button>
            )}
          </div>
        </article>
      </div>

      <section className="event-table" aria-label="Tabella degli eventi">
        <div className="event-table__bar">
          {EVENTS.map((e) => (
            <span key={e.id} style={{ flexGrow: e.max - e.min + 1, background: e.color }} />
          ))}
          <span className="event-table__marker" style={{ left: `${event.roll - 0.5}%` }} />
        </div>
        <div className="event-table__legend">
          {EVENTS.map((e) => (
            <span key={e.id} className={e.id === event.event.id ? 'legend legend--on' : 'legend'}>
              <span className="legend__dot" style={{ background: e.color }} />
              {formatRange(e)} {e.name}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
