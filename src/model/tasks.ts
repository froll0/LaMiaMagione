import { getFacility } from '../data/facilities';
import type { Bastion, OrderId, Reward, Room } from './types';

/*
 * Le varianti di ogni ordine, con costi e tempi della DMG 2024 (capitolo 8) e,
 * per la fabbricazione, del Manuale del Giocatore 2024. Le descrizioni sono
 * riassunti nostri. Un ordine dura 7 giorni; se il lavoro ne richiede di più
 * diventa un progetto che avanza turno dopo turno.
 */

export type ParamDef =
  | { key: string; label: string; type: 'text'; placeholder?: string; default?: string }
  | { key: string; label: string; type: 'number'; min: number; max: number; step?: number; default: number; suffix?: string }
  | { key: string; label: string; type: 'select'; options: { id: string; label: string }[]; default?: string };

export interface Plan {
  /** Oro pagato all'avvio. */
  cost: number;
  /** Giorni di lavoro complessivi. */
  days: number;
  /** Nome del lavoro (titolo del progetto o della carta). */
  label: string;
  reward: Reward;
}

export type PlanResult = { ok: true; plan: Plan } | { ok: false; reason: string };

export interface TaskDef {
  id: string;
  facilityId: string;
  order: OrderId;
  name: string;
  /** Spiegazione breve, parole nostre. */
  hint: string;
  minLevel?: number;
  /** Con valori inseriti a mano: si esegue una volta e poi l'ordine si azzera. */
  once?: boolean;
  params?: (b: Bastion, room: Room) => ParamDef[];
  plan: (b: Bastion, room: Room, p: Record<string, string>) => PlanResult;
}

// ---------- Tabelle ----------

export const GARDEN_TYPES = [
  { id: 'decorative', label: 'Ornamentale' },
  { id: 'food', label: 'Orto' },
  { id: 'herb', label: 'Erbe officinali' },
  { id: 'poison', label: 'Piante velenose' },
];

const GARDEN_HARVEST: Record<string, { id: string; label: string; item: string; qty: number; note?: string }[]> = {
  decorative: [
    { id: 'bouquets', label: '10 mazzi di fiori pregiati', item: 'Mazzo di fiori pregiato', qty: 10, note: '5 mo l\'uno' },
    { id: 'perfume', label: '10 fiale di profumo', item: 'Fiala di profumo', qty: 10 },
    { id: 'candles', label: '10 candele', item: 'Candela', qty: 10 },
  ],
  food: [{ id: 'rations', label: '100 giorni di razioni', item: 'Razione (1 giorno)', qty: 100 }],
  herb: [
    { id: 'kits', label: 'Erbe per 10 kit da guaritore', item: 'Kit da guaritore', qty: 10 },
    { id: 'potion', label: 'Erbe per 1 pozione di guarigione', item: 'Pozione di guarigione', qty: 1 },
  ],
  poison: [
    { id: 'antitoxin', label: 'Piante per 2 fiale di antitossina', item: 'Antitossina', qty: 2 },
    { id: 'basic-poison', label: 'Piante per 1 fiala di veleno base', item: 'Veleno base', qty: 1 },
  ],
};

export const TRAINERS = [
  { id: 'battle', label: 'Esperto di battaglia', effect: 'Reazione: riduci di 1d4 i danni di un attacco con arma o colpo senz\'armi' },
  { id: 'skills', label: 'Esperto di abilità', effect: 'Competenza in Acrobazia, Atletica, Intrattenere, Rapidità di mano o Furtività (a scelta)' },
  { id: 'tools', label: 'Esperto di strumenti', effect: 'Competenza in uno strumento a scelta' },
  { id: 'unarmed', label: 'Esperto di lotta senz\'armi', effect: 'I colpi senz\'armi che colpiscono infliggono 1d4 danni contundenti in più' },
  { id: 'weapon', label: 'Esperto di armi', effect: 'Competenza in un tipo di arma, o la sua maestria se l\'hai già' },
];

export const GUILDS = [
  { id: 'adventurers', label: 'Gilda degli avventurieri' },
  { id: 'bakers', label: 'Gilda dei fornai' },
  { id: 'brewers', label: 'Gilda dei birrai' },
  { id: 'masons', label: 'Gilda dei muratori' },
  { id: 'shipbuilders', label: 'Gilda dei carpentieri navali' },
  { id: 'thieves', label: 'Gilda dei ladri' },
];

export const PUB_SPECIALS = [
  { id: 'bigby', label: 'Fardello di Bigby (ingrandimento per 24 ore)' },
  { id: 'spider', label: 'Bacio della Regina Ragno (camminare sui muri per 24 ore)' },
  { id: 'moonlight', label: 'Serenata al chiaro di luna (scurovisione 18 m per 24 ore)' },
  { id: 'positive', label: 'Rinforzo positivo (resistenza ai danni necrotici per 24 ore)' },
  { id: 'sterner', label: 'Tempra robusta (immune alla paura per 24 ore)' },
];

export const ARCHIVE_BOOKS = [
  { id: 'arcana', label: 'Codice arcano di Bigby (Vantaggio su Arcano)' },
  { id: 'history', label: 'Cronache di Chronepsis (Vantaggio su Storia)' },
  { id: 'investigation', label: 'Indagini dell\'Inquisitivo (Vantaggio su Indagare)' },
  { id: 'nature', label: 'Riflessioni sulla natura del mondo (Vantaggio su Natura)' },
  { id: 'religion', label: 'L\'Antica Fede e altre religioni (Vantaggio su Religione)' },
];

export const MENAGERIE_CREATURES = [
  { id: 'ape', label: 'Scimmione', size: 'medium', cost: 500 },
  { id: 'black-bear', label: 'Orso nero', size: 'medium', cost: 500 },
  { id: 'brown-bear', label: 'Orso bruno', size: 'large', cost: 1000 },
  { id: 'constrictor', label: 'Serpente costrittore', size: 'large', cost: 250 },
  { id: 'crocodile', label: 'Coccodrillo', size: 'large', cost: 500 },
  { id: 'dire-wolf', label: 'Lupo crudele', size: 'large', cost: 1000 },
  { id: 'giant-vulture', label: 'Avvoltoio gigante', size: 'large', cost: 1000 },
  { id: 'hyena', label: 'Iena', size: 'medium', cost: 50 },
  { id: 'jackal', label: 'Sciacallo', size: 'small', cost: 50 },
  { id: 'lion', label: 'Leone', size: 'large', cost: 1000 },
  { id: 'owlbear', label: 'Gufogrifo', size: 'large', cost: 3500 },
  { id: 'panther', label: 'Pantera', size: 'medium', cost: 250 },
  { id: 'tiger', label: 'Tigre', size: 'large', cost: 1000 },
] as const;

const CHARMS = [
  { id: 'darkvision', label: 'Amuleto della scurovisione' },
  { id: 'heroism', label: 'Amuleto dell\'eroismo' },
  { id: 'vitality', label: 'Amuleto della vitalità' },
];

const SCROLLS: Record<string, { days: number; cost: number; label: string }> = {
  '0': { days: 1, cost: 15, label: 'Trucchetto' },
  '1': { days: 1, cost: 25, label: '1° livello' },
  '2': { days: 3, cost: 100, label: '2° livello' },
  '3': { days: 5, cost: 150, label: '3° livello' },
};

const LAB_POISONS = [
  { id: 'othur', label: 'Fumi di othur bruciato', price: 500 },
  { id: 'ether', label: 'Essenza d\'etere', price: 300 },
  { id: 'torpor', label: 'Torpore', price: 600 },
];

const GREENHOUSE_POISONS = ['Sangue d\'assassino', 'Malizia', 'Tintura pallida', 'Siero della verità'];

/** Spazio di una creatura nel Serraglio, in "posti grandi" (4 in tutto). */
export function creatureSpace(size: string): number {
  return size === 'large' ? 1 : 0.25;
}

export function menagerieUsed(room: Room): number {
  return (room.creatures ?? []).reduce((n, name) => {
    const c = MENAGERIE_CREATURES.find((x) => x.label === name);
    return n + creatureSpace(c?.size ?? 'large');
  }, 0);
}

/** Impostazioni che alcune strutture chiedono di scegliere. */
export interface SetupDef {
  key: string;
  label: string;
  options: { id: string; label: string }[];
  vastOnly?: boolean;
  /** Cambiarla richiede giorni di lavoro, durante i quali non si danno ordini. */
  changeDays?: number;
}

export const SETUPS: Record<string, SetupDef[]> = {
  garden: [
    { key: 'garden', label: 'Tipo di giardino', options: GARDEN_TYPES, changeDays: 21 },
    { key: 'garden2', label: 'Secondo giardino', options: GARDEN_TYPES, vastOnly: true, changeDays: 21 },
  ],
  'training-area': [{ key: 'trainer', label: 'Istruttore', options: TRAINERS }],
  guildhall: [{ key: 'guild', label: 'Gilda', options: GUILDS }],
  pub: [
    { key: 'pub', label: 'Bevanda magica', options: PUB_SPECIALS },
    { key: 'pub2', label: 'Seconda bevanda', options: PUB_SPECIALS, vastOnly: true },
  ],
  archive: [
    { key: 'book1', label: 'Libro di consultazione', options: ARCHIVE_BOOKS },
    { key: 'book2', label: 'Secondo libro', options: ARCHIVE_BOOKS, vastOnly: true },
    { key: 'book3', label: 'Terzo libro', options: ARCHIVE_BOOKS, vastOnly: true },
  ],
};

export function setupValue(room: Room, key: string): string {
  const def = SETUPS[room.facilityId]?.find((d) => d.key === key);
  return room.setup?.[key] ?? def?.options[0].id ?? '';
}

// ---------- Aiuti ----------

const ok = (plan: Plan): PlanResult => ({ ok: true, plan });
const no = (reason: string): PlanResult => ({ ok: false, reason });
const num = (v: string | undefined, d = 0) => (Number.isFinite(Number(v)) && v !== '' && v !== undefined ? Number(v) : d);
const workers = (room: Room) => Math.max(1, room.hirelings.filter((h) => !h.away).length);
const item = (name: string, qty = 1, note?: string): Reward => ({ items: [{ name, qty, note }] });
const pick = <T extends { id: string }>(list: readonly T[], id: string | undefined) => list.find((x) => x.id === id) ?? list[0];

/** Oggetti comuni fabbricati con gli attrezzi: metà prezzo in materiali, un giorno ogni 10 mo, diviso tra chi lavora. */
function toolCraft(tool: string): Pick<TaskDef, 'params' | 'plan' | 'once'> {
  return {
    once: true,
    params: () => [
      { key: 'item', label: 'Oggetto', type: 'text', placeholder: tool === 'smith' ? 'es. Spada lunga' : 'es. Corda di canapa' },
      { key: 'price', label: 'Prezzo di listino', type: 'number', min: 1, max: 100000, default: 15, suffix: 'mo' },
    ],
    plan: (_b, room, p) => {
      const name = (p.item ?? '').trim();
      if (!name) return no('Scrivi cosa fabbricare');
      const price = Math.max(1, num(p.price, 1));
      const days = Math.max(1, Math.ceil(Math.ceil(price / 10) / workers(room)));
      return ok({ cost: Math.floor(price / 2), days, label: name, reward: item(name) });
    },
  };
}

/** Oggetto magico comune o non comune: 5 o 10 giorni, 50 o 200 mo (metà per i consumabili). */
function magicCraft(table: string): Pick<TaskDef, 'params' | 'plan' | 'once'> {
  return {
    once: true,
    params: () => [
      { key: 'item', label: `Oggetto magico (${table})`, type: 'text', placeholder: 'dalla tabella della DMG' },
      { key: 'rarity', label: 'Rarità', type: 'select', options: [{ id: 'common', label: 'Comune · 5 giorni · 50 mo' }, { id: 'uncommon', label: 'Non comune · 10 giorni · 200 mo' }] },
      { key: 'consumable', label: 'Consumabile (pozione, munizioni…)', type: 'select', options: [{ id: 'no', label: 'No' }, { id: 'yes', label: 'Sì: tempo e costo dimezzati' }] },
    ],
    plan: (_b, room, p) => {
      const name = (p.item ?? '').trim();
      if (!name) return no('Scrivi quale oggetto magico');
      const uncommon = p.rarity === 'uncommon';
      const half = p.consumable === 'yes' ? 0.5 : 1;
      const days = Math.max(1, Math.ceil(((uncommon ? 10 : 5) * half) / workers(room)));
      return ok({ cost: Math.floor((uncommon ? 200 : 50) * half), days, label: name, reward: item(name, 1, uncommon ? 'Non comune' : 'Comune') });
    },
  };
}

/** Un lavoro fisso di 7 giorni. */
const simple = (label: string, reward: Reward, cost = 0): Pick<TaskDef, 'plan'> => ({ plan: () => ok({ cost, days: 7, label, reward }) });

const topic = (placeholder: string): ParamDef[] => [{ key: 'topic', label: 'Argomento', type: 'text', placeholder }];

// ---------- Opzioni per struttura ----------

export const TASKS: TaskDef[] = [
  // Studio arcano
  { id: 'arcane-focus', facilityId: 'arcane-study', order: 'craft', name: 'Focus arcano', hint: '7 giorni, gratis', ...simple('Focus arcano', item('Focus arcano')) },
  { id: 'arcane-book', facilityId: 'arcane-study', order: 'craft', name: 'Libro vuoto', hint: '7 giorni, 10 mo', ...simple('Libro vuoto', item('Libro vuoto'), 10) },
  { id: 'arcane-magic', facilityId: 'arcane-study', order: 'craft', name: 'Oggetto magico (Arcano)', hint: 'Comune o non comune dalle tabelle Arcano', minLevel: 9, ...magicCraft('Arcano') },
  // Armeria e Caserma: gestite a parte nel turno
  { id: 'armory-stock', facilityId: 'armory', order: 'trade', name: 'Rifornire l\'Armeria', hint: '100 mo + 100 per difensore, metà con la Fucina', plan: () => ok({ cost: 0, days: 7, label: 'Rifornimento', reward: {} }) },
  { id: 'barrack-recruit', facilityId: 'barrack', order: 'recruit', name: 'Reclutare difensori', hint: 'Fino a 4, gratis, finché c\'è posto', plan: () => ok({ cost: 0, days: 7, label: 'Reclutamento', reward: {} }) },
  // Giardino
  {
    id: 'garden-harvest',
    facilityId: 'garden',
    order: 'harvest',
    name: 'Raccolto',
    hint: '7 giorni, gratis; un Giardino vasto raccoglie da entrambe le metà',
    params: (_b, room) => {
      const list: ParamDef[] = [{ key: 'variant', label: `Raccolto (${pick(GARDEN_TYPES, setupValue(room, 'garden')).label})`, type: 'select', options: GARDEN_HARVEST[setupValue(room, 'garden')] }];
      if (room.size === 'vast') list.push({ key: 'variant2', label: `Raccolto (${pick(GARDEN_TYPES, setupValue(room, 'garden2')).label})`, type: 'select', options: GARDEN_HARVEST[setupValue(room, 'garden2')] });
      return list;
    },
    plan: (_b, room, p) => {
      const parts = [pick(GARDEN_HARVEST[setupValue(room, 'garden')], p.variant)];
      if (room.size === 'vast') parts.push(pick(GARDEN_HARVEST[setupValue(room, 'garden2')], p.variant2));
      return ok({ cost: 0, days: 7, label: 'Raccolto', reward: { items: parts.map((h) => ({ name: h.item, qty: h.qty, note: h.note })) } });
    },
  },
  // Biblioteca, Archivio, Taverna, Sala dei trofei
  {
    id: 'library-lore', facilityId: 'library', order: 'research', name: 'Ricerca su un argomento', hint: 'Fino a tre informazioni nuove, scelte dal Master', once: true,
    params: () => topic('es. il drago di Vetta Nera'),
    plan: (_b, _r, p) => (p.topic?.trim() ? ok({ cost: 0, days: 7, label: `Ricerca: ${p.topic.trim()}`, reward: { note: `Il Master ti rivela fino a tre informazioni nuove su «${p.topic.trim()}».` } }) : no('Scrivi l\'argomento')),
  },
  {
    id: 'archive-lore', facilityId: 'archive', order: 'research', name: 'Sapere utile', hint: 'Come l\'incantesimo Conoscenza delle leggende', once: true,
    params: () => topic('es. la Corona di Ossidiana'),
    plan: (_b, _r, p) => (p.topic?.trim() ? ok({ cost: 0, days: 7, label: `Archivio: ${p.topic.trim()}`, reward: { note: `Il Master ti racconta ciò che sapresti con Conoscenza delle leggende su «${p.topic.trim()}».` } }) : no('Scrivi l\'argomento')),
  },
  {
    id: 'pub-spies', facilityId: 'pub', order: 'research', name: 'Rete di spie', hint: 'Notizie entro 15 km per 7 giorni; trova una creatura nota entro 80 km', once: true,
    params: () => [{ key: 'target', label: 'Creatura da trovare (facoltativo)', type: 'text', placeholder: 'es. il mercante Ruggero' }],
    plan: (_b, _r, p) =>
      ok({
        cost: 0,
        days: 7,
        label: 'Rete di spie',
        reward: {
          note: p.target?.trim() ? `Le spie cercano «${p.target.trim()}»: se lo trovano sai dov'è e dov'è stato negli ultimi 7 giorni.` : 'Le spie riferiscono gli eventi importanti nel raggio di 15 km.',
          boon: { kind: 'spies', name: 'Spie della Taverna', detail: 'Ti riferiscono gli eventi importanti entro 15 km', days: 7 },
        },
      }),
  },
  {
    id: 'trophy-lore', facilityId: 'trophy-room', order: 'research', name: 'Ricerca sui trofei', hint: 'Fino a tre informazioni su leggende, creature o oggetti famosi', once: true,
    params: () => topic('es. i giganti del gelo'),
    plan: (_b, _r, p) => (p.topic?.trim() ? ok({ cost: 0, days: 7, label: `Ricerca: ${p.topic.trim()}`, reward: { note: `Il Master ti rivela fino a tre informazioni nuove su «${p.topic.trim()}».` } }) : no('Scrivi l\'argomento')),
  },
  { id: 'trophy-trinket', facilityId: 'trophy-room', order: 'research', name: 'Cerca un cimelio', hint: 'Pari: un oggetto magico comune (Strumenti); dispari: niente', ...simple('Cerca un cimelio', { roll: 'trinket' }) },
  // Santuario
  {
    id: 'sanctuary-focus', facilityId: 'sanctuary', order: 'craft', name: 'Focus sacro', hint: '7 giorni, gratis',
    params: () => [{ key: 'kind', label: 'Cosa', type: 'select', options: [{ id: 'symbol', label: 'Simbolo sacro' }, { id: 'druidic', label: 'Focus druidico (bastone)' }] }],
    plan: (_b, _r, p) => { const n = p.kind === 'druidic' ? 'Focus druidico (bastone)' : 'Simbolo sacro'; return ok({ cost: 0, days: 7, label: n, reward: item(n) }); },
  },
  // Fucina, Officina, Laboratorio
  { id: 'smithy-tools', facilityId: 'smithy', order: 'craft', name: 'Attrezzi da fabbro', hint: 'Armi, armature e oggetti in metallo: metà prezzo, 1 giorno ogni 10 mo', ...toolCraft('smith') },
  { id: 'smithy-magic', facilityId: 'smithy', order: 'craft', name: 'Oggetto magico (Armamenti)', hint: 'Comune o non comune dalle tabelle Armamenti', minLevel: 9, ...magicCraft('Armamenti') },
  { id: 'workshop-gear', facilityId: 'workshop', order: 'craft', name: 'Equipaggiamento', hint: 'Con gli attrezzi da artigiano della bottega: metà prezzo, 1 giorno ogni 10 mo', ...toolCraft('artisan') },
  { id: 'workshop-magic', facilityId: 'workshop', order: 'craft', name: 'Oggetto magico (Strumenti)', hint: 'Comune o non comune dalle tabelle Strumenti', minLevel: 9, ...magicCraft('Strumenti') },
  { id: 'lab-alchemy', facilityId: 'laboratory', order: 'craft', name: 'Scorte da alchimista', hint: 'Oggetti alchemici: metà prezzo, 1 giorno ogni 10 mo', ...toolCraft('alchemy') },
  {
    id: 'lab-poison', facilityId: 'laboratory', order: 'craft', name: 'Veleno', hint: '7 giorni, paghi metà del prezzo', once: true,
    params: () => [{ key: 'poison', label: 'Veleno', type: 'select', options: LAB_POISONS.map((x) => ({ id: x.id, label: `${x.label} · ${x.price / 2} mo` })) }],
    plan: (_b, _r, p) => { const x = pick(LAB_POISONS, p.poison); return ok({ cost: x.price / 2, days: 7, label: x.label, reward: item(x.label, 1, 'una dose') }); },
  },
  // Sala da gioco
  { id: 'gambling', facilityId: 'gaming-hall', order: 'trade', name: 'Bisca', hint: 'Dopo 7 giorni tiri d100 per la tua parte delle vincite', ...simple('Bisca', { roll: 'gambling' }) },
  // Serra
  { id: 'greenhouse-herbs', facilityId: 'greenhouse', order: 'harvest', name: 'Erbe curative', hint: 'Una pozione di guarigione superiore, gratis', ...simple('Erbe curative', item('Pozione di guarigione superiore')) },
  {
    id: 'greenhouse-poison', facilityId: 'greenhouse', order: 'harvest', name: 'Veleno raro', hint: 'Una dose, gratis',
    params: () => [{ key: 'poison', label: 'Veleno', type: 'select', options: GREENHOUSE_POISONS.map((x) => ({ id: x, label: x })) }],
    plan: (_b, _r, p) => { const n = GREENHOUSE_POISONS.includes(p.poison) ? p.poison : GREENHOUSE_POISONS[0]; return ok({ cost: 0, days: 7, label: n, reward: item(n, 1, 'una dose') }); },
  },
  // Sacrestia
  {
    id: 'holy-water', facilityId: 'sacristy', order: 'craft', name: 'Acqua santa', hint: 'Gratis; ogni 100 mo spese aggiunge 1d8 ai danni (massimo 500 mo)',
    params: () => [{ key: 'extra', label: 'Oro in più', type: 'number', min: 0, max: 500, step: 100, default: 0, suffix: 'mo' }],
    plan: (_b, _r, p) => {
      const extra = Math.min(500, Math.max(0, Math.floor(num(p.extra) / 100) * 100));
      const dice = extra / 100;
      return ok({ cost: extra, days: 7, label: 'Acqua santa', reward: item('Acqua santa', 1, dice ? `+${dice}d8 danni` : undefined) });
    },
  },
  { id: 'sacristy-magic', facilityId: 'sacristy', order: 'craft', name: 'Oggetto magico (Reliquie)', hint: 'Comune o non comune dalle tabelle Reliquie', ...magicCraft('Reliquie') },
  // Scriptorium
  {
    id: 'book-replica', facilityId: 'scriptorium', order: 'craft', name: 'Copia di un libro', hint: '7 giorni; serve un libro vuoto (dal Forziere, o comprato per 25 mo)', once: true,
    params: () => [{ key: 'title', label: 'Libro da copiare', type: 'text', placeholder: 'es. Bestiario di Ostia' }],
    plan: (b, _r, p) => {
      const t = p.title?.trim();
      if (!t) return no('Scrivi quale libro');
      const blank = b.stash.some((s) => s.name === 'Libro vuoto' && s.qty > 0);
      return ok({ cost: blank ? 0 : 25, days: 7, label: `Copia di «${t}»`, reward: { ...item(`Copia di «${t}»`), note: blank ? 'Usa un libro vuoto dal Forziere' : undefined } });
    },
  },
  {
    id: 'spell-scroll', facilityId: 'scriptorium', order: 'craft', name: 'Pergamena magica', hint: 'Incantesimo da chierico o mago fino al 3° livello; tempi e costi del Manuale del Giocatore', once: true,
    params: () => [
      { key: 'spell', label: 'Incantesimo', type: 'text', placeholder: 'es. Palla di fuoco' },
      { key: 'level', label: 'Livello', type: 'select', options: Object.entries(SCROLLS).map(([id, s]) => ({ id, label: `${s.label} · ${s.days} g · ${s.cost} mo` })) },
    ],
    plan: (_b, _r, p) => {
      const spell = p.spell?.trim();
      if (!spell) return no('Scrivi l\'incantesimo');
      const s = SCROLLS[p.level] ?? SCROLLS['0'];
      return ok({ cost: s.cost, days: s.days, label: `Pergamena: ${spell}`, reward: item(`Pergamena magica: ${spell}`, 1, s.label) });
    },
  },
  {
    id: 'paperwork', facilityId: 'scriptorium', order: 'craft', name: 'Stampati', hint: 'Fino a 50 copie, 1 mo l\'una; possono essere distribuite entro 80 km', once: true,
    params: () => [
      { key: 'what', label: 'Cosa', type: 'text', placeholder: 'es. Avviso di taglia' },
      { key: 'copies', label: 'Copie', type: 'number', min: 1, max: 50, default: 50 },
    ],
    plan: (_b, _r, p) => {
      const what = p.what?.trim() || 'Volantino';
      const copies = Math.min(50, Math.max(1, Math.floor(num(p.copies, 50))));
      return ok({ cost: copies, days: 7, label: what, reward: item(what, copies) });
    },
  },
  // Stalla e Magazzino
  {
    id: 'stable-buy', facilityId: 'stable', order: 'trade', name: 'Compra cavalcature', hint: 'A prezzo pieno, restano nella Stalla', once: true,
    params: () => [
      { key: 'animal', label: 'Animale', type: 'text', placeholder: 'es. Cavallo da galoppo' },
      { key: 'qty', label: 'Quanti', type: 'number', min: 1, max: 6, default: 1 },
      { key: 'price', label: 'Prezzo l\'uno', type: 'number', min: 1, max: 100000, default: 75, suffix: 'mo' },
    ],
    plan: (_b, _r, p) => {
      const a = p.animal?.trim();
      if (!a) return no('Scrivi quale animale');
      const qty = Math.max(1, Math.floor(num(p.qty, 1)));
      return ok({ cost: qty * Math.max(1, num(p.price, 1)), days: 7, label: `Acquisto: ${a}`, reward: item(a, qty, 'nella Stalla') });
    },
  },
  {
    id: 'stable-sell', facilityId: 'stable', order: 'trade', name: 'Vendi cavalcature', hint: 'Il compratore paga il 20% in più (50% al livello 13, 100% al 17)', once: true,
    params: (b) => [
      { key: 'animal', label: 'Animale', type: 'text', placeholder: 'es. Mulo' },
      { key: 'price', label: 'Prezzo di listino totale', type: 'number', min: 1, max: 100000, default: 8, suffix: 'mo' },
      { key: 'markup', label: 'Guadagno', type: 'select', options: [{ id: 'auto', label: `+${stableMarkup(b.level)}%` }] },
    ],
    plan: (b, _r, p) => {
      const a = p.animal?.trim();
      if (!a) return no('Scrivi quale animale');
      const gold = Math.floor(Math.max(1, num(p.price, 1)) * (1 + stableMarkup(b.level) / 100));
      return ok({ cost: 0, days: 7, label: `Vendita: ${a}`, reward: { gold } });
    },
  },
  {
    id: 'store-buy', facilityId: 'storehouse', order: 'trade', name: 'Compra merci', hint: 'Oggetti non magici fino a 500 mo (2.000 al livello 9, 5.000 al 13)', once: true,
    params: (b) => [
      { key: 'goods', label: 'Merci', type: 'text', placeholder: 'es. Rotoli di seta' },
      { key: 'value', label: 'Valore', type: 'number', min: 1, max: storeBuyCap(b.level), default: Math.min(500, storeBuyCap(b.level)), suffix: 'mo' },
    ],
    plan: (b, _r, p) => {
      const g = p.goods?.trim();
      if (!g) return no('Scrivi quali merci');
      const value = Math.max(1, num(p.value, 1));
      if (value > storeBuyCap(b.level)) return no(`Massimo ${storeBuyCap(b.level)} mo al tuo livello`);
      return ok({ cost: value, days: 7, label: `Acquisto: ${g}`, reward: item(g, 1, `valore ${value} mo`) });
    },
  },
  {
    id: 'store-sell', facilityId: 'storehouse', order: 'trade', name: 'Vendi merci', hint: 'Il compratore paga il 10% in più (20% al livello 9, 50% al 13, 100% al 17)', once: true,
    params: (b) => [
      { key: 'goods', label: 'Merci', type: 'text', placeholder: 'es. Rotoli di seta' },
      { key: 'value', label: `Valore di listino (+${storeMarkup(b.level)}%)`, type: 'number', min: 1, max: 1000000, default: 500, suffix: 'mo' },
    ],
    plan: (b, _r, p) => {
      const g = p.goods?.trim();
      if (!g) return no('Scrivi quali merci');
      const gold = Math.floor(Math.max(1, num(p.value, 1)) * (1 + storeMarkup(b.level) / 100));
      return ok({ cost: 0, days: 7, label: `Vendita: ${g}`, reward: { gold } });
    },
  },
  // Cerchio di teletrasporto
  { id: 'invite-caster', facilityId: 'teleportation-circle', order: 'recruit', name: 'Invita un incantatore', hint: 'Pari: arriva e resta 14 giorni o finché lancia un incantesimo per te', ...simple('Invito', { roll: 'spellcaster' }) },
  // Teatro
  { id: 'theater-show', facilityId: 'theater', order: 'empower', name: 'Allestire uno spettacolo', hint: '14 giorni di prove, poi le recite; chi partecipa può guadagnare un dado del teatro', plan: () => ok({ cost: 0, days: 14, label: 'Prove dello spettacolo', reward: { roll: 'theater' } }) },
  // Sala d'addestramento
  {
    id: 'training', facilityId: 'training-area', order: 'empower', name: 'Addestramento', hint: 'Chi si allena 8 ore al giorno per 7 giorni ottiene il beneficio dell\'istruttore per 7 giorni',
    plan: (_b, room) => {
      const t = pick(TRAINERS, setupValue(room, 'trainer'));
      return ok({ cost: 0, days: 7, label: `Addestramento: ${t.label}`, reward: { boon: { kind: 'training', name: t.label, detail: t.effect, days: 7 } } });
    },
  },
  // Camera di meditazione
  { id: 'inner-peace', facilityId: 'meditation-chamber', order: 'empower', name: 'Pace interiore', hint: 'Al prossimo evento tiri due volte e scegli', ...simple('Pace interiore', { boon: { kind: 'meditation', name: 'Pace interiore', detail: 'Al prossimo evento del bastione tiri due volte e scegli' } }) },
  // Serraglio
  {
    id: 'menagerie-creature', facilityId: 'menagerie', order: 'recruit', name: 'Nuova creatura', hint: 'Conta come difensore; posto per 4 creature grandi (4 piccole o medie valgono una grande)', once: true,
    params: () => [{ key: 'creature', label: 'Creatura', type: 'select', options: MENAGERIE_CREATURES.map((c) => ({ id: c.id, label: `${c.label} · ${c.size === 'large' ? 'Grande' : c.size === 'medium' ? 'Media' : 'Piccola'} · ${c.cost.toLocaleString('it-IT')} mo` })) }],
    plan: (_b, room, p) => {
      const c = pick(MENAGERIE_CREATURES, p.creature);
      if (menagerieUsed(room) + creatureSpace(c.size) > 4) return no('Il Serraglio è pieno');
      return ok({ cost: c.cost, days: 7, label: c.label, reward: { creature: c.label, defenders: 1 } });
    },
  },
  // Osservatorio
  {
    id: 'eldritch', facilityId: 'observatory', order: 'empower', name: 'Scoperta arcana', hint: '7 notti di osservazione; dispari: un amuleto a scelta, pari: niente',
    params: () => [{ key: 'charm', label: 'Amuleto sperato', type: 'select', options: CHARMS }],
    plan: (_b, _r, p) => ok({ cost: 0, days: 7, label: 'Scoperta arcana', reward: { roll: 'observatory', note: pick(CHARMS, p.charm).label } }),
  },
  // Reliquiario
  { id: 'talisman', facilityId: 'reliquary', order: 'harvest', name: 'Talismano', hint: 'Sostituisce componenti materiali fino a 1.000 mo; si ricarica con un altro Raccogliere', ...simple('Talismano', item('Talismano sacro', 1, 'componenti fino a 1.000 mo')) },
  // Semipiano
  {
    id: 'arcane-resilience', facilityId: 'demiplane', order: 'empower', name: 'Resilienza arcana', hint: 'Per 7 giorni: punti ferita temporanei dopo un riposo lungo nel Semipiano',
    plan: (b) => ok({ cost: 0, days: 7, label: 'Rune del Semipiano', reward: { boon: { kind: 'runes', name: 'Rune del Semipiano', detail: `${5 * b.level} punti ferita temporanei dopo un riposo lungo nel Semipiano`, days: 7 } } }),
  },
  // Sancta sanctorum
  {
    id: 'fortifying-rites', facilityId: 'sanctum', order: 'empower', name: 'Riti di fortificazione', hint: 'Per 7 giorni chi scegli ottiene PF temporanei a ogni riposo lungo',
    params: () => [{ key: 'who', label: 'Beneficiario', type: 'text', placeholder: 'es. Arya' }],
    plan: (b, _r, p) => {
      const who = p.who?.trim() || 'Tu';
      return ok({ cost: 0, days: 7, label: 'Riti di fortificazione', reward: { boon: { kind: 'rites', name: `Riti per ${who}`, detail: `${b.level} punti ferita temporanei a ogni riposo lungo`, days: 7 } } });
    },
  },
  // Sede della gilda
  {
    id: 'guild-assignment', facilityId: 'guildhall', order: 'recruit', name: 'Incarico della gilda', hint: 'Dipende dalla gilda scelta', once: true,
    params: (_b, room) => guildParams(setupValue(room, 'guild')),
    plan: (b, room, p) => guildPlan(b, setupValue(room, 'guild'), p),
  },
  // Sala della guerra
  {
    id: 'lieutenant', facilityId: 'war-room', order: 'recruit', name: 'Nuovo luogotenente', hint: 'Fino a 10; ognuno toglie un dado quando il bastione è attaccato',
    plan: (_b, room) => ((room.lieutenants ?? 2) >= 10 ? no('Hai già 10 luogotenenti') : ok({ cost: 0, days: 7, label: 'Nuovo luogotenente', reward: { lieutenants: 1 } })),
  },
  {
    id: 'soldiers', facilityId: 'war-room', order: 'recruit', name: 'Radunare soldati', hint: 'Ogni luogotenente raduna 100 guardie (20 a cavallo); 1 mo al giorno per guardia e cavallo', once: true,
    params: (_b, room) => [
      { key: 'lts', label: 'Luogotenenti impegnati', type: 'number', min: 1, max: room.lieutenants ?? 2, default: room.lieutenants ?? 2 },
      { key: 'mounted', label: 'Truppe', type: 'select', options: [{ id: 'no', label: 'A piedi (100 per luogotenente)' }, { id: 'yes', label: 'A cavallo (20 per luogotenente)' }] },
    ],
    plan: (_b, room, p) => {
      if (room.army) return no('C\'è già un esercito: congedalo prima');
      const lts = Math.min(room.lieutenants ?? 2, Math.max(1, Math.floor(num(p.lts, 1))));
      const mounted = p.mounted === 'yes';
      const guards = lts * (mounted ? 20 : 100);
      return ok({ cost: 0, days: 7, label: `Esercito di ${guards} guardie`, reward: { army: { guards, mounted } } });
    },
  },
];

export function stableMarkup(level: number): number {
  return level >= 17 ? 100 : level >= 13 ? 50 : 20;
}
export function storeMarkup(level: number): number {
  return level >= 17 ? 100 : level >= 13 ? 50 : level >= 9 ? 20 : 10;
}
export function storeBuyCap(level: number): number {
  return level >= 13 ? 5000 : level >= 9 ? 2000 : 500;
}
/** Paga giornaliera di un esercito: 1 mo per guardia e per cavallo. */
export function armyUpkeepPerDay(army: { guards: number; mounted: boolean }): number {
  return army.guards * (army.mounted ? 2 : 1);
}

function guildParams(guild: string): ParamDef[] {
  switch (guild) {
    case 'adventurers':
      return [
        { key: 'beast', label: 'Bestia da cacciare (GS 2 o meno, entro 80 km)', type: 'text', placeholder: 'es. Orso bruno' },
        { key: 'fate', label: 'Cosa farne', type: 'select', options: [{ id: 'slay', label: 'Ucciderla' }, { id: 'capture', label: 'Catturarla' }] },
      ];
    case 'bakers':
      return [{ key: 'pay', label: 'Compenso', type: 'select', options: [{ id: 'gold', label: '500 mo' }, { id: 'favor', label: 'Un favore dall\'ospite dell\'evento' }] }];
    case 'masons':
      return [
        { key: 'squares', label: 'Quadretti di mura (1 giorno l\'uno, gratis)', type: 'number', min: 1, max: 200, default: 7 },
        { key: 'closes', label: 'Chiudono tutta la magione?', type: 'select', options: [{ id: 'no', label: 'No' }, { id: 'yes', label: 'Sì' }] },
      ];
    case 'shipbuilders':
      return [
        { key: 'vehicle', label: 'Veicolo', type: 'text', placeholder: 'es. Barca a remi' },
        { key: 'cost', label: 'Prezzo', type: 'number', min: 1, max: 100000, default: 50, suffix: 'mo' },
      ];
    case 'thieves':
      return [{ key: 'object', label: 'Oggetto non magico da rubare (entro 80 km)', type: 'text', placeholder: 'es. il sigillo del borgomastro' }];
    default:
      return [];
  }
}

function guildPlan(_b: Bastion, guild: string, p: Record<string, string>): PlanResult {
  switch (guild) {
    case 'adventurers': {
      const beast = p.beast?.trim();
      if (!beast) return no('Scrivi quale bestia');
      const capture = p.fate === 'capture';
      return ok({ cost: 0, days: 7, label: `Caccia: ${beast}`, reward: { ...item(capture ? `${beast} catturato` : `Trofeo: ${beast}`), note: capture ? 'Se hai un Serraglio con posto puoi tenerla lì.' : 'Se hai una Sala dei trofei puoi esporlo lì.' } });
    }
    case 'bakers':
      return p.pay === 'favor'
        ? ok({ cost: 0, days: 7, label: 'Dolci per un evento', reward: { boon: { kind: 'favor', name: 'Favore dovuto', detail: 'L\'ospite dell\'evento ti deve un favore (da concordare col Master)' } } })
        : ok({ cost: 0, days: 7, label: 'Dolci per un evento', reward: { gold: 500 } });
    case 'brewers':
      return ok({ cost: 0, days: 7, label: 'Consegna di birra', reward: item('Barile di birra da 150 litri', 50, '10 mo l\'uno') });
    case 'masons': {
      const squares = Math.max(1, Math.floor(num(p.squares, 1)));
      return ok({ cost: 0, days: squares, label: `Mura: ${squares} quadretti`, reward: { walls: p.closes === 'yes', note: `${squares} quadretti di mura difensive costruiti gratis.` } });
    }
    case 'shipbuilders': {
      const v = p.vehicle?.trim();
      if (!v) return no('Scrivi quale veicolo');
      const cost = Math.max(1, num(p.cost, 1));
      return ok({ cost, days: Math.max(1, Math.ceil(cost / 1000)), label: v, reward: item(v) });
    }
    case 'thieves': {
      const o = p.object?.trim();
      if (!o) return no('Scrivi cosa rubare');
      return ok({ cost: 0, days: 7, label: `Furto: ${o}`, reward: { ...item(o, 1, 'rubato'), note: 'Il Master può decidere che qualcuno cerchi vendetta.' } });
    }
    default:
      return no('Scegli una gilda');
  }
}

export function tasksFor(facilityId: string, order: OrderId | null): TaskDef[] {
  return TASKS.filter((t) => t.facilityId === facilityId && t.order === order);
}

export function getTask(id: string): TaskDef | undefined {
  return TASKS.find((t) => t.id === id);
}

/** Valori di partenza dei parametri di un'opzione. */
export function defaultParams(t: TaskDef, b: Bastion, room: Room): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of t.params?.(b, room) ?? []) {
    if (p.type === 'number') out[p.key] = String(p.default);
    else if (p.type === 'select') out[p.key] = p.default ?? p.options[0]?.id ?? '';
    else out[p.key] = p.default ?? '';
  }
  return out;
}

/** Il piano dell'opzione scelta per la stanza, con il controllo di livello e oro. */
export function planFor(b: Bastion, room: Room): PlanResult | null {
  if (!room.task) return null;
  const t = getTask(room.task.id);
  if (!t || t.facilityId !== room.facilityId) return null;
  if (t.minLevel && b.level < t.minLevel) return no(`Serve il livello ${t.minLevel}`);
  const res = t.plan(b, room, { ...defaultParams(t, b, room), ...room.task.params });
  if (res.ok && res.plan.cost > b.gold) return no(`Servono ${res.plan.cost.toLocaleString('it-IT')} mo`);
  return res;
}

export function facilityName(id: string): string {
  return getFacility(id).name;
}
