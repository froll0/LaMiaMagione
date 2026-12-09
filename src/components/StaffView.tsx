import { getFacility } from '../data/facilities';
import { roleFor } from '../data/npc';
import { activeHirelings, defenderCapacity, specialRooms } from '../model/bastion';
import type { Bastion } from '../model/types';
import { Art } from './Art';
import { HirelingToken } from './HirelingToken';
import { Icon } from './Icon';

export interface HirelingRef {
  roomId: string;
  hirelingId: string;
}

interface Props {
  bastion: Bastion;
  selected: HirelingRef | null;
  onSelect: (ref: HirelingRef) => void;
}

const AWAY_LABEL = { arrested: 'Arrestato', left: 'Andato via' } as const;

export function StaffView({ bastion, selected, onSelect }: Props) {
  const rooms = specialRooms(bastion);
  const total = rooms.reduce((n, r) => n + r.hirelings.length, 0);
  const present = rooms.reduce((n, r) => n + activeHirelings(r).length, 0);
  const capacity = defenderCapacity(bastion);

  return (
    <div className="staff">
      <div className="staff__head">
        <div>
          <h1 className="staff__title">Gregari</h1>
          <p className="muted">
            {present} presenti su {total} · lo stipendio è coperto dalle strutture stesse
          </p>
        </div>
        <div className="staff__defenders" aria-label={`${bastion.defenders} difensori su ${capacity}`}>
          <Icon name="shield" size={28} className="ember" />
          <div>
            <b>{bastion.defenders}</b> / {capacity} difensori
            <div className="staff__pips">
              {Array.from({ length: Math.max(capacity, bastion.defenders) }, (_, i) => (
                <span key={i} className={i < bastion.defenders ? 'pip pip--on' : 'pip'} />
              ))}
            </div>
          </div>
        </div>
      </div>

      {rooms.length === 0 && <p className="muted">Nessuna struttura speciale: i gregari arrivano con loro.</p>}

      {rooms.map((room) => {
        const f = getFacility(room.facilityId);
        return (
          <section key={room.id} className="staff__group" aria-label={f.name}>
            <div className="staff__facility">
              <Art id={f.id} icon={f.icon} className="staff__thumb" />
              <div>
                <h2 className="cinzel">{f.name}</h2>
                <p className="muted small">
                  {roleFor(f.id)} · {room.hirelings.length} {room.hirelings.length === 1 ? 'gregario' : 'gregari'}
                </p>
              </div>
            </div>
            <div className="staff__cards">
              {room.hirelings.map((h) => {
                const on = selected?.hirelingId === h.id;
                return (
                  <button
                    key={h.id}
                    type="button"
                    className={`hcard ${on ? 'hcard--on' : ''} ${h.away ? 'hcard--away' : ''}`}
                    aria-pressed={on}
                    onClick={() => onSelect({ roomId: room.id, hirelingId: h.id })}
                  >
                    <HirelingToken hireling={h} size={56} />
                    <span className="hcard__text">
                      <b>{h.name}</b>
                      <small>
                        {h.species} · {roleFor(f.id)}
                      </small>
                      {h.trait && <span className="hcard__trait">{h.trait}</span>}
                      {h.quirk && <span className="muted small">…{h.quirk}</span>}
                      {h.away && <span className="hcard__badge">{AWAY_LABEL[h.away]} · sostituto a fine turno</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
