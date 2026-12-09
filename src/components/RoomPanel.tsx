import type { CSSProperties } from 'react';
import { getFacility } from '../data/facilities';
import { ORDERS } from '../data/orders';
import { SIZES } from '../data/sizes';
import { armoryStockCost, canEnlarge, canOrder, isShutDown, isUnderConstruction } from '../model/bastion';
import { armyUpkeepPerDay, menagerieUsed, SETUPS, setupValue } from '../model/tasks';
import type { Bastion, OrderId, Room } from '../model/types';
import { Art } from './Art';
import { HirelingToken } from './HirelingToken';
import { Icon } from './Icon';
import { TaskPicker } from './TaskPicker';

interface Props {
  bastion: Bastion;
  room: Room;
  maintain: boolean;
  onOrder: (order: OrderId | null) => void;
  onTask: (taskId: string, params?: Record<string, string>) => void;
  onSetup: (key: string, value: string) => void;
  onCancelProject: () => void;
  onDismissArmy: () => void;
  onReleaseCreature: (index: number) => void;
  onEnlarge: () => void;
  onRemove: () => void;
  onHireling: (hirelingId: string) => void;
  onClose: () => void;
}

export function RoomPanel({ bastion, room, maintain, onOrder, onTask, onSetup, onCancelProject, onDismissArmy, onReleaseCreature, onEnlarge, onRemove, onHireling, onClose }: Props) {
  const f = getFacility(room.facilityId);
  const size = SIZES[room.size];
  const building = isUnderConstruction(room);
  const closed = isShutDown(room);
  const enlarge = canEnlarge(bastion, room.id);
  const busy = (room.busyDays ?? 0) > 0;
  const canWork = f.kind === 'special' && !building && !closed && !busy && !bastion.abandoned;
  const setups = (SETUPS[f.id] ?? []).filter((d) => !d.vastOnly || room.size === 'vast');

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
          {f.prerequisite && <p className="muted small">Requisito: {f.prerequisite}</p>}
        </div>

        {building && (
          <div className="card row">
            <Icon name="hammer" size={32} />
            <div>
              <b className="cinzel">{room.enlargingTo ? `Ampliamento a ${SIZES[room.enlargingTo].name}` : 'In costruzione'}</b>
              <div className="muted">Pronta tra {room.buildDaysLeft} giorni</div>
            </div>
          </div>
        )}

        {closed && (
          <div className="card card--bad row">
            <Icon name="lock" size={28} />
            <div>
              <b className="cinzel">Chiusa per un turno</b>
              <div className="muted">Torna operativa dal turno successivo, senza costi</div>
            </div>
          </div>
        )}

        {busy && (
          <div className="card row">
            <Icon name="hammer" size={30} />
            <div>
              <b className="cinzel">Lavori interni</b>
              <div className="muted">Niente ordini per altri {room.busyDays} giorni</div>
            </div>
          </div>
        )}

        {room.hirelings.length > 0 && (
          <div className="hirelings">
            {room.hirelings.map((h) => (
              <button
                key={h.id}
                type="button"
                className={`hireling ${h.away ? 'hireling--away' : ''}`}
                onClick={() => onHireling(h.id)}
                title={h.away ? (h.away === 'arrested' ? 'Arrestato' : 'Andato via') : 'Apri la scheda'}
              >
                <HirelingToken hireling={h} size={30} />
                <span>{h.name}</span>
              </button>
            ))}
          </div>
        )}

        {canWork && (
          <div>
            <p className="overline">Ordine del turno</p>
            {maintain && <p className="muted small">La magione è su Mantenere: questo turno nessun ordine verrà eseguito.</p>}
            <div className="orders" role="radiogroup" aria-label={`Ordine per ${f.name}`}>
              {f.orders.map((o) => {
                const check = canOrder(bastion, room.id, o);
                return (
                  <button
                    key={o}
                    type="button"
                    role="radio"
                    aria-checked={room.order === o}
                    className={`order ${room.order === o ? 'order--on' : ''}`}
                    onClick={() => onOrder(o)}
                    disabled={!check.ok || maintain}
                    title={check.ok ? undefined : check.reason}
                  >
                    <Icon name={ORDERS[o].icon} size={26} />
                    {ORDERS[o].name}
                    {!check.ok && <small>{check.reason}</small>}
                  </button>
                );
              })}
              <button
                type="button"
                role="radio"
                aria-checked={room.order === null}
                className={`order ${room.order === null ? 'order--on' : ''}`}
                onClick={() => onOrder(null)}
                disabled={maintain}
              >
                <Icon name="close" size={26} />
                Nessun ordine
              </button>
            </div>
          </div>
        )}

        {f.id === 'armory' && !building && (
          <div className="card row">
            <Icon name="swords" size={30} />
            <div>
              <b className="cinzel">{room.stocked ? 'Armeria rifornita' : 'Armeria vuota'}</b>
              <div className="muted">
                {room.stocked
                  ? 'Al prossimo attacco i difensori tirano d8 invece di d6'
                  : `Commerciare la rifornisce per ${armoryStockCost(bastion)} mo`}
              </div>
            </div>
          </div>
        )}

        {canWork && room.order && !maintain &&
          (room.project ? (
            <div className="card row">
              <span className="ring ring--lg" style={{ '--p': room.project.daysDone / room.project.daysTotal } as CSSProperties}>
                <span>
                  <b>
                    {room.project.daysDone}/{room.project.daysTotal}
                  </b>
                  <small>giorni</small>
                </span>
              </span>
              <div className="grow">
                <b className="cinzel">{room.project.label}</b>
                <div className="muted">In lavorazione: l'ordine va mantenuto finché non è finito</div>
              </div>
              <button type="button" className="icon-btn" onClick={() => confirm('Abbandonare il lavoro? L\'oro speso non torna.') && onCancelProject()} aria-label="Abbandona il lavoro" title="Abbandona il lavoro">
                <Icon name="trash" size={18} />
              </button>
            </div>
          ) : (
            <TaskPicker bastion={bastion} room={room} onTask={onTask} />
          ))}

        {setups.length > 0 && !building && (
          <div className="setup">
            <p className="overline">Impostazioni</p>
            {setups.map((d) => (
              <label key={d.key}>
                {d.label}
                {d.changeDays && <small className="muted"> · cambiarlo richiede {d.changeDays} giorni</small>}
                <select
                  value={setupValue(room, d.key)}
                  onChange={(e) => {
                    const had = room.setup?.[d.key] !== undefined;
                    if (!d.changeDays || !had || confirm(`Il cambio richiede ${d.changeDays} giorni senza ordini. Procedere?`)) onSetup(d.key, e.target.value);
                  }}
                  disabled={busy}
                >
                  {d.options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        )}

        {f.id === 'war-room' && !building && (
          <div className="card row">
            <Icon name="banner" size={30} />
            <div className="grow">
              <b className="cinzel">{room.lieutenants ?? 2} luogotenenti</b>
              <div className="muted">Ognuno toglie un dado quando la magione è attaccata</div>
              {room.army && (
                <div className="row wrap tight">
                  <span>
                    Esercito: <b>{room.army.guards}</b> guardie{room.army.mounted ? ' a cavallo' : ''} · {(armyUpkeepPerDay(room.army) * 7).toLocaleString('it-IT')} mo a turno
                  </span>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={onDismissArmy}>
                    Congeda
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {f.id === 'menagerie' && !building && (
          <div className="card">
            <b className="cinzel">Creature · {menagerieUsed(room)} / 4 posti grandi</b>
            {(room.creatures ?? []).length === 0 ? (
              <p className="muted small">Nessuna creatura: dai l'ordine Reclutare.</p>
            ) : (
              <div className="row wrap tight">
                {room.creatures!.map((c, i) => (
                  <button key={`${c}-${i}`} type="button" className="chip chip--btn" onClick={() => confirm(`Lasciare andare: ${c}?`) && onReleaseCreature(i)} title="Lascia andare">
                    <Icon name="paw" size={16} /> {c}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="row wrap">
          {(f.kind === 'basic' || f.enlargeTo) && !building && (
            <button type="button" className="btn btn--ghost" onClick={onEnlarge} disabled={!enlarge.ok} title={enlarge.ok ? undefined : enlarge.reason}>
              <Icon name="plus" size={18} />
              {enlarge.ok
                ? `Amplia a ${SIZES[enlarge.to].name} · ${enlarge.gold.toLocaleString('it-IT')} mo${enlarge.days ? ` · ${enlarge.days} g` : ''}`
                : `Amplia: ${enlarge.reason.toLowerCase()}`}
            </button>
          )}
          <button type="button" className="btn btn--danger" onClick={onRemove}>
            <Icon name="trash" size={18} /> Demolisci
          </button>
        </div>
      </div>
    </div>
  );
}
