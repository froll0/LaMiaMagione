import { useState } from 'react';
import type { Bastion, BoonKind, StashItem } from '../model/types';
import { Icon } from './Icon';

interface Props {
  bastion: Bastion;
  onTake: (itemId: string, qty: number) => void;
  onAdd: (name: string, qty: number) => void;
  onDismissBoon: (boonId: string) => void;
}

/** Icona di un oggetto, indovinata dal nome. */
function itemIcon(it: StashItem): string {
  const n = it.name.toLowerCase();
  if (/pozion|fiala|antitoss|veleno|acqua santa|siero|tintura|essenza|fumi|torpore|malizia|sangue/.test(n)) return 'flask';
  if (/pergamena|lettera|stampat|volantin|avviso/.test(n)) return 'scroll';
  if (/libro|copia|codice/.test(n)) return 'book';
  if (/spada|ascia|arco|armatura|scudo|lancia|martello|pugnale/.test(n)) return 'swords';
  if (/razion|birra|barile/.test(n)) return 'mug';
  if (/fiori|mazzo|kit|erbe/.test(n)) return 'flower';
  if (/cavall|mulo|pony|cammello|cavalcatur/.test(n)) return 'horse';
  if (/magico|arte|talismano|simbolo|focus|cimelio/.test(n)) return 'gem';
  if (/candel/.test(n)) return 'sun';
  return 'crate';
}

const BOON_ICON: Record<BoonKind, string> = {
  charm: 'star',
  meditation: 'lotus',
  guardian: 'paw',
  mercenary: 'shield',
  refugees: 'people',
  spellcaster: 'circle',
  favor: 'banner',
  letter: 'scroll',
  theater: 'mask',
  spies: 'mug',
  training: 'swords',
  runes: 'portal',
  rites: 'sun',
};

export function StashView({ bastion, onTake, onAdd, onDismissBoon }: Props) {
  const [name, setName] = useState('');
  const [qty, setQty] = useState(1);
  const left = bastion.level - bastion.idleTurns;

  return (
    <div className="staff">
      <div className="staff__head">
        <div>
          <h1 className="staff__title">Forziere</h1>
          <p className="muted">Ciò che ordini ed eventi hanno prodotto. Ritira quello che il personaggio porta via, usa o vende.</p>
        </div>
        <div className={`staff__defenders ${bastion.idleTurns > 0 ? 'warn' : ''}`}>
          <Icon name="clock" size={26} className={bastion.idleTurns > 0 ? 'ember' : 'teal'} />
          <div>
            {bastion.abandoned ? (
              <b className="bad">Magione abbandonata</b>
            ) : (
              <>
                <b>{bastion.idleTurns}</b> / {bastion.level} turni senza ordini
                <div className="muted small">{bastion.idleTurns === 0 ? 'I gregari sono al lavoro' : `Ancora ${left} e i gregari se ne vanno`}</div>
              </>
            )}
          </div>
        </div>
      </div>

      <section className="staff__group">
        <h2 className="cinzel stash__h">Benefici attivi</h2>
        {bastion.boons.length === 0 ? (
          <p className="muted">Nessuno: amuleti, rune, ospiti e favori compariranno qui.</p>
        ) : (
          <div className="staff__cards">
            {bastion.boons.map((x) => (
              <article key={x.id} className="hcard boon">
                <span className="boon__icon">
                  <Icon name={BOON_ICON[x.kind]} size={30} />
                </span>
                <span className="hcard__text">
                  <b>{x.name}</b>
                  <span className="hcard__trait">{x.detail}</span>
                  <small>
                    {x.untilDay ? `Fino al giorno ${x.untilDay - 1}` : 'Finché non si usa o si congeda'}
                    {x.endsOnAttack ? ' · se ne va in caso di attacco' : ''}
                  </small>
                </span>
                <button type="button" className="icon-btn boon__x" onClick={() => onDismissBoon(x.id)} aria-label={`Togli ${x.name}`} title="Usato / congedato">
                  <Icon name="close" size={16} />
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="staff__group">
        <h2 className="cinzel stash__h">Oggetti</h2>
        {bastion.stash.length === 0 && <p className="muted">Il Forziere è vuoto.</p>}
        <div className="stash">
          {bastion.stash.map((it) => (
            <article key={it.id} className="stash__item">
              <span className="stash__icon">
                <Icon name={itemIcon(it)} size={34} />
                {it.qty > 1 && <span className="stash__qty">×{it.qty}</span>}
              </span>
              <b>{it.name}</b>
              <small className="muted">
                {it.note ? `${it.note} · ` : ''}
                {it.source}
              </small>
              <div className="row tight">
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => onTake(it.id, 1)}>
                  Ritira 1
                </button>
                {it.qty > 1 && (
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => onTake(it.id, it.qty)}>
                    Tutti
                  </button>
                )}
              </div>
            </article>
          ))}
          <form
            className="stash__item stash__add"
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              onAdd(name.trim(), qty);
              setName('');
              setQty(1);
            }}
          >
            <Icon name="plus" size={26} />
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Aggiungi un oggetto" aria-label="Nome dell'oggetto" />
            <div className="row tight">
              <input className="input-xs" type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value)))} aria-label="Quantità" />
              <button type="submit" className="btn btn--ghost btn--sm">
                Metti
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
