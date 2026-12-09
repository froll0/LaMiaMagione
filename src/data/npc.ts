import { defaultRng, type Rng } from '../model/dice';

/*
 * Liste per generare i gregari. Tutto scritto per questo progetto
 * (le tabelle PNG della DMG non vanno copiate).
 */

// Specie del Manuale del Giocatore 2024 (solo i nomi).
export const SPECIES = ['Umano', 'Nano', 'Elfo', 'Halfling', 'Gnomo', 'Orco', 'Tiefling', 'Dragonide', 'Goliath', 'Aasimar'] as const;

const FIRST_NAMES = [
  'Aldo', 'Borin', 'Mara', 'Elian', 'Selva', 'Tobia', 'Greta', 'Ivo', 'Nella', 'Ruggero',
  'Fiamma', 'Oddone', 'Lia', 'Brando', 'Cesira', 'Dario', 'Edda', 'Folco', 'Gilda', 'Ilario',
  'Loretta', 'Manfredi', 'Nives', 'Orsola', 'Pietro', 'Quirina', 'Rocco', 'Serafina', 'Tancredi', 'Ugo',
  'Viola', 'Zeno', 'Agnese', 'Bertoldo', 'Clelia', 'Dorian', 'Eufemia', 'Filippa', 'Gualtiero', 'Ilse',
  'Kael', 'Liriel', 'Morna', 'Nyx', 'Orrin', 'Pell', 'Rhosyn', 'Sorrel', 'Thane', 'Wren',
];

const SURNAMES = [
  'Pietrabianca', 'dei Mulini', 'Ferraguto', 'Bruma', 'Mezzaluna', 'Quercioli', 'Ventura', 'Cardo', 'Rovo', 'Fumagalli',
  'dal Ponte', 'Selvatico', 'Tizzone', 'Grandine', 'Lanterna', 'Malva', 'Nocciola', 'Ombroso', 'Pennarossa', 'Sassofondo',
];

export const TRAITS = [
  'Brontolone ma leale', 'Curioso di tutto', 'Parla poco e lavora tanto', 'Superstizioso', 'Ride per niente',
  'Puntiglioso fino all\'eccesso', 'Generoso con tutti', 'Sospettoso degli stranieri', 'Sognatore', 'Pragmatico',
  'Orgoglioso del proprio mestiere', 'Pettegolo incallito', 'Timido ma coraggioso', 'Sempre affamato', 'Devoto e paziente',
  'Testardo come un mulo', 'Ottimista incrollabile', 'Ama le scommesse', 'Ex soldato disciplinato', 'Distratto ma geniale',
  'Cortese e formale', 'Burbero con i giovani', 'Canta mentre lavora', 'Ha paura del buio', 'Collezionista di cianfrusaglie',
];

export const QUIRKS = [
  'fischietta sempre la stessa canzone', 'porta un cappello troppo grande', 'parla al proprio gatto', 'conta tutto due volte',
  'ha un tatuaggio di cui non parla', 'colleziona sassi lisci', 'si addormenta ovunque', 'cita proverbi inventati',
  'tiene un diario segreto', 'zoppica per una vecchia ferita', 'odia la pioggia', 'regala fiori secchi',
  'ha un debito con un nano', 'scrive lettere a una sorella lontana', 'giura di aver visto un drago',
];

/** Ruolo del gregario in base alla struttura in cui lavora. */
const ROLES: Record<string, string> = {
  'arcane-study': 'Apprendista mago', armory: 'Armaiolo', barrack: 'Sergente', garden: 'Giardiniere', library: 'Bibliotecario',
  sanctuary: 'Accolito', smithy: 'Fabbro', storehouse: 'Magazziniere', workshop: 'Artigiano', 'gaming-hall': 'Croupier',
  greenhouse: 'Erborista', laboratory: 'Alchimista', sacristy: 'Sacrestano', scriptorium: 'Copista', stable: 'Stalliere',
  'teleportation-circle': 'Custode del cerchio', theater: 'Attore', 'training-area': 'Istruttore', 'trophy-room': 'Curatore',
  archive: 'Archivista', 'meditation-chamber': 'Guida spirituale', menagerie: 'Domatore', observatory: 'Astronomo',
  pub: 'Oste', reliquary: 'Custode delle reliquie', demiplane: 'Custode del semipiano', guildhall: 'Maestro di gilda',
  sanctum: 'Sacerdote', 'war-room': 'Stratega',
};

export function roleFor(facilityId: string): string {
  return ROLES[facilityId] ?? 'Gregario';
}

const SPECIES_COLORS: Record<string, string> = {
  Umano: '#e9a36b', Nano: '#d98c5f', Elfo: '#9fd18a', Halfling: '#e6c27a', Gnomo: '#c9b8e8',
  Orco: '#8fb37a', Tiefling: '#d9736b', Dragonide: '#e0b34a', Goliath: '#a9b8c9', Aasimar: '#f2e3a8',
};

export function speciesColor(species: string): string {
  return SPECIES_COLORS[species] ?? '#e9a36b';
}

function pick<T>(list: readonly T[], rng: Rng): T {
  return list[Math.floor(rng() * list.length)];
}

export interface GeneratedNpc {
  name: string;
  species: string;
  trait: string;
  quirk: string;
}

export function generateNpc(rng: Rng = defaultRng): GeneratedNpc {
  return {
    name: `${pick(FIRST_NAMES, rng)} ${pick(SURNAMES, rng)}`,
    species: pick(SPECIES, rng),
    trait: pick(TRAITS, rng),
    quirk: pick(QUIRKS, rng),
  };
}
