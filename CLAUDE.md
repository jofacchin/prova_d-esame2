# CLAUDE.md

Monorepo dell'app d'esame **"Richiesta e approvazione di permessi lavorativi"**.
Rispondi sempre in **italiano**.

La traccia completa è in `traccia-esame.md`. Prima di modificare qualcosa leggi anche `README.md`, `api/server.js`, `db/schema.sql` e `db/seed.sql`.

## Struttura

- `docker-compose.yml` (root): `postgres:17` (container `app-permessi-postgres`, porta 5433 sul computer → 5432 nel container, impostata da `POSTGRES_PORT=5433` nel `.env`; `DATABASE_URL` usa `localhost:5433`) e `pgadmin4:9` (container `app-permessi-pgadmin`, http://localhost:5050, senza login, server "permessi (Docker)" già configurato da `db/pgadmin/servers.json`).
  - Database `permessi`, utente `utente_app`. I dati stanno nel volume Docker `pgdata`, non sul disco.
  - `db/schema.sql` (montato come `01_schema.sql`) e `db/seed.sql` (`02_seed.sql`) vengono eseguiti solo quando il volume è vuoto.
  - Per ripartire da zero: `docker compose down -v && docker compose up -d`.
  - Sicurezza: porte pubblicate solo su `127.0.0.1` (pgAdmin è senza login, non deve essere raggiungibile dalla rete locale), `security_opt: no-new-privileges:true` su entrambi. pgAdmin ascolta sulla 5050 dentro il container (`PGADMIN_LISTEN_PORT`): con no-new-privileges l'immagine non usa la 80 ma passa da sola alla 8080 (verificato), quindi la porta va fissata.
  - Nessun valore predefinito né segnaposto (richiesta dell'utente): compose legge il `.env` in root (`POSTGRES_USER`, `POSTGRES_DB`, `POSTGRES_PASSWORD`, `PGADMIN_EMAIL`, `PGADMIN_PASSWORD`, obbligatori con `${VAR:?...}`) e senza non parte. `.env.example` in root e `api/.env.example` hanno i segreti vuoti. La password in `DATABASE_URL` di `api/.env` deve coincidere con `POSTGRES_PASSWORD`; cambiarla su un volume esistente richiede `ALTER USER`.
- `api/`: backend Express 5 in ESM, Node 24, con `pg`, `bcryptjs` (costo 12) e `jsonwebtoken`. Si avvia con `cd api && npm run dev` (`node --watch-path=server.js --watch-path=src --env-file=.env server.js`), porta 3000.
  - Niente `--watch` semplice: su macOS con Node 24 scambiava per "modificati" i file di `node_modules/iconv-lite` caricati alla prima richiesta e riavviava il server a ogni chiamata (proxy di Vite → 502). Con `--watch-path` si guardano solo `server.js` e `src/`; dopo modifiche a `.env` o `package.json` il server va riavviato a mano.
  - In `api/.env` ci sono `DATABASE_URL` (…/permessi), `PORT`, `JWT_SECRET` (minimo 32 caratteri, altrimenti il server non parte) e `JWT_EXPIRES_IN=1h`. `api/.env.example` è allineato.
- `api/mock/mock.http`: richieste per l'estensione REST Client di VS Code (`humao.rest-client`).
  - Variabili tutte in testa, senza commenti; commenti ridotti all'osso (solo titoli `###` e `# @name`): niente righe tra il corpo di una richiesta e il `###` successivo, perché REST Client le spedirebbe nel corpo.
  - Contiene register (email con `{{$timestamp}}`), login (`# @name login`, poi `@token = {{login.response.body.token}}`), `/utenti/me` con e senza token, login responsabile (`@tokenResponsabile`), categorie e tutto il ciclo delle richieste (`# @name nuovaRichiesta` → `@idRichiesta`).
- `frontend/`: React 19 + React Router 7, con Vite 8 (`@vitejs/plugin-react`). Si avvia con `cd frontend && npm run dev`, porta 5173.
  - `vite.config.js` fa da proxy: `/api` → `http://localhost:3000`, quindi il frontend usa percorsi relativi (`fetch('/api/...')`) e il backend non ha CORS.
  - `src/main.jsx` fa il render di `<App />` dentro `StrictMode` e `BrowserRouter`; `src/App.jsx` ha le `Routes`: `/` → `Login`, `/registrazione` → `Registrazione`, `/dipendente` → `PaginaDipendente`, `/responsabile` → `PaginaResponsabile`. I componenti li scrive l'utente con il mio aiuto; il codice del frontend è commentato passo per passo (richiesta dell'utente, a differenza del backend). `Login.jsx` fa `fetch('/api/utenti/login')`, salva il token in `localStorage` (`token`) e con `useNavigate` va alla pagina del ruolo. `Login` e `Registrazione` condividono gli stili in `stiliAccesso.js` e si collegano con `<Link>` ("Crea nuovo account" / "Accedi"): sono link, non `Bottoni`. `Registrazione.jsx` fa `POST /api/utenti/register` (nome, cognome, email, password + conferma solo lato browser), poi mostra "Account creato" con il link al login (la register non dà token). Le due pagine caricano `GET /api/richieste` in un `useEffect` con `Authorization: Bearer`, tornano a `/` se manca il token o arriva 401, hanno "Esci" e contatori per stato; condividono gli stili in `stiliPagine.js` e usano `TabellaRichieste.jsx` (props `mostraDipendente`, `mostraBottoniApprova`, `onApprova`, `onRifiuta`: i bottoni sono il `Bottoni` dell'utente, che ora accetta anche `onClick` e `type`). `PaginaResponsabile` ha `valuta(id, azione)`: `PUT /api/richieste/:id/approva|rifiuta` e sostituisce la riga con la richiesta restituita dal backend. `index.css` toglie il margine del body. Icone da `lucide-react`. Niente axios: si usa `fetch`.
  - Sulla 5173 a volte gira il Vite di un altro progetto dell'utente (`~/prova_finale`): in quel caso avviare con `npx vite --port 5174`.
- `architettura.svg` (root, mostrata nel README): sviluppo con Docker (una VM Linux su macOS con i container postgres e pgadmin, API fuori da Docker, frontend futuro tratteggiato), viaggio di `PUT /api/richieste/7/approva` in 11 passi, produzione ipotetica su VPS (firewall, reverse proxy HTTPS, rete interna di compose). Se cambiano compose, middleware o livelli, aggiornala.
- `docs/`: spiegazioni per gli studenti, che conoscono le basi dei database.
  - `query-seed-richieste.md` spiega passo per passo l'`INSERT ... SELECT` delle richieste in `db/seed.sql`. Se cambi quella query, aggiorna anche questo file.
  - `docker.md` spiega Docker agli studenti: problema risolto, immagine/container/volume, container ≠ VM, avvio e arresto, `.env` e `${VAR:?}`/`${VAR:-…}`, ogni voce di `docker-compose.yml`, rete implicita di compose. Se cambi il compose, aggiornalo.
  - `design-pattern-api.md` descrive i pattern del backend (livelli, Repository, Service Layer, middleware, Factory, Singleton, DTO, ErroreHttp, Observer, ...) con estratti del codice. Se cambi l'architettura di `api/src/`, aggiornalo.
- `.gitignore` in root: `node_modules/`, `.env`, `dist/`.

## Database (`db/schema.sql`)

- `utenti`: `utente_id`, `nome`, `cognome`, `email` (`UNIQUE`, distingue maiuscole e minuscole), `password_hash`, `ruolo` (`Dipendente` | `Responsabile`, default `Dipendente`), `data_creazione`.
- `categorie_permesso`: `categoria_id`, `descrizione` (unica).
- `richieste_permesso`: `richiesta_id`, `data_richiesta`, `data_inizio`, `data_fine`, `categoria_id`, `motivazione`, `stato` (`In attesa` | `Approvato` | `Rifiutato`), `utente_id`, `data_valutazione`, `utente_valutazione_id`.
  - Vincoli CHECK: `data_fine >= data_inizio`; "In attesa" ⇔ nessuna valutazione; Approvato/Rifiutato ⇒ `data_valutazione` presente.
- Seed: 8 utenti, tutti con password `Password123!`.
  - Responsabili: `laura.bianchi@azienda.example`, `marco.ferri@azienda.example`.
  - Dipendenti: `mario.rossi`, `giulia.verdi`, `luca.esposito`, `sara.colombo`, `paolo.ricci`, `elena.marino` (quest'ultima senza richieste), tutti `@azienda.example`.
  - 5 categorie; 19 richieste da settembre a dicembre 2026 (11 approvate, 5 in attesa, 3 rifiutate), tra cui una dal 29/10 al 03/11, a cavallo di due mesi.

## Architettura del backend (`api/`)

- `server.js`: solo avvio, `logChiamate`, `express.json()`, `src/routes/index.js` montato su `/api`, `rottaNonTrovata` e `gestioneErrori`. Il vecchio playground (salute, esempi hash, ricerche, esercizi 501) è stato eliminato su richiesta dell'utente; `ESEMPI_VULNERABILI` non esiste più.
- `src/` a livelli, **senza commenti nel codice** (richiesta dell'utente):
  - `config/env.js` (controlli su `DATABASE_URL` e `JWT_SECRET`, oggetto `config`), `config/db.js` (`pool`);
  - `routes/` → `controllers/` (leggono `req`, chiamano il service, scrivono la risposta; `leggiId` sui parametri) → `services/` (validazione e regole di business, lanciano `ErroreHttp(stato, messaggio)`) → `repositories/` (solo SQL parametrizzato);
  - `middlewares/`: `logChiamate`, `autenticazione.js` (`autentica`, `richiediRuolo`, `soloResponsabili`, `soloDipendenti`), `gestioneErrori.js` (traduce `ErroreHttp` in `{ errore }`);
  - `utils/`: `ErroreHttp`, `password.js` (bcrypt costo 12), `token.js` (`firmaToken`, `verificaToken`, solo HS256), `validazione.js` (`leggiId`, `isIdValido`, `isDataValida`).
- Le DATE escono come testo `AAAA-MM-GG` grazie a `to_char` nel repository (evita lo slittamento di fuso orario nel JSON).

## API

- `POST /api/utenti/register`: `{ nome, cognome, email, password }`, validati. Il ruolo non viene mai preso dal client. 201 `{ id, nome, cognome, email, ruolo }`, 409 se l'email esiste già.
- `POST /api/utenti/login`: cerca con `lower(email) = lower($1)`. 200 `{ token, utente: { id, email, ruolo } }`, 401 "Credenziali non valide". Payload JWT `{ sub, ruolo }`.
- `GET /api/utenti/me` (autenticata): `{ id, nome, cognome, email, ruolo }`.
- `GET /api/categorie` (autenticata): `[{ id, descrizione }]` in ordine alfabetico.
- `/api/richieste` (tutte autenticate). Una richiesta è `{ id, dataRichiesta, dataInizio, dataFine, categoria: { id, descrizione }, motivazione, stato, utente: { id, nome, cognome }, dataValutazione, utenteValutazioneId }`.
  - `GET /`: il dipendente vede le proprie, il responsabile tutte.
  - `GET /da-approvare` (solo responsabili): richieste "In attesa", dalla più vecchia.
  - `GET /:id`: 404 se non esiste o è di un altro dipendente.
  - `POST /` (solo dipendenti): `{ dataInizio, dataFine, categoriaId, motivazione }`, 201. Date `AAAA-MM-GG` reali, `dataFine >= dataInizio`, `categoriaId` intero esistente, motivazione non vuota (max 500 caratteri).
  - `PUT /:id`: stessi campi, tutti obbligatori. Solo il proprietario (403 per un responsabile non proprietario, 404 per un altro dipendente) e solo "In attesa" (409).
  - `DELETE /:id`: 204. Il dipendente solo le proprie "In attesa" (409 altrimenti); il responsabile qualsiasi richiesta.
  - `PUT /:id/approva`, `PUT /:id/rifiuta` (solo responsabili): impostano `stato`, `data_valutazione = now()`, `utente_valutazione_id`; 409 se già valutata.
  - Gli UPDATE/DELETE condizionati usano `AND stato = 'In attesa'` nella query, così due chiamate contemporanee non valutano due volte.

## Regole di lavoro

- Niente `HASH_FITTIZIO`: il login risponde subito 401 se l'email non esiste. È una scelta dell'utente, non riproporla.
- Query sempre parametrizzate, mai `SELECT *`, mai password, hash o token nei log o nelle risposte.
- Validazione server-side di ogni input.
- Le rotte con un percorso fisso (es. `/da-approvare`, `/me`) vanno dichiarate prima di quelle con parametro (`/:id`).
- Quando fai test, non fermare il `npm run dev` dell'utente: usa un'istanza temporanea con `PORT=3001` e poi chiudila. Se crei dati di prova nel database, cancellali alla fine.
- Quando aggiungi endpoint, aggiorna `api/mock/mock.http` e la sezione "Stato del progetto" del `README.md`. Tieni aggiornato anche questo file.
- Se trovi problemi fuori dal compito, segnalali senza correggerli.
- App didattica per la simulazione dell'esame di Stato: usa solo ciò che è stato fatto a lezione. Niente `CREATE INDEX` nello schema (scelta dell'utente); va bene che l'app non sia perfetta.
- Non fare commit se l'utente non lo chiede.

## Problemi aperti (segnalati, non ancora corretti)

- Il gestore degli errori fa `console.error(err)`: un errore di PostgreSQL può contenere l'email nel campo `detail`.
- La register accetta `Mario.Rossi@…` anche se esiste `mario.rossi@…` (UNIQUE distingue le maiuscole), ma il login cerca con `lower()`: con due righe uguali a meno delle maiuscole il login prende una delle due a caso.
- bcrypt usa solo i primi 72 byte della password e non c'è un limite massimo di lunghezza.
## Prossimi passi (dalla traccia)

1. Endpoint delle statistiche (solo responsabili): giorni approvati per dipendente e mese, con filtri opzionali. Prima va deciso con l'utente se contare i giorni di calendario o quelli lavorativi e come trattare le richieste a cavallo di due mesi.
2. Poi: pagine e componenti del frontend CSR (la struttura in `frontend/` c'è già), eventuale Swagger, deployment.
