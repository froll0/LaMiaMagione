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

/** Cosa produce un ordine quando è concluso. */
export interface Reward {
  items?: { name: string; qty: number; note?: string }[];
  gold?: number;
  defenders?: number;
  boon?: Omit<Boon, 'id'> & { days?: number };
  /** Tiro da fare alla consegna (es. pari/dispari). */
  roll?: 'gambling' | 'trinket' | 'observatory' | 'spellcaster' | 'theater';
  /** Cambi di stato della stanza alla consegna. */
  lieutenants?: number;
  army?: Army;
  creature?: string;
  walls?: boolean;
  /** Testo per il Master (ricerche, incarichi). */
  note?: string;
}

export interface Project {
  label: string;
  daysTotal: number;
  daysDone: number;
  /** Cosa arriva a lavoro finito. */
  output?: Reward;
}

/** Opzione scelta per l'ordine della stanza, con i valori inseriti dal giocatore. */
export interface Task {
  id: string;
  params: Record<string, string>;
}

/** Oggetto conservato nel Forziere della magione. */
export interface StashItem {
  id: string;
  name: string;
  qty: number;
  note?: string;
  /** Struttura che l'ha prodotto, o evento. */
  source: string;
  turn: number;
}

export type BoonKind =
  | 'charm'
  | 'meditation'
  | 'guardian'
  | 'mercenary'
  | 'refugees'
  | 'spellcaster'
  | 'favor'
  | 'letter'
  | 'theater'
  | 'spies'
  | 'training'
  | 'runes'
  | 'rites';

/** Un beneficio attivo: amuleti, rune, ospiti, favori… */
export interface Boon {
  id: string;
  kind: BoonKind;
  name: string;
  detail: string;
  /** Giorno in cui scade (escluso); senza = finché non si usa o si congeda. */
  untilDay?: number;
  /** Se il bastione viene attaccato, il beneficio finisce (rifugiati, incantatore). */
  endsOnAttack?: boolean;
}

/** Esercito della Sala della guerra. */
export interface Army {
  guards: number;
  mounted: boolean;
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
  /** Variante dell'ordine scelta (es. cosa fabbricare) e i suoi valori. */
  task?: Task;
  /** Impostazioni della struttura (tipo di giardino, istruttore, gilda…). */
  setup?: Record<string, string>;
  /** Giorni di lavori interni (es. riconversione del giardino): niente ordini. */
  busyDays?: number;
  /** Sala della guerra: luogotenenti (2 all'inizio, massimo 10). */
  lieutenants?: number;
  /** Sala della guerra: esercito radunato. */
  army?: Army;
  /** Serraglio: creature ospitate (contano come difensori). */
  creatures?: string[];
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
  version: 4;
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
  /** Il Forziere: tutto ciò che ordini ed eventi hanno prodotto. */
  stash: StashItem[];
  boons: Boon[];
  /** Turni consecutivi senza alcun ordine (né Mantenere): al livello del personaggio i gregari se ne vanno. */
  idleTurns: number;
  /** I gregari hanno abbandonato la magione per incuria. */
  abandoned?: boolean;
  log: LogEntry[];
}

export interface TurnResult {
  roomId: string;
  facilityId: string;
  order: OrderId | 'maintain';
  title: string;
  detail: string;
  highlight?: 'magic' | 'good' | 'bad';
  /** Oggetti finiti nel Forziere. */
  items?: string[];
}
