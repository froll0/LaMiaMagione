# Illustrazioni da generare

Stile comune: pittura digitale fantasy, luce calda, palette bruno-oro con un solo colore d'accento,
nessun testo, nessun logo, nessuna cornice. Salvare come `public/art/<id>.webp` (l'app le carica da sola,
finché manca mostra l'icona). Le strutture usano il formato **16:10** (almeno 1280×800), gli eventi il
formato **verticale 3:4** (almeno 900×1200).

Già presenti: Fucina, Biblioteca, Giardino, Caserma, Laboratorio, Serra, Scriptorium, Stalla, Cortile ed evento Attacco.

## Strutture (16:10)

Formula da usare per ogni riga: *"Interno di [descrizione] in un bastione medievale fantasy, vista a tre
quarti dall'alto, luce calda, pittura digitale, colori ricchi, nessun personaggio in primo piano, nessun testo."*

Come per le immagini già fatte, il centro dell'immagine resta leggibile anche ritagliato: il pannello mostra
la parte alta, le carte del turno la parte centrale.

### Priorità 1: si vedono subito nella magione d'esempio

| id | Struttura | Descrizione da inserire nella formula | Accento |
| --- | --- | --- | --- |
| `bedroom` | Camera da letto | una camera da letto con un grande letto a baldacchino, bauli da viaggio, un tappeto spesso e un caminetto acceso | rosso vino |
| `kitchen` | Cucina | una piccola cucina con un paiolo sul fuoco, mazzi di erbe e salumi appesi alle travi, pane sul tavolo di legno | arancio brace |
| `storage` | Deposito | un piccolo deposito stipato di casse, botti, sacchi di grano e corde arrotolate, una lanterna appesa | ambra |
| `dining-room` | Sala da pranzo | una sala da pranzo con una lunga tavolata imbandita, candelabri, stendardi alle pareti e un lampadario di ferro | oro |

### Priorità 2: strutture speciali di livello 5

| id | Struttura | Descrizione da inserire nella formula | Accento |
| --- | --- | --- | --- |
| `arcane-study` | Studio arcano | uno studio arcano con una scrivania coperta di tomi, un cerchio di gesso luminoso sul pavimento e sfere di cristallo | blu arcano |
| `armory` | Armeria | un'armeria con rastrelliere di lance e spade, manichini con armature, scudi appesi e casse di frecce | acciaio freddo |
| `sanctuary` | Santuario | un piccolo santuario di pietra con un altare, icone sacre, candele votive e luce che filtra da una vetrata | bianco dorato |
| `storehouse` | Magazzino | un magazzino mercantile con scaffali di merci, rotoli di stoffa colorata, spezie in sacchi e una bilancia | zafferano |
| `workshop` | Officina | un'officina di artigiani con banchi da lavoro, attrezzi da falegname e da vetraio, trucioli e oggetti a metà | verde rame |

### Priorità 3: strutture speciali di livello 9

| id | Struttura | Descrizione da inserire nella formula | Accento |
| --- | --- | --- | --- |
| `gaming-hall` | Sala da gioco | una sala da gioco con tavoli di carte e dadi, un bersaglio per freccette, monete sparse e boccali | verde panno |
| `sacristy` | Sacrestia | una sacrestia con armadi di paramenti ricamati, calici d'argento, ampolle d'acqua santa e reliquie sotto vetro | argento |
| `teleportation-circle` | Cerchio di teletrasporto | una sala circolare con un grande cerchio di rune incise nel pavimento che emana luce, colonne attorno | ciano |
| `theater` | Teatro | un piccolo teatro con palco di legno, sipario di velluto, scenografie dipinte e file di panche | cremisi |
| `training-area` | Sala d'addestramento | una sala d'addestramento con manichini da colpire, bersagli per arcieri, armi di legno e tappeti imbottiti | bronzo |
| `trophy-room` | Sala dei trofei | una sala dei trofei con teste di mostri impagliate, armi antiche alle pareti, una mappa e cimeli in teche | oro antico |

### Priorità 4: strutture speciali di livello 13

| id | Struttura | Descrizione da inserire nella formula | Accento |
| --- | --- | --- | --- |
| `archive` | Archivio | un archivio segreto dietro una porta nascosta, con rotoli impilati, mappe antiche e cassetti chiusi a chiave | pergamena |
| `meditation-chamber` | Camera di meditazione | una piccola camera di meditazione con cuscini, incenso che sale in volute, una fontanella e una finestra sul cielo | giada |
| `menagerie` | Serraglio | un serraglio con recinti e gabbie, un orso, un grande felino e un gufogrifo nell'ombra, paglia e catene | verde selva |
| `observatory` | Osservatorio | un osservatorio in cima a una torre con un grande telescopio di ottone e la cupola aperta sul cielo stellato | blu notte |
| `pub` | Taverna | una taverna accogliente con bancone, botti alla spillatura, una bevanda che brilla nel boccale e angoli in ombra | ambra birra |
| `reliquary` | Reliquiario | una piccola cripta con teche di cristallo che custodiscono amuleti e statuette sacre, illuminata da candele | perla |

### Priorità 5: strutture speciali di livello 17

| id | Struttura | Descrizione da inserire nella formula | Accento |
| --- | --- | --- | --- |
| `demiplane` | Semipiano | una stanza di pietra fuori dal mondo, sospesa nel vuoto stellato, con una porta che si apre su di essa e rune sulle pareti | viola |
| `guildhall` | Sede della gilda | una sala di riunione con un tavolo ovale, sedie intagliate, gli stemmi delle gilde alle pareti e un camino | blu reale |
| `sanctum` | Sancta sanctorum | un santuario sacro e luminoso con un altare di marmo, raggi di luce dall'alto e fiori bianchi | luce dorata |
| `war-room` | Sala della guerra | una sala della guerra con un grande tavolo-mappa coperto di segnalini, stendardi militari e armature appese | rosso sangue |

### Strutture di base rimaste

| id | Struttura | Descrizione da inserire nella formula | Accento |
| --- | --- | --- | --- |
| `parlor` | Salotto | un salotto elegante con poltrone imbottite, un tavolino da tè, ritratti di famiglia e un caminetto | verde bottiglia |

## Eventi (verticale 3:4)

Formula: *"[scena], illustrazione fantasy in pittura digitale, formato verticale, luce drammatica, colori ricchi,
nessun testo."* Ogni scena è legata al colore dell'evento nella tabella del d100, che conviene usare come accento.

| id | Evento | Scena da inserire nella formula | Accento |
| --- | --- | --- | --- |
| `event-all-is-well` | Tutto tranquillo | le mura di un bastione al tramonto, una sentinella che sbadiglia sugli spalti, fumo di camino e campi tranquilli | verde salvia |
| `event-criminal-hireling` | Gregario criminale | guardie cittadine con un mandato srotolato alla porta del bastione, un servitore nervoso nell'ombra della soglia | prugna |
| `event-extraordinary-opportunity` | Occasione straordinaria | un messaggero a cavallo che porge una lettera con un sigillo di ceralacca, la folla curiosa dietro di lui | oro |
| `event-friendly-visitors` | Visitatori amichevoli | un cavaliere e due saggi in viaggio accolti al cancello del bastione, un mulo carico di bagagli | verde acqua |
| `event-guest` | Ospite | una figura incappucciata e misteriosa davanti al focolare della sala, accolta con una coppa di vino | azzurro |
| `event-lost-hirelings` | Gregari perduti | una stanza del bastione abbandonata in fretta, attrezzi lasciati a terra, una porta aperta sulla nebbia | grigio fumo |
| `event-magical-discovery` | Scoperta magica | due servitori stupiti che trovano una pozione luminosa e una pergamena dentro un vecchio baule polveroso | lilla |
| `event-refugees` | Rifugiati | una famiglia di profughi stanchi con un carretto al cancello del bastione, un villaggio in fiamme lontano all'orizzonte | sabbia |
| `event-request-for-aid` | Richiesta d'aiuto | un borgomastro preoccupato che chiede aiuto ai difensori schierati, una foresta scura alle sue spalle | avorio |
| `event-treasure` | Tesoro | uno scrigno aperto su un tavolo, monete d'oro, un calice gemmato e un anello che brilla alla luce di una candela | giallo oro |

## Altro

- **Logo**: emblema di una torre stilizzata con merli, linea dorata sottile su fondo scuro, stile araldico minimale.
