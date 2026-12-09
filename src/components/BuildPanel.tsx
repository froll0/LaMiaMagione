import { useState } from 'react';
import { BASIC_FACILITIES, SPECIAL_FACILITIES, specialSlotsForLevel } from '../data/facilities';
import { SIZES } from '../data/sizes';
import { canBuild, specialRooms } from '../model/bastion';
import type { Bastion, SizeId } from '../model/types';
import { Art } from './Art';
import type { BuildIntent } from './BastionMap';
import { Icon } from './Icon';

interface Props {
  bastion: Bastion;
  intent: BuildIntent | null;
  onPick: (intent: BuildIntent | null) => void;
}

export function BuildPanel({ bastion, intent, onPick }: Props) {
  const [tab, setTab] = useState<'special' | 'basic'>('special');
  const [basicSize, setBasicSize] = useState<SizeId>('cramped');
  const slots = specialSlotsForLevel(bastion.level);
  const used = specialRooms(bastion).length;

  return (
    <div className="panel panel--pad">
      <div>
        <h1 className="panel__title">Costruisci</h1>
        <p className="muted">Scegli una stanza, poi clicca sulla mappa</p>
      </div>

      <div className="tabs" role="tablist" aria-label="Tipo di struttura">
        <button type="button" role="tab" aria-selected={tab === 'special'} className={tab === 'special' ? 'tab tab--on' : 'tab'} onClick={() => setTab('special')}>
          Speciali
        </button>
        <button type="button" role="tab" aria-selected={tab === 'basic'} className={tab === 'basic' ? 'tab tab--on' : 'tab'} onClick={() => setTab('basic')}>
          Di base
        </button>
      </div>

      {tab === 'special' ? (
        <>
          <div className="slots">
            <span>Slot speciali (livello {bastion.level})</span>
            <span className="slots__gems" aria-label={`${used} su ${slots}`}>
              {Array.from({ length: slots }, (_, i) => (
                <span key={i} className={i < used ? 'gem gem--on' : 'gem'} />
              ))}
            </span>
          </div>
          <div className="catalog">
            {SPECIAL_FACILITIES.map((f) => {
              const check = canBuild(bastion, f.id, f.size);
              const locked = (f.level ?? 0) > bastion.level;
              const active = intent?.facilityId === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  className={`tile ${active ? 'tile--on' : ''} ${locked ? 'tile--locked' : ''}`}
                  disabled={!check.ok}
                  onClick={() => onPick(active ? null : { facilityId: f.id, size: f.size })}
                  title={check.ok ? f.blurb : check.reason}
                >
                  {!locked && <Art id={f.id} icon={f.icon} className="tile__art" />}
                  {locked && <Icon name="lock" size={22} className="tile__lock" />}
                  <span className="tile__text">
                    <b>{f.name}</b>
                    <small>{check.ok ? `${SIZES[f.size].name} · ${f.hirelings} gregari` : check.reason}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <div className="sizes" role="radiogroup" aria-label="Dimensione">
            {(Object.keys(SIZES) as SizeId[]).map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={basicSize === s}
                className={basicSize === s ? 'size size--on' : 'size'}
                onClick={() => {
                  setBasicSize(s);
                  if (intent && tab === 'basic') onPick({ ...intent, size: s });
                }}
              >
                <b>{SIZES[s].name}</b>
                <small>
                  {SIZES[s].build.gold} mo · {SIZES[s].build.days} g
                </small>
              </button>
            ))}
          </div>
          <div className="catalog">
            {BASIC_FACILITIES.map((f) => {
              const check = canBuild(bastion, f.id, basicSize);
              const active = intent?.facilityId === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  className={`tile ${active ? 'tile--on' : ''}`}
                  disabled={!check.ok}
                  onClick={() => onPick(active ? null : { facilityId: f.id, size: basicSize })}
                  title={check.ok ? f.blurb : check.reason}
                >
                  <Art id={f.id} icon={f.icon} className="tile__art" />
                  <span className="tile__text">
                    <b>{f.name}</b>
                    <small>{check.ok ? SIZES[basicSize].name : check.reason}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
