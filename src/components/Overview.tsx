import type { Bastion } from '../model/types';
import { Icon } from './Icon';

interface Props {
  bastion: Bastion;
  onRename: (name: string) => void;
  onLevel: (level: number) => void;
  onWalls: (complete: boolean) => void;
  onDefenders: (n: number) => void;
  onReset: () => void;
}

const LOG_ICON = { order: 'anvil', event: 'dice', build: 'build', info: 'scroll' } as const;

export function Overview({ bastion, onRename, onLevel, onWalls, onDefenders, onReset }: Props) {
  return (
    <div className="panel panel--pad">
      {bastion.abandoned && (
        <div className="card card--bad row">
          <Icon name="lock" size={30} />
          <div>
            <b className="cinzel">La magione è abbandonata</b>
            <div className="muted">Troppi turni senza ordini: gregari e difensori se ne sono andati. Puoi ricominciare, magari tra le rovine.</div>
          </div>
        </div>
      )}
      <div className="field-row">
        <label className="grow">
          Nome della magione
          <input value={bastion.name} onChange={(e) => onRename(e.target.value)} />
        </label>
        <label>
          Livello
          <select value={bastion.level} onChange={(e) => onLevel(Number(e.target.value))}>
            {Array.from({ length: 16 }, (_, i) => i + 5).map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="field-row">
        <label>
          Difensori
          <input type="number" min={0} value={bastion.defenders} onChange={(e) => onDefenders(Math.max(0, Number(e.target.value)))} />
        </label>
        <label className="check grow">
          <input type="checkbox" checked={bastion.wallsComplete} onChange={(e) => onWalls(e.target.checked)} />
          <span>
            Mura difensive complete
            <small className="muted"> · 2 dadi in meno quando la magione è attaccata (250 mo e 10 giorni a quadretto)</small>
          </span>
        </label>
      </div>

      <p className="muted">
        Seleziona una stanza sulla mappa per darle un ordine. Ogni turno puoi dare ordini alle strutture speciali oppure mettere tutta la magione su
        Mantenere: solo in quel caso si tira un evento.
      </p>

      <div>
        <p className="overline">Cronaca</p>
        {bastion.log.length === 0 ? (
          <p className="muted">Ancora nessun evento. Concludi il primo turno!</p>
        ) : (
          <ol className="log">
            {bastion.log.slice(0, 30).map((e) => (
              <li key={e.id} className={`log__item log__item--${e.kind}`}>
                <span className="log__badge">{e.roll ?? <Icon name={LOG_ICON[e.kind]} size={18} />}</span>
                <span>
                  <b>{e.title}</b>
                  {e.detail && <span className="muted"> · {e.detail}</span>}
                  <br />
                  <small className="muted">
                    Turno {e.turn} · giorno {e.day}
                  </small>
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <button
        type="button"
        className="btn btn--ghost"
        onClick={() => {
          if (confirm('Ricominciare con la magione d\'esempio? I dati attuali andranno persi.')) onReset();
        }}
      >
        Ricomincia da capo
      </button>
    </div>
  );
}
