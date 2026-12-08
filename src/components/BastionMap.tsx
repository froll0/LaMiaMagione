import { useState, type CSSProperties, type PointerEvent } from 'react';
import { getFacility } from '../data/facilities';
import { canPlace, defenderCapacity, footprint, GRID_H, GRID_W, isShutDown, isUnderConstruction, sideOf } from '../model/bastion';
import type { Bastion, SizeId } from '../model/types';
import { HirelingToken } from './HirelingToken';
import { Icon } from './Icon';

export interface BuildIntent {
  facilityId: string;
  size: SizeId;
}

interface Props {
  bastion: Bastion;
  selectedId: string | null;
  onSelect: (roomId: string | null) => void;
  build: BuildIntent | null;
  onPlace: (x: number, y: number) => void;
}

/** Converte coordinate in quadretti in stile posizionale percentuale. */
function box(x: number, y: number, w: number, h: number): CSSProperties {
  return {
    left: `${(x / GRID_W) * 100}%`,
    top: `${(y / GRID_H) * 100}%`,
    width: `${(w / GRID_W) * 100}%`,
    height: `${(h / GRID_H) * 100}%`,
  };
}

export function BastionMap({ bastion, selectedId, onSelect, build, onPlace }: Props) {
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const side = build ? sideOf(build.size) : 0;

  function cellFromPointer(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * GRID_W;
    const cy = ((e.clientY - rect.top) / rect.height) * GRID_H;
    return { x: Math.round(cx - side / 2), y: Math.round(cy - side / 2) };
  }

  const check = build && hover ? canPlace(bastion, build.size, hover.x, hover.y) : null;
  const capacity = defenderCapacity(bastion);

  return (
    <div
      className={`map ${build ? 'map--build' : ''}`}
      onPointerMove={build ? (e) => setHover(cellFromPointer(e)) : undefined}
      onPointerLeave={() => setHover(null)}
      onClick={(e) => {
        if (!build) {
          if (e.target === e.currentTarget) onSelect(null);
          return;
        }
        const c = cellFromPointer(e as unknown as PointerEvent<HTMLDivElement>);
        if (canPlace(bastion, build.size, c.x, c.y).ok) onPlace(c.x, c.y);
      }}
    >
      <div className="wall" style={box(0.3, 0.3, GRID_W - 0.6, 0.4)} />
      <div className="wall" style={box(0.3, 0.3, 0.4, GRID_H - 0.6)} />
      <div className="wall" style={box(GRID_W - 0.7, 0.3, 0.4, GRID_H - 0.6)} />
      <div className="wall" style={box(0.3, GRID_H - 0.7, GRID_W / 2 - 1.8, 0.4)} />
      <div className="wall" style={box(GRID_W / 2 + 1.5, GRID_H - 0.7, GRID_W / 2 - 1.8, 0.4)} />
      <div className="gate" style={box(GRID_W / 2 - 1.5, GRID_H - 0.9, 3, 0.8)} />

      {bastion.rooms.map((room) => {
        const f = getFacility(room.facilityId);
        const s = footprint(room);
        const building = isUnderConstruction(room);
        const closed = isShutDown(room);
        const selected = room.id === selectedId;
        const progress = room.project ? room.project.daysDone / room.project.daysTotal : null;
        return (
          <button
            key={room.id}
            type="button"
            className={`room floor-${f.floor} ${selected ? 'room--selected' : ''} ${building ? 'room--building' : ''} ${f.kind === 'special' ? 'room--special' : ''} ${closed ? 'room--closed' : ''}`}
            style={box(room.x, room.y, s, s)}
            onClick={(e) => {
              e.stopPropagation();
              if (!build) onSelect(room.id);
            }}
            aria-pressed={selected}
            aria-label={`${f.name}${building ? ', in costruzione' : ''}${closed ? ', chiusa' : ''}`}
            tabIndex={build ? -1 : 0}
          >
            {room.hirelings.length > 0 && (
              <span className="room__tokens">
                {room.hirelings.slice(0, 4).map((h) => (
                  <HirelingToken key={h.id} hireling={h} size={22} className="token" />
                ))}
              </span>
            )}
            {progress !== null && (
              <span className="room__ring" style={{ '--p': progress } as CSSProperties}>
                <span>{room.project!.daysDone}</span>
              </span>
            )}
            {room.stocked && <span className="room__badge" title="Armeria rifornita">d8</span>}
            <Icon name={building ? 'hammer' : closed ? 'lock' : f.icon} className="room__icon" strokeWidth={1.5} />
            {s > 2 && <span className="room__label">{f.name}</span>}
            {building && <span className="room__days">{room.buildDaysLeft} g</span>}
          </button>
        );
      })}

      {build && hover && (
        <div className={`ghost ${check?.ok ? 'ghost--ok' : 'ghost--bad'}`} style={box(hover.x, hover.y, side, side)}>
          <Icon name={getFacility(build.facilityId).icon} className="room__icon" />
          {side > 2 && <span className="room__label">{getFacility(build.facilityId).name}</span>}
          <span className="ghost__hint">{check?.ok ? `${side} × ${side} · ci sta` : check?.reason}</span>
        </div>
      )}

      <div className="defenders" style={box(1, GRID_H - 0.95, GRID_W / 2 - 3, 0.8)} aria-label={`${bastion.defenders} difensori su ${capacity}`}>
        {Array.from({ length: Math.max(capacity, bastion.defenders) }, (_, i) => (
          <span key={i} className={i < bastion.defenders ? 'pip pip--on' : 'pip'} />
        ))}
      </div>
    </div>
  );
}
