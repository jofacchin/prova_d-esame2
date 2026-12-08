# Design pattern nel backend (`api/`)

Questo documento descrive i pattern usati nel backend dell'app permessi: per ognuno spiega **che cos'è**, **dove si trova** nel codice e **quale problema risolve**.

Non tutti sono pattern "da manuale" (quelli del libro della *Gang of Four*): alcuni sono pattern architetturali, altri nascono dal modo in cui funzionano Express e i moduli JavaScript.

## Indice

1. [Architettura a livelli](#1-architettura-a-livelli)
2. [Repository](#2-repository)
3. [Service Layer](#3-service-layer)
4. [MVC senza la View](#4-mvc-senza-la-view)
5. [Chain of Responsibility (middleware)](#5-chain-of-responsibility-middleware)
6. [Factory](#6-factory)
7. [Singleton](#7-singleton)
8. [Front Controller](#8-front-controller)
9. [DTO e Mapper](#9-dto-e-mapper)
10. [Eccezione personalizzata e gestione centralizzata degli errori](#10-eccezione-personalizzata-e-gestione-centralizzata-degli-errori)
11. [Observer](#11-observer)
12. [Tecniche più piccole](#12-tecniche-più-piccole)
13. [Cosa manca: Dependency Injection](#13-cosa-manca-dependency-injection)

---

## 1. Architettura a livelli

**Che cos'è.** Il codice è diviso in strati sovrapposti. Ogni strato ha un solo compito e parla solo con quello immediatamente sotto.

```
richiesta HTTP
     │
     ▼
routes/         quale URL va a quale funzione, quali middleware applicare
     │
     ▼
controllers/    legge req (parametri, corpo, utente) e scrive res (stato, JSON)
     │
     ▼
services/       validazione e regole di business: chi può fare cosa
     │
     ▼
repositories/   query SQL parametrizzate
     │
     ▼
PostgreSQL
```

**Dove.** Le cartelle `api/src/routes`, `controllers`, `services` e `repositories`.

**Esempio: `PUT /api/richieste/:id/approva`.**

| Livello | File | Cosa fa |
|---|---|---|
| Route | `routes/richiesteRoutes.js` | `router.put('/:id/approva', soloResponsabili, richiesteController.approva)` |
| Controller | `controllers/richiesteController.js` | legge l'id da `req.params`, chiama il service, risponde con il JSON |
| Service | `services/richiesteService.js` | controlla che la richiesta esista e sia "In attesa", altrimenti 404 o 409 |
| Repository | `repositories/richiesteRepository.js` | esegue l'`UPDATE` |

**Problema che risolve.** Senza livelli, una sola funzione dentro `app.put(...)` mescolerebbe HTTP, regole e SQL. Con i livelli:

- sai dove cercare: un errore SQL sta nel repository, una regola sbagliata nel service;
- puoi cambiare un livello senza toccare gli altri, per esempio cambiare database toccando solo i repository;
- i file restano corti e leggibili.

---

## 2. Repository

**Che cos'è.** Un oggetto (qui un modulo) che nasconde l'accesso ai dati dietro funzioni con nomi parlanti. Chi lo usa chiede "dammi la richiesta 5" e non sa che sotto c'è SQL.

**Dove.** `api/src/repositories/`.

```js
export async function trovaPerId(id) {
  const { rows } = await pool.query(
    `${SELEZIONE_RICHIESTE}
     WHERE r.richiesta_id = $1`,
    [id]
  );
  return rows[0];
}
```

Il service lo usa così, senza vedere alcuna query:

```js
const richiesta = await richiesteRepository.trovaPerId(id);
```

**Problema che risolve.**

- Tutto l'SQL sta in un solo posto, quindi è facile controllare che sia sempre **parametrizzato** (`$1`, `$2`…) e che non ci sia mai un `SELECT *`.
- La stessa query si riusa: `SELEZIONE_RICHIESTE` (la `SELECT` con le `JOIN` su categorie e utenti) è scritta una volta sola e la usano quattro funzioni.
- Il service si legge come una descrizione delle regole, senza SQL in mezzo.

---

## 3. Service Layer

**Che cos'è.** Lo strato che contiene la **logica di business**: le regole del dominio, indipendenti da HTTP e dal database.

**Dove.** `api/src/services/`.

```js
export async function modifica(id, dati, utente) {
  const richiesta = await trovaVisibile(id, utente);
  if (richiesta.utente_id !== utente.id) {
    throw new ErroreHttp(403, 'Puoi modificare solo le tue richieste');
  }
  if (richiesta.stato !== IN_ATTESA) {
    throw new ErroreHttp(409, 'La richiesta è già stata valutata e non può essere modificata');
  }
  ...
}
```

Qui ci sono le regole della traccia: "il dipendente modifica solo le proprie richieste" e "solo se da approvare".

**Problema che risolve.**

- Le regole non sono sparse tra route e query: stanno tutte qui.
- Il service non conosce `req` e `res`, quindi lo stesso codice si potrebbe usare da un'altra interfaccia (uno script, un'altra API) senza modifiche.

---

## 4. MVC senza la View

**Che cos'è.** MVC (Model-View-Controller) separa i dati (Model), la presentazione (View) e il coordinamento (Controller).

**Dove.**

- **Controller**: `api/src/controllers/`.
- **Model**: qui non ci sono classi Model. Il ruolo è diviso tra services (regole) e repositories (dati).
- **View**: non c'è. L'API risponde in JSON e la presentazione la farà il **frontend CSR** (client-side rendering) richiesto dalla traccia.

```js
export async function dettaglio(req, res) {
  res.json(await richiesteService.dettaglio(leggiId(req.params.id), req.utente));
}
```

Il controller fa solo da tramite: estrae i dati dalla richiesta HTTP, chiama il service e trasforma il risultato in risposta.

---

## 5. Chain of Responsibility (middleware)

**Che cos'è.** Una richiesta attraversa una catena di gestori. Ognuno può fare qualcosa e passarla al successivo, oppure fermarla.

**Dove.** I middleware di Express, in `server.js` e in `api/src/routes/richiesteRoutes.js`.

```
logChiamate → express.json() → autentica → soloResponsabili → controller → gestioneErrori
```

In Express "passare al successivo" significa chiamare `next()`; "fermare" significa rispondere senza chiamarlo:

```js
export function autentica(req, res, next) {
  ...
  if (schema !== 'Bearer' || !token) {
    res.set('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ errore: 'Token mancante' });
  }
  ...
  next();
}
```

Il router delle richieste mette `autentica` all'inizio di tutta la catena, poi aggiunge il controllo del ruolo solo dove serve:

```js
router.use(autentica);

router.get('/da-approvare', soloResponsabili, richiesteController.daApprovare);
router.post('/', soloDipendenti, richiesteController.crea);
```

**Problema che risolve.** I controlli trasversali (log, lettura del JSON, autenticazione, ruolo) si scrivono una volta e si applicano a tutte le rotte, invece di ripeterli in ogni controller.

> **Attenzione all'ordine.** I middleware vengono eseguiti nell'ordine in cui sono registrati. Per questo `logChiamate` sta prima di `express.json()` (così registra anche le chiamate con JSON non valido) e `/da-approvare` è dichiarata prima di `/:id`, altrimenti Express tratterebbe la parola "da-approvare" come un id.

---

## 6. Factory

**Che cos'è.** Una funzione che costruisce e restituisce oggetti (qui altre funzioni) configurati in base ai parametri ricevuti.

**Dove.** `richiediRuolo` in `api/src/middlewares/autenticazione.js`.

```js
export function richiediRuolo(...ruoliAmmessi) {
  return (req, res, next) => {
    ...
    if (!ruoliAmmessi.includes(req.utente.ruolo)) {
      return res.status(403).json({ errore: 'Operazione non consentita per il tuo ruolo' });
    }
    next();
  };
}

export const soloResponsabili = richiediRuolo('Responsabile');
export const soloDipendenti = richiediRuolo('Dipendente');
```

`richiediRuolo` non è un middleware: è una **fabbrica di middleware**. Ogni chiamata ne produce uno nuovo che "ricorda" i ruoli ammessi (è una *closure*).

**Problema che risolve.** Senza la factory servirebbero due funzioni quasi identiche, `soloResponsabili` e `soloDipendenti`, che differiscono solo per una stringa. Con la factory la logica è scritta una volta e aggiungere un ruolo costa una riga.

---

## 7. Singleton

**Che cos'è.** Di un certo oggetto esiste una sola istanza in tutta l'applicazione, condivisa da chi la usa.

**Dove.** `api/src/config/db.js` e `api/src/config/env.js`.

```js
export const pool = new pg.Pool({ connectionString: config.databaseUrl });
```

Non serve una classe con `getInstance()`: Node esegue un modulo una sola volta e mette in cache ciò che esporta. I tre repository importano `pool` e ricevono **lo stesso** oggetto.

**Problema che risolve.** Il pool tiene aperte alcune connessioni al database e le riusa. Se ogni repository ne creasse uno suo, le connessioni si moltiplicherebbero fino a superare il limite di PostgreSQL.

---

## 8. Front Controller

**Che cos'è.** Un unico punto d'ingresso riceve tutte le richieste e le smista ai gestori giusti.

**Dove.** `server.js` monta un solo router su `/api`, e `api/src/routes/index.js` lo divide per risorsa:

```js
app.use('/api', rotte);
```

```js
router.use('/utenti', utentiRoutes);
router.use('/categorie', categorieRoutes);
router.use('/richieste', richiesteRoutes);
```

**Problema che risolve.** Il prefisso `/api` e l'elenco delle risorse stanno in un solo posto. Ogni file di route conosce solo i percorsi relativi (`/`, `/:id`, `/da-approvare`).

---

## 9. DTO e Mapper

**Che cos'è.** Un **DTO** (*Data Transfer Object*) è un oggetto pensato solo per trasportare dati verso l'esterno. Il **mapper** è la funzione che converte i dati interni in DTO.

**Dove.** `mappaRichiesta` in `api/src/services/richiesteService.js` e `mappaUtente` in `utentiService.js`.

```js
function mappaRichiesta(richiesta) {
  return {
    id: richiesta.richiesta_id,
    dataInizio: richiesta.data_inizio,
    dataFine: richiesta.data_fine,
    categoria: { id: richiesta.categoria_id, descrizione: richiesta.categoria },
    ...
  };
}
```

| Riga del database | Risposta JSON |
|---|---|
| `richiesta_id: 3` | `id: 3` |
| `data_inizio: '2026-10-29'` | `dataInizio: '2026-10-29'` |
| `categoria_id: 1`, `categoria: 'Ferie'` | `categoria: { id: 1, descrizione: 'Ferie' }` |

**Problema che risolve.**

- Il formato dell'API non dipende dai nomi delle colonne: rinominare una colonna cambia solo il mapper, non il frontend.
- **Sicurezza**: escono solo i campi elencati. Anche se una query leggesse `password_hash`, non finirebbe mai nella risposta.

---

## 10. Eccezione personalizzata e gestione centralizzata degli errori

**Che cos'è.** Gli errori previsti si rappresentano con una classe apposita, che viaggia fino a un unico punto dove diventa una risposta HTTP.

**Dove.** La classe è in `api/src/utils/ErroreHttp.js`:

```js
export class ErroreHttp extends Error {
  constructor(stato, messaggio) {
    super(messaggio);
    this.stato = stato;
  }
}
```

I services la lanciano:

```js
throw new ErroreHttp(404, 'Richiesta non trovata');
```

Un solo middleware, in `api/src/middlewares/gestioneErrori.js`, la trasforma in risposta:

```js
if (err instanceof ErroreHttp) {
  return res.status(err.stato).json({ errore: err.message });
}
```

Express 5 passa in automatico a questo middleware gli errori lanciati dalle funzioni `async`, quindi controllers e services non hanno bisogno di `try/catch`.

**Problema che risolve.**

- Tutte le risposte di errore hanno lo stesso formato `{ errore: "..." }`.
- Il service può dire "questa è una 404" senza conoscere `res`, quindi resta indipendente da HTTP.
- Gli errori **non previsti** (per esempio il database spento) arrivano allo stesso middleware e diventano un 500 generico, senza esporre dettagli interni.

---

## 11. Observer

**Che cos'è.** Un oggetto si "iscrive" a un evento di un altro oggetto e viene avvisato quando l'evento accade.

**Dove.** `api/src/middlewares/logChiamate.js`.

```js
res.on('finish', () => {
  const durataMs = Number(process.hrtime.bigint() - inizio) / 1e6;
  ...
  console.log(`${new Date().toISOString()} ${req.method} ${percorso} ${res.statusCode} ...`);
});
```

Il middleware non può scrivere il log subito, perché non conosce ancora lo stato della risposta. Si iscrive all'evento `finish` di `res` e Node lo avvisa quando la risposta è stata inviata.

**Problema che risolve.** Il log viene scritto una volta sola, con lo stato e la durata reali, senza modificare nessun controller.

---

## 12. Tecniche più piccole

### Fail fast

Se manca una configurazione indispensabile, il server non parte (`api/src/config/env.js`):

```js
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET non è impostata o è troppo corta (minimo 32 caratteri). Vedi .env.example.');
  process.exit(1);
}
```

Meglio un errore chiaro all'avvio che token firmati con un segreto debole scoperti in produzione.

### Guard clause

La validazione controlla un caso alla volta ed esce subito al primo errore, invece di annidare gli `if`:

```js
if (!isDataValida(dataInizio) || !isDataValida(dataFine)) {
  throw new ErroreHttp(400, 'dataInizio e dataFine sono obbligatorie nel formato AAAA-MM-GG');
}
if (dataFine < dataInizio) {
  throw new ErroreHttp(400, 'dataFine non può precedere dataInizio');
}
```

### Aggiornamento condizionato

Controllo e modifica avvengono nella **stessa query**:

```sql
UPDATE richieste_permesso
   SET stato = $2, data_valutazione = now(), utente_valutazione_id = $3
 WHERE richiesta_id = $1 AND stato = 'In attesa'
```

Se due responsabili approvano la stessa richiesta nello stesso istante, solo il primo `UPDATE` trova la riga ancora "In attesa". Il secondo modifica zero righe e il service risponde 409. Con un `SELECT` seguito da un `UPDATE` separato, tutti e due potrebbero leggere "In attesa" e valutare la richiesta due volte.

---

## 13. Cosa manca: Dependency Injection

Con la **Dependency Injection** un modulo riceve dall'esterno gli oggetti di cui ha bisogno, invece di importarli da solo. Qui non è usata: i services importano direttamente i repository.

```js
import * as richiesteRepository from '../repositories/richiesteRepository.js';
```

**Vantaggio della scelta attuale:** il codice è più semplice da leggere e da scrivere.

**Svantaggio:** per un test automatico del service serve un database vero, oppure uno strumento che sostituisca i moduli importati. Con la Dependency Injection basterebbe passare al service un repository finto.

Una versione con Dependency Injection potrebbe essere:

```js
export function creaRichiesteService(richiesteRepository) {
  return {
    async dettaglio(id, utente) { ... richiesteRepository.trovaPerId(id) ... },
  };
}
```

Per un progetto di queste dimensioni la scelta attuale è ragionevole.
