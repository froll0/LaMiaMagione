import { useState, type CSSProperties } from 'react';
import { getFacility } from '../data/facilities';
import { ORDERS } from '../data/orders';
import { SIZES } from '../data/sizes';
import { isUnderConstruction } from '../model/bastion';
import type { OrderId, Room } from '../model/types';
import { Art } from './Art';
import { Icon } from './Icon';

const ORDER_LIST: OrderId[] = ['craft', 'empower', 'harvest', 'recruit', 'research', 'trade', 'maintain'];

interface Props {
  room: Room;
  onOrder: (order: OrderId) => void;
  onProject: (label: string, days: number) => void;
  onRemove: () => void;
  onClose: () => void;
}

export function RoomPanel({ room, onOrder, onProject, onRemove, onClose }: Props) {
  const f = getFacility(room.facilityId);
  const size = SIZES[room.size];
  const building = isUnderConstruction(room);
  const [label, setLabel] = useState('');
  const [days, setDays] = useState(7);
  const available = ORDER_LIST.filter((o) => o === 'maintain' || f.orders.includes(o));

  return (
    <div className="panel">
      <Art id={f.id} icon={f.icon} className="panel__art" />
      <button type="button" className="icon-btn panel__close" onClick={onClose} aria-label="Chiudi">
        <Icon name="close" size={20} />
      </button>
      <div className="panel__body">
        <div>
          <h1 className="panel__title">{f.name}</h1>
          <p className="muted">
            {f.kind === 'special' ? `Speciale · livello ${f.level}` : 'Struttura di base'} · {size.name} · {size.squares} quadretti
          </p>
          <p className="panel__blurb">{f.blurb}</p>
        </div>

        {building && (
          <div className="card row">
            <Icon name="hammer" size={32} />
            <div>
              <b className="cinzel">In costruzione</b>
              <div className="muted">Pronta tra {room.buildDaysLeft} giorni</div>
            </div>
          </div>
        )}

        {room.hirelings.length > 0 && (
          <div className="hirelings">
            {room.hirelings.map((h) => (
              <div key={h} className="hireling">
                <span className="hireling__avatar">{h.charAt(0)}</span>
                <span>{h}</span>
              </div>
            ))}
          </div>
        )}

        {f.kind === 'special' && !building && (
          <div>
            <p className="overline">Ordine del turno</p>
            <div className="orders" role="radiogroup" aria-label={`Ordine per ${f.name}`}>
              {available.map((o) => (
                <button
                  key={o}
                  type="button"
                  role="radio"
                  aria-checked={room.order === o}
                  className={`order ${room.order === o ? 'order--on' : ''}`}
                  onClick={() => onOrder(o)}
                >
                  <Icon name={ORDERS[o].icon} size={26} />
                  {ORDERS[o].name}
                </button>
              ))}
            </div>
          </div>
        )}

        {f.kind === 'special' && !building && room.order === 'craft' && (
          room.project ? (
            <div className="card row">
              <span className="ring ring--lg" style={{ '--p': room.project.daysDone / room.project.daysTotal } as CSSProperties}>
                <span>
                  <b>
                    {room.project.daysDone}/{room.project.daysTotal}
                  </b>
                  <small>giorni</small>
                </span>
              </span>
              <div>
                <b className="cinzel">{room.project.label}</b>
                <div className="muted">In lavorazione</div>
              </div>
            </div>
          ) : (
            <form
              className="card project-form"
              onSubmit={(e) => {
                e.preventDefault();
                if (label.trim()) onProject(label.trim(), days);
              }}
            >
              <label>
                Cosa fabbricare
                <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="es. Pozione di guarigione" />
              </label>
              <label>
                Giorni
                <input type="number" min={1} value={days} onChange={(e) => setDays(Math.max(1, Number(e.target.value)))} />
              </label>
              <button type="submit" className="btn btn--ghost">Avvia</button>
            </form>
          )
        )}

        <button type="button" className="btn btn--danger" onClick={onRemove}>
          <Icon name="trash" size={18} /> Demolisci
        </button>
      </div>
    </div>
  );
}
