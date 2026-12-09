# LaMiaMagione

Gestore open-source della tua magione (i **Bastioni** della *Dungeon Master's Guide* 2024 di D&D).
La magione si vede dall'alto su una mappa a quadretti: costruisci stanze, dai gli ordini ai gregari,
concludi i turni e tira gli eventi con il d100.

**Provala online:** <https://froll0.github.io/LaMiaMagione/> (i dati restano nel tuo browser).

## Cosa fa (versione 0.4)

- **Mappa della magione**: stanze disegnate sulla griglia (Angusta 2×2, Spaziosa 4×4, Vasta 6×6), gregari, progetti in corso, difensori sulle mura.
- **Ordini automatici**: per ogni struttura speciale scegli l'ordine e cosa devono fare i gregari (cosa fabbricare, raccogliere, comprare, ricercare…). L'app calcola costi e tempi del manuale, paga, porta avanti i lavori lunghi e consegna il risultato. Oppure metti tutta la magione su *Mantenere*.
- **Forziere**: tutto ciò che ordini ed eventi producono, con i benefici attivi (amuleti, rune, ospiti, favori, esercito) e le loro scadenze.
- **Ampliamenti**: strutture di base e speciali ampliabili, con costi e tempi del manuale.
- **Costruisci**: catalogo delle strutture speciali (filtrate per livello e slot) e di base (con costo e tempi); trascini la sagoma sulla mappa e l'app controlla mura e sovrapposizioni.
- **Fine turno**: 7 giorni passano, i progetti avanzano, la Caserma recluta, i cantieri procedono; i risultati escono come carte.
- **Gregari**: la vista *Gregari* mostra tutti i gregari divisi per struttura, con i difensori della Caserma. Ogni gregario ha una scheda (nome, specie, carattere, stranezza, note) e un generatore casuale; il segnalino sulla mappa ha il colore della specie.
- **Evento d100**: con *Mantenere* si tira sulla tabella degli eventi; l'Attacco tiene conto di mura e Armeria e toglie i difensori, e una struttura può restare chiusa per un turno. Tutti gli eventi sono applicati: bustarelle, occasioni da cogliere (con nuovo tiro), visitatori, ospiti, rifugiati, richieste d'aiuto con i difensori inviati, tesori e scoperte magiche nel Forziere. La Camera di meditazione fa tirare due volte.
- **Incuria**: l'app conta i turni senza ordini; arrivati al livello del personaggio, i gregari abbandonano la magione. Il Master può inserire il proprio tiro.
- **Cronaca** di tutto ciò che succede. I dati restano sul dispositivo (localStorage), senza account.

## Sviluppo

Serve Node.js 20 o superiore.

```bash
npm install
npm run dev      # avvia l'app su http://localhost:5173
npm test         # test delle regole
npm run build    # versione pronta da pubblicare in dist/
```

Struttura:

- `src/data/` – dati di regola (strutture, ordini, dimensioni, tabella eventi) e liste per generare i gregari
- `src/model/` – logica pura e testata (posizionamento, costruzione, turno, eventi)
- `src/components/` – interfaccia React
- `public/art/` – illustrazioni (vedi sotto)

## Illustrazioni

L'app cerca un'immagine `public/art/<id>.webp` per ogni struttura (es. `smithy.webp` per la Fucina,
gli id sono in `src/data/facilities.ts`). Finché manca, mostra l'icona. Formato consigliato: 16:10,
almeno 800 px di larghezza. Gli eventi usano `event-<id>.webp` (es. `event-attack.webp`). Gli spunti per generarle sono in [`docs/arte.md`](docs/arte.md).

## Regole e diritti

LaMiaMagione è un progetto di fan, non affiliato a Wizards of the Coast. Il progetto contiene solo
dati meccanici (nomi, livelli, dimensioni, ordini, fasce del d100) e descrizioni scritte da noi:
per il testo completo delle regole serve il manuale. I dati sono stati verificati sulla DMG 2024:
cosa fa l'app in automatico e cosa resta al Master è in [`docs/regole.md`](docs/regole.md).
Se trovi un errore apri una issue.
