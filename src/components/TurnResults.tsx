import { getFacility } from '../data/facilities';
import { ORDERS } from '../data/orders';
import type { Bastion, TurnResult } from '../model/types';
import { Art } from './Art';

interface Props {
  bastion: Bastion;
  results: TurnResult[];
  eventDue: boolean;
  onEvent: () => void;
  onClose: () => void;
}

export function TurnResults({ bastion, results, eventDue, onEvent, onClose }: Props) {
  return (
    <div className="screen screen--results" role="dialog" aria-modal="true" aria-labelledby="results-title">
      <div className="screen__head">
        <p className="overline overline--gold">
          {bastion.name} · giorni {bastion.day - 7} → {bastion.day}
        </p>
        <h1 id="results-title" className="screen__title">
          Turno {bastion.turn - 1} concluso
        </h1>
      </div>

      <div className="cards">
        {results.length === 0 && (
          <p className="muted">
            {eventDue ? 'I gregari hanno mantenuto la magione. Ora il Master tira un evento.' : 'Nessun ordine attivo questo turno.'}
          </p>
        )}
        {results.map((r, i) => {
          const f = getFacility(r.facilityId);
          return (
            <article key={`${r.roomId}-${i}`} className={`result-card ${r.highlight ? `result-card--${r.highlight}` : ''}`}>
              <Art id={f.id} icon={f.icon} className="result-card__art" />
              <div className="result-card__body">
                <span className="overline">
                  {f.name} · {ORDERS[r.order].name}
                </span>
                <span className="result-card__title">{r.title}</span>
                <span className="muted">{r.detail}</span>
                {r.items && r.items.length > 0 && (
                  <span className="result-card__items">
                    {r.items.map((it) => (
                      <span key={it} className="loot">
                        {it}
                      </span>
                    ))}
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="screen__foot">
        {eventDue ? (
          <button type="button" className="btn btn--gold btn--big" onClick={onEvent}>
            Tira l'evento d100
          </button>
        ) : (
          <button type="button" className="btn btn--gold btn--big" onClick={onClose}>
            Torna alla magione
          </button>
        )}
      </div>
    </div>
  );
}
