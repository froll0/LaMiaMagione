export interface EventDef {
  id: string;
  name: string;
  min: number;
  max: number;
  color: string;
  /** Breve riassunto scritto da noi. Gli effetti completi sono nel manuale. */
  summary: string;
}

// Tabella eventi del bastione (d100), verificata sulla DMG 2024.
export const EVENTS: EventDef[] = [
  { id: 'all-is-well', name: 'Tutto tranquillo', min: 1, max: 50, color: '#4f5a46', summary: 'Una settimana senza sorprese.' },
  { id: 'attack', name: 'Attacco', min: 51, max: 55, color: '#e0603a', summary: 'Una banda ostile assale il bastione e viene respinta, ma i difensori possono cadere.' },
  { id: 'criminal-hireling', name: 'Gregario criminale', min: 56, max: 58, color: '#8a3a6a', summary: 'Un gregario è ricercato: puoi pagare per tenerlo o lasciarlo arrestare.' },
  { id: 'extraordinary-opportunity', name: 'Occasione straordinaria', min: 59, max: 63, color: '#d9a640', summary: 'Si presenta un\'occasione da non perdere, a un prezzo.' },
  { id: 'friendly-visitors', name: 'Visitatori amichevoli', min: 64, max: 72, color: '#5f9a8c', summary: 'Ospiti di passaggio lasciano un dono per l\'accoglienza.' },
  { id: 'guest', name: 'Ospite', min: 73, max: 76, color: '#8fb3d9', summary: 'Qualcuno chiede di fermarsi al bastione per un po\'.' },
  { id: 'lost-hirelings', name: 'Gregari perduti', min: 77, max: 79, color: '#6b6158', summary: 'Una struttura speciale a caso perde i gregari e resta chiusa per un turno.' },
  { id: 'magical-discovery', name: 'Scoperta magica', min: 80, max: 83, color: '#9a7ae0', summary: 'I gregari trovano un oggetto magico.' },
  { id: 'refugees', name: 'Rifugiati', min: 84, max: 91, color: '#b08a68', summary: 'Un gruppo di rifugiati cerca riparo e offre un compenso.' },
  { id: 'request-for-aid', name: 'Richiesta d\'aiuto', min: 92, max: 98, color: '#c7c0a8', summary: 'Qualcuno chiede aiuto ai difensori.' },
  { id: 'treasure', name: 'Tesoro', min: 99, max: 100, color: '#ffd75e', summary: 'Il bastione riceve un tesoro inaspettato.' },
];

export function eventForRoll(roll: number): EventDef {
  const e = EVENTS.find((ev) => roll >= ev.min && roll <= ev.max);
  if (!e) throw new Error(`Tiro fuori scala: ${roll}`);
  return e;
}

export function formatRange(e: EventDef): string {
  const f = (n: number) => (n === 100 ? '00' : String(n).padStart(2, '0'));
  return `${f(e.min)}–${f(e.max)}`;
}
