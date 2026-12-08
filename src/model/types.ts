export type OrderId =
  | 'craft'
  | 'empower'
  | 'harvest'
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
  /** Dimensione con cui nasce. Le strutture di base possono essere di qualunque dimensione. */
  size: SizeId;
  /** Per le speciali ampliabili: dimensione massima raggiungibile (per 2.000 mo). */
  enlargeTo?: SizeId;
  hirelings: number;
  /** Gregari quando la struttura è Vasta, se cambiano con l'ampliamento. */
  hirelingsVast?: number;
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

/** Un gregario: lavora in una struttura speciale ed esegue i suoi ordini. */
export interface Hireling {
  id: string;
  name: string;
  species: string;
  /** Tratto di carattere principale. */
  trait: string;
  /** Una piccola stranezza, utile per interpretarlo. */
  quirk: string;
  notes: string;
  /** Assente (arrestato o andato via): verrà sostituito senza costi alla fine del prossimo turno. */
  away?: 'arrested' | 'left';
}

/** Una stanza posata sulla mappa della magione. */
export interface Room {
  id: string;
  facilityId: string;
  size: SizeId;
  /** Posizione in quadretti sulla griglia. */
  x: number;
  y: number;
  hirelings: Hireling[];
  /** Ordine del turno; null = nessun ordine. */
  order: OrderId | null;
  project?: Project;
  /** Giorni di lavori rimasti (strutture di base in costruzione o ampliamento). */
  buildDaysLeft?: number;
  /** Dimensione che avrà a fine lavori di ampliamento. */
  enlargingTo?: SizeId;
  /** Turni in cui resta chiusa (danneggiata da un attacco o senza gregari). */
  shutdownTurns?: number;
  /** Solo Armeria: equipaggiamento pronto per il prossimo attacco. */
  stocked?: boolean;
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
  version: 3;
  name: string;
  /** Livello del personaggio proprietario: determina gli slot speciali. */
  level: number;
  turn: number;
  day: number;
  gold: number;
  defenders: number;
  /** Il bastione è interamente circondato da mura difensive. */
  wallsComplete: boolean;
  rooms: Room[];
  log: LogEntry[];
}

export interface TurnResult {
  roomId: string;
  facilityId: string;
  order: OrderId | 'maintain';
  title: string;
  detail: string;
  highlight?: 'magic' | 'good' | 'bad';
}
