export type OrderId =
  | 'craft'
  | 'empower'
  | 'harvest'
  | 'maintain'
  | 'recruit'
  | 'research'
  | 'trade';

export type SizeId = 'cramped' | 'roomy' | 'vast';

export type Floor = 'stone' | 'wood' | 'grass' | 'tile';

export type FacilityKind = 'basic' | 'special';

/** Definizione statica di una struttura (dato di regola, non stato di gioco). */
export interface FacilityDef {
  id: string;
  name: string;
  kind: FacilityKind;
  /** Livello minimo del personaggio (solo strutture speciali). */
  level?: 5 | 9 | 13 | 17;
  /** Dimensione predefinita. Le strutture di base possono essere di qualunque dimensione. */
  size: SizeId;
  hirelings: number;
  orders: OrderId[];
  prerequisite?: string;
  floor: Floor;
  /** Nome dell'icona in components/Icon.tsx */
  icon: string;
  /** Breve descrizione parafrasata, mai il testo del manuale. */
  blurb: string;
}

export interface Project {
  label: string;
  daysTotal: number;
  daysDone: number;
}

/** Una stanza posata sulla mappa della magione. */
export interface Room {
  id: string;
  facilityId: string;
  size: SizeId;
  /** Posizione in quadretti sulla griglia. */
  x: number;
  y: number;
  hirelings: string[];
  order: OrderId;
  project?: Project;
  /** Giorni di lavori rimasti (strutture di base in costruzione). */
  buildDaysLeft?: number;
}

export type LogKind = 'order' | 'event' | 'build' | 'info';

export interface LogEntry {
  id: string;
  turn: number;
  day: number;
  kind: LogKind;
  title: string;
  detail?: string;
  roll?: number;
}

export interface Bastion {
  version: 1;
  name: string;
  /** Livello del personaggio proprietario: determina gli slot speciali. */
  level: number;
  turn: number;
  day: number;
  gold: number;
  defenders: number;
  rooms: Room[];
  log: LogEntry[];
}

export interface TurnResult {
  roomId: string;
  facilityId: string;
  order: OrderId;
  title: string;
  detail: string;
  highlight?: 'magic' | 'good' | 'bad';
}
