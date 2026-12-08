# Regole dei Bastioni: cosa fa l'app

Dati verificati sulla *Dungeon Master's Guide* 2024, capitolo 8 (Bastioni), a dicembre 2026.
Qui ci sono solo riassunti con parole nostre: per il testo completo serve il manuale.

## Applicate in automatico

| Regola | Nell'app |
| --- | --- |
| Un turno del bastione dura 7 giorni | Pulsante **Fine turno** |
| Strutture speciali: 2 al livello 5, 4 al 9, 5 al 13, 6 al 17; non si comprano | Catalogo filtrato per livello e slot, costo zero |
| Strutture di base: Angusta 500 mo / 20 g, Spaziosa 1.000 mo / 45 g, Vasta 3.000 mo / 125 g | Cantiere con oro e giorni |
| Ampliare una base: Angusta→Spaziosa 500 mo / 25 g, Spaziosa→Vasta 2.000 mo / 80 g | Pulsante **Amplia** |
| Alcune speciali si ampliano a Vasta per 2.000 mo (Archivio, Caserma, Giardino, Officina, Stalla, Taverna); Giardino, Officina e Taverna guadagnano gregari | Pulsante **Amplia**, immediato (il manuale non indica un tempo) |
| Si danno ordini alle speciali **oppure** Mantenere a tutta la magione | Interruttore **Mantenere** accanto a Fine turno |
| Solo con Mantenere il Master tira sulla tabella eventi (d100) | Schermata **Evento** dopo il turno |
| Caserma: 12 difensori (25 se Vasta); Reclutare ne aggiunge fino a 4 gratis; non si recluta con la caserma piena | Automatico |
| Attacco: 6d6, ogni 1 è un difensore perso; mura complete = 2 dadi in meno; Armeria rifornita = d8 al posto dei d6, poi si svuota | Automatico |
| Attacco senza difensori: una speciale a caso chiude per un turno | Automatico |
| Ogni struttura speciale arriva con i suoi gregari, pagati dalla struttura; il giocatore dà loro un nome | Gregari creati con la struttura, scheda modificabile |
| Senza gregari una struttura non può eseguire ordini | Ordini bloccati finché non arriva il sostituto |
| Gregario criminale: bustarella da 1d6 × 100 mo oppure arresto; se la struttura resta senza gregari chiude per un turno; il sostituto arriva gratis | Scelta nella schermata Evento, sostituto a fine turno |
| Gregari perduti: una speciale a caso perde tutti i gregari e chiude per un turno, poi arrivano i sostituti | Automatico |
| Armeria: Commerciare la rifornisce per 100 mo + 100 per difensore, metà con una Fucina | Automatico |

## Ordini delle strutture speciali

| Struttura | Cosa fa l'app |
| --- | --- |
| Studio arcano | Focus arcano (gratis) o libro vuoto (10 mo) in 7 giorni; oggetto magico Arcano dal livello 9 |
| Armeria, Caserma | Rifornimento e reclutamento, come sopra |
| Giardino | Raccolto secondo il tipo (ornamentale, orto, erbe, veleni); il Giardino vasto raccoglie da entrambe le metà; cambiare tipo blocca la struttura per 21 giorni |
| Biblioteca, Archivio, Sala dei trofei | Ricerca sull'argomento scritto: la carta ricorda al Master cosa rivelare |
| Sala dei trofei (cimelio) | Dado: pari = oggetto magico comune (Strumenti) nel Forziere |
| Santuario, Reliquiario | Focus sacro o talismano, gratis, nel Forziere |
| Fucina, Officina, Laboratorio | Oggetti con gli attrezzi: metà del prezzo in materiali, un giorno ogni 10 mo, tempo diviso tra i gregari presenti (regola degli aiutanti del Manuale del Giocatore) |
| Oggetti magici | Comune 50 mo / 5 giorni, non comune 200 mo / 10 giorni, metà per i consumabili, tempo diviso tra i gregari; dal livello 9 per Fucina, Officina e Studio arcano |
| Laboratorio (veleno) | Fumi di othur bruciato, Essenza d'etere o Torpore a metà prezzo |
| Serra | Pozione di guarigione superiore o una dose di veleno raro |
| Sacrestia | Acqua santa (+1d8 ogni 100 mo, massimo 500) o oggetto magico Reliquie |
| Scriptorium | Copia di un libro (consuma un libro vuoto del Forziere, altrimenti 25 mo), pergamene fino al 3° livello con tempi e costi del Manuale del Giocatore, stampati a 1 mo l'uno |
| Sala da gioco | d100 sulla tabella delle vincite, oro aggiunto |
| Stalla, Magazzino | Acquisti a prezzo pieno (Magazzino: limite 500/2.000/5.000 mo) e vendite con il ricarico del livello |
| Cerchio di teletrasporto | Dado: pari = incantatore ospite per 14 giorni (se ne va se la magione è attaccata) |
| Teatro | 14 giorni di prove, poi il dado del teatro (d6, d8 al 13, d10 al 17) per chi supera le prove |
| Sala d'addestramento | Beneficio dell'istruttore scelto per 7 giorni |
| Camera di meditazione | Al prossimo evento si tira due volte e si sceglie |
| Serraglio | Creature della tabella col loro costo; contano come difensori; posto per 4 creature grandi |
| Osservatorio | Dado: dispari = l'amuleto scelto |
| Semipiano, Sancta sanctorum | Rune o riti per 7 giorni con i punti ferita temporanei calcolati sul livello |
| Taverna | Rete di spie per 7 giorni |
| Sede della gilda | L'incarico della gilda scelta (fornai 500 mo o favore, birrai 50 barili, muratori mura gratis, carpentieri navali, ladri, avventurieri) |
| Sala della guerra | Luogotenenti (fino a 10, ognuno toglie un dado in attacco) ed esercito (100 guardie o 20 a cavallo per luogotenente), sfamato a 1 mo al giorno per guardia e cavallo: senza oro si scioglie |

Gli ordini con valori scritti a mano (acquisti, vendite, ricerche, creature) si eseguono una volta e poi si azzerano; gli altri si ripetono ogni turno finché non li cambi.

## Eventi

| Evento | Cosa fa l'app |
| --- | --- |
| Occasione straordinaria | Paghi 500 mo e si tira un altro evento (senza ripetere l'occasione), oppure rinunci |
| Visitatori amichevoli | +1d6 × 100 mo |
| Ospite | d4: lettera di raccomandazione nel Forziere, dono di 1d6 × 100 mo, mercenario (+1 difensore fuori dalla caserma) o mostro che al prossimo attacco evita le perdite |
| Scoperta magica | Pozione o pergamena non comune nel Forziere |
| Rifugiati | 2d4 rifugiati, +1d6 × 100 mo; se ne vanno se la magione è attaccata |
| Richiesta d'aiuto | Scegli quanti difensori mandare: 1d6 a testa, con 10 o più ricompensa piena, altrimenti metà e un difensore perso |
| Tesoro | d100 sulla tabella: tipo di oggetto d'arte o magico, nel Forziere |
| Incuria | Turni consecutivi senza ordini (Mantenere conta come ordine): al livello del personaggio i gregari se ne vanno |

## Lasciate al Master (per ora)

- Cosa rivelano le ricerche e quale oggetto esce dalle tabelle della DMG (l'app ne segna il tipo).
- Le prove di Carisma del Teatro e i dettagli narrativi degli incarichi di gilda.
- Quali difensori cadono (caserma, Serraglio o mercenario): l'app toglie il numero, le creature si lasciano andare a mano.
- I benefici dei personaggi fuori dalla magione (amuleti, PF temporanei): l'app li elenca con la scadenza, li usa il giocatore.
- Le mura difensive (250 mo e 10 giorni a quadretto) si segnano con una casella, non si costruiscono sulla mappa.
- La magione nuova parte con due strutture di base gratuite (una Angusta e una Spaziosa): la magione d'esempio è già costruita.
- Specie, carattere e stranezze dei gregari sono spunti nostri per il gioco di ruolo, non regole.
