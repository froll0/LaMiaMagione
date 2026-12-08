import { getFacility } from '../data/facilities';
import { generateNpc, QUIRKS, roleFor, SPECIES, TRAITS } from '../data/npc';
import type { Hireling, Room } from '../model/types';
import { HirelingToken } from './HirelingToken';
import { Icon } from './Icon';

interface Props {
  room: Room;
  hireling: Hireling;
  onChange: (patch: Partial<Omit<Hireling, 'id'>>) => void;
  onClose: () => void;
}

export function HirelingEditor({ room, hireling, onChange, onClose }: Props) {
  const f = getFacility(room.facilityId);
  return (
    <div className="panel panel--pad">
      <button type="button" className="icon-btn panel__close" onClick={onClose} aria-label="Chiudi">
        <Icon name="close" size={20} />
      </button>
      <div className="row">
        <HirelingToken hireling={hireling} size={88} />
        <div>
          <h1 className="panel__title panel__title--sm">{hireling.name || 'Senza nome'}</h1>
          <p className="muted">
            {roleFor(f.id)} · {f.name}
          </p>
          {hireling.away && (
            <p className="bad small">{hireling.away === 'arrested' ? 'Arrestato' : 'Andato via'}: arriverà un sostituto a fine turno</p>
          )}
        </div>
      </div>

      <div className="row wrap">
        <button type="button" className="btn btn--ghost" onClick={() => onChange(generateNpc())}>
          <Icon name="dice" size={18} /> Genera tutto
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => onChange({ name: generateNpc().name })}>
          <Icon name="dice" size={18} /> Solo il nome
        </button>
      </div>

      <label>
        Nome
        <input value={hireling.name} onChange={(e) => onChange({ name: e.target.value })} />
      </label>
      <label>
        Specie
        <select value={hireling.species} onChange={(e) => onChange({ species: e.target.value })}>
          {SPECIES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        Carattere
        <input list="traits" value={hireling.trait} onChange={(e) => onChange({ trait: e.target.value })} placeholder="es. Brontolone ma leale" />
      </label>
      <label>
        Stranezza
        <input list="quirks" value={hireling.quirk} onChange={(e) => onChange({ quirk: e.target.value })} placeholder="es. fischietta sempre" />
      </label>
      <label>
        Note
        <textarea rows={4} value={hireling.notes} onChange={(e) => onChange({ notes: e.target.value })} placeholder="Storia, legami, cosa ha visto…" />
      </label>

      <datalist id="traits">
        {TRAITS.map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
      <datalist id="quirks">
        {QUIRKS.map((q) => (
          <option key={q} value={q} />
        ))}
      </datalist>
    </div>
  );
}
