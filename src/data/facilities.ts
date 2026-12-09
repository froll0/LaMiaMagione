import type { FacilityDef } from '../model/types';

/*
 * Solo dati meccanici (nome, livello, dimensione, gregari, ordini) e una frase
 * scritta da noi: il testo delle regole della DMG non va copiato nel progetto.
 * Verificati sulla DMG 2024 (capitolo 8, Bastioni) a dicembre 2026.
 */

export const BASIC_FACILITIES: FacilityDef[] = [
  { id: 'bedroom', name: 'Camera da letto', kind: 'basic', size: 'roomy', hirelings: 0, orders: [], floor: 'wood', icon: 'bed', blurb: 'Dove la compagnia riposa.' },
  { id: 'dining-room', name: 'Sala da pranzo', kind: 'basic', size: 'roomy', hirelings: 0, orders: [], floor: 'wood', icon: 'table', blurb: 'Tavolate per banchetti e consigli.' },
  { id: 'parlor', name: 'Salotto', kind: 'basic', size: 'roomy', hirelings: 0, orders: [], floor: 'wood', icon: 'chair', blurb: 'Per ricevere ospiti con un po\' di stile.' },
  { id: 'courtyard', name: 'Cortile', kind: 'basic', size: 'vast', hirelings: 0, orders: [], floor: 'tile', icon: 'fountain', blurb: 'Il cuore all\'aperto della magione.' },
  { id: 'kitchen', name: 'Cucina', kind: 'basic', size: 'cramped', hirelings: 0, orders: [], floor: 'wood', icon: 'pot', blurb: 'Pentole, fumo e profumo di stufato.' },
  { id: 'storage', name: 'Deposito', kind: 'basic', size: 'cramped', hirelings: 0, orders: [], floor: 'wood', icon: 'crate', blurb: 'Casse, botti e provviste.' },
];

export const SPECIAL_FACILITIES: FacilityDef[] = [
  // Livello 5
  { id: 'arcane-study', name: 'Studio arcano', kind: 'special', level: 5, size: 'roomy', hirelings: 1, orders: ['craft'], prerequisite: 'Saper usare un focus arcano o uno strumento come focus da incantatore', floor: 'wood', icon: 'star', blurb: 'Tomi e cerchi di gesso per studiare la magia.' },
  { id: 'armory', name: 'Armeria', kind: 'special', level: 5, size: 'roomy', hirelings: 1, orders: ['trade'], floor: 'stone', icon: 'swords', blurb: 'Rastrelliere di armi per i difensori.' },
  { id: 'barrack', name: 'Caserma', kind: 'special', level: 5, size: 'roomy', enlargeTo: 'vast', hirelings: 1, orders: ['recruit'], floor: 'stone', icon: 'shield', blurb: 'Brande e armadietti per i difensori del bastione.' },
  { id: 'garden', name: 'Giardino', kind: 'special', level: 5, size: 'roomy', enlargeTo: 'vast', hirelings: 1, hirelingsVast: 2, orders: ['harvest'], floor: 'grass', icon: 'leaf', blurb: 'Aiuole curate di erbe, ortaggi o fiori.' },
  { id: 'library', name: 'Biblioteca', kind: 'special', level: 5, size: 'roomy', hirelings: 1, orders: ['research'], floor: 'wood', icon: 'book', blurb: 'Scaffali di libri e una lampada sempre accesa.' },
  { id: 'sanctuary', name: 'Santuario', kind: 'special', level: 5, size: 'roomy', hirelings: 1, orders: ['craft'], prerequisite: 'Saper usare un simbolo sacro o un focus druidico', floor: 'stone', icon: 'sun', blurb: 'Un luogo di preghiera e quiete.' },
  { id: 'smithy', name: 'Fucina', kind: 'special', level: 5, size: 'roomy', hirelings: 2, orders: ['craft'], floor: 'stone', icon: 'anvil', blurb: 'Incudine, mantice e braci roventi.' },
  { id: 'storehouse', name: 'Magazzino', kind: 'special', level: 5, size: 'roomy', hirelings: 1, orders: ['trade'], floor: 'wood', icon: 'crate', blurb: 'Merci da comprare e rivendere.' },
  { id: 'workshop', name: 'Officina', kind: 'special', level: 5, size: 'roomy', enlargeTo: 'vast', hirelings: 3, hirelingsVast: 5, orders: ['craft'], floor: 'wood', icon: 'hammer', blurb: 'Banchi da lavoro per artigiani.' },
  // Livello 9
  { id: 'gaming-hall', name: 'Sala da gioco', kind: 'special', level: 9, size: 'vast', hirelings: 4, orders: ['trade'], floor: 'wood', icon: 'dice', blurb: 'Dadi, carte e scommesse.' },
  { id: 'greenhouse', name: 'Serra', kind: 'special', level: 9, size: 'roomy', hirelings: 1, orders: ['harvest'], floor: 'grass', icon: 'flower', blurb: 'Vetrate e piante rare.' },
  { id: 'laboratory', name: 'Laboratorio', kind: 'special', level: 9, size: 'roomy', hirelings: 1, orders: ['craft'], floor: 'stone', icon: 'flask', blurb: 'Alambicchi, fiale e vapori colorati.' },
  { id: 'sacristy', name: 'Sacrestia', kind: 'special', level: 9, size: 'roomy', hirelings: 1, orders: ['craft'], prerequisite: 'Saper usare un simbolo sacro o un focus druidico', floor: 'stone', icon: 'sun', blurb: 'Paramenti e reliquie consacrate.' },
  { id: 'scriptorium', name: 'Scriptorium', kind: 'special', level: 9, size: 'roomy', hirelings: 1, orders: ['craft'], floor: 'wood', icon: 'quill', blurb: 'Leggii, inchiostri e pergamene.' },
  { id: 'stable', name: 'Stalla', kind: 'special', level: 9, size: 'roomy', enlargeTo: 'vast', hirelings: 1, orders: ['trade'], floor: 'grass', icon: 'horse', blurb: 'Cavalcature e animali da soma.' },
  { id: 'teleportation-circle', name: 'Cerchio di teletrasporto', kind: 'special', level: 9, size: 'roomy', hirelings: 1, orders: ['recruit'], floor: 'tile', icon: 'circle', blurb: 'Rune incise che collegano luoghi lontani.' },
  { id: 'theater', name: 'Teatro', kind: 'special', level: 9, size: 'vast', hirelings: 3, orders: ['empower'], floor: 'wood', icon: 'mask', blurb: 'Palco e sipario per spettacoli.' },
  { id: 'training-area', name: 'Sala d\'addestramento', kind: 'special', level: 9, size: 'vast', hirelings: 4, orders: ['empower'], floor: 'tile', icon: 'swords', blurb: 'Manichini e bersagli per allenarsi.' },
  { id: 'trophy-room', name: 'Sala dei trofei', kind: 'special', level: 9, size: 'roomy', hirelings: 1, orders: ['research'], floor: 'wood', icon: 'trophy', blurb: 'I cimeli delle vostre avventure.' },
  // Livello 13
  { id: 'archive', name: 'Archivio', kind: 'special', level: 13, size: 'roomy', enlargeTo: 'vast', hirelings: 1, orders: ['research'], floor: 'wood', icon: 'book', blurb: 'Documenti rari e mappe antiche.' },
  { id: 'meditation-chamber', name: 'Camera di meditazione', kind: 'special', level: 13, size: 'cramped', hirelings: 1, orders: ['empower'], floor: 'tile', icon: 'lotus', blurb: 'Silenzio, incenso e concentrazione.' },
  { id: 'menagerie', name: 'Serraglio', kind: 'special', level: 13, size: 'vast', hirelings: 2, orders: ['recruit'], floor: 'grass', icon: 'paw', blurb: 'Creature esotiche in gabbie e recinti.' },
  { id: 'observatory', name: 'Osservatorio', kind: 'special', level: 13, size: 'roomy', hirelings: 1, orders: ['empower'], prerequisite: 'Saper usare un focus da incantatore', floor: 'stone', icon: 'moon', blurb: 'Un telescopio puntato sulle stelle.' },
  { id: 'pub', name: 'Taverna', kind: 'special', level: 13, size: 'roomy', enlargeTo: 'vast', hirelings: 1, hirelingsVast: 4, orders: ['research'], floor: 'wood', icon: 'mug', blurb: 'Birra, chiacchiere e informatori.' },
  { id: 'reliquary', name: 'Reliquiario', kind: 'special', level: 13, size: 'cramped', hirelings: 1, orders: ['harvest'], prerequisite: 'Saper usare un simbolo sacro o un focus druidico', floor: 'stone', icon: 'gem', blurb: 'Teche con oggetti sacri.' },
  // Livello 17
  { id: 'demiplane', name: 'Semipiano', kind: 'special', level: 17, size: 'vast', hirelings: 1, orders: ['empower'], prerequisite: 'Saper usare un focus arcano o uno strumento come focus da incantatore', floor: 'tile', icon: 'portal', blurb: 'Una stanza fuori dal mondo.' },
  { id: 'guildhall', name: 'Sede della gilda', kind: 'special', level: 17, size: 'vast', hirelings: 1, orders: ['recruit'], prerequisite: 'Maestria in un\'abilità', floor: 'wood', icon: 'banner', blurb: 'Il quartier generale di una gilda.' },
  { id: 'sanctum', name: 'Sancta sanctorum', kind: 'special', level: 17, size: 'roomy', hirelings: 4, orders: ['empower'], prerequisite: 'Saper usare un simbolo sacro o un focus druidico', floor: 'stone', icon: 'sun', blurb: 'Il luogo più sacro del bastione.' },
  { id: 'war-room', name: 'Sala della guerra', kind: 'special', level: 17, size: 'vast', hirelings: 2, orders: ['recruit'], prerequisite: 'Privilegio Stile di combattimento o Difesa senza armatura', floor: 'stone', icon: 'banner', blurb: 'Mappe, segnalini e strateghi.' },
];

export const ALL_FACILITIES: FacilityDef[] = [...BASIC_FACILITIES, ...SPECIAL_FACILITIES];

const BY_ID = new Map(ALL_FACILITIES.map((f) => [f.id, f]));

export function getFacility(id: string): FacilityDef {
  const f = BY_ID.get(id);
  if (!f) throw new Error(`Struttura sconosciuta: ${id}`);
  return f;
}

/** Numero di strutture speciali concesse al livello del personaggio. */
export function specialSlotsForLevel(level: number): number {
  if (level >= 17) return 6;
  if (level >= 13) return 5;
  if (level >= 9) return 4;
  if (level >= 5) return 2;
  return 0;
}
