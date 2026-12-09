import { defaultParams, planFor, tasksFor, type ParamDef } from '../model/tasks';
import type { Bastion, Room } from '../model/types';
import { Icon } from './Icon';

interface Props {
  bastion: Bastion;
  room: Room;
  onTask: (taskId: string, params?: Record<string, string>) => void;
}

/** Scelta della variante dell'ordine (cosa fabbricare, cosa raccogliere…) con anteprima di costi e tempi. */
export function TaskPicker({ bastion, room, onTask }: Props) {
  const options = tasksFor(room.facilityId, room.order);
  if (options.length === 0) return null;
  const current = options.find((t) => t.id === room.task?.id);
  const params = current ? { ...defaultParams(current, bastion, room), ...room.task?.params } : {};
  const defs = current?.params?.(bastion, room) ?? [];
  const plan = planFor(bastion, room);

  return (
    <div className="task">
      {options.length > 1 && (
        <div className="task__options" role="radiogroup" aria-label="Cosa fanno i gregari">
          {options.map((t) => {
            const locked = t.minLevel !== undefined && bastion.level < t.minLevel;
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={t.id === current?.id}
                className={`task__opt ${t.id === current?.id ? 'task__opt--on' : ''}`}
                onClick={() => onTask(t.id)}
                disabled={locked}
              >
                <b>{t.name}</b>
                <small>{locked ? `Dal livello ${t.minLevel}` : t.hint}</small>
              </button>
            );
          })}
        </div>
      )}
      {current && options.length === 1 && <p className="muted small">{current.hint}</p>}

      {defs.length > 0 && (
        <div className="task__params">
          {defs.map((d) => (
            <Param key={d.key} def={d} value={params[d.key] ?? ''} onChange={(v) => onTask(current!.id, { [d.key]: v })} />
          ))}
        </div>
      )}

      {plan && (
        <div className={`task__plan ${plan.ok ? '' : 'task__plan--bad'}`}>
          {plan.ok ? (
            <>
              <span className="row tight">
                <Icon name="clock" size={18} />
                {plan.plan.days} {plan.plan.days === 1 ? 'giorno' : 'giorni'}
                {plan.plan.days > 7 && <small className="muted"> · {Math.ceil(plan.plan.days / 7)} turni</small>}
              </span>
              <span className="row tight">
                <span className="coin coin--sm" />
                {plan.plan.cost ? `${plan.plan.cost.toLocaleString('it-IT')} mo` : 'Gratis'}
              </span>
              {current?.once && <small className="muted">Si esegue una volta, poi l'ordine si azzera</small>}
            </>
          ) : (
            <span className="row tight">
              <Icon name="lock" size={18} /> {plan.reason}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function Param({ def, value, onChange }: { def: ParamDef; value: string; onChange: (v: string) => void }) {
  if (def.type === 'select') {
    return (
      <label>
        {def.label}
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          {def.options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
    );
  }
  if (def.type === 'number') {
    return (
      <label>
        {def.label}
        <span className="row tight">
          <input type="number" min={def.min} max={def.max} step={def.step ?? 1} value={value} onChange={(e) => onChange(e.target.value)} />
          {def.suffix && <span className="muted">{def.suffix}</span>}
        </span>
      </label>
    );
  }
  return (
    <label>
      {def.label}
      <input value={value} placeholder={def.placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
