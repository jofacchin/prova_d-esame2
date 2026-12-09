# CLAUDE.md

Monorepo per la simulazione d'esame **"Academy aziendale: gestione di percorsi formativi interni"**. Nasce da una copia dell'app fatta in classe ("Richiesta e approvazione di permessi lavorativi"), che l'utente sta trasformando per la nuova traccia: backend, database e frontend sono già quelli nuovi.
Rispondi sempre in **italiano**. L'utente deve saper spiegare ogni passaggio all'esame.

La traccia completa è in `traccia-esame.md`. Prima di modificare qualcosa leggi anche `README.md`, `api/server.js`, `db/schema.sql` e `db/seed.sql`.

## Struttura

- `docker-compose.yml` (root): `postgres:17` (container `app-permessi-postgres`, porta 5433 sul computer → 5432 nel container, impostata da `POSTGRES_PORT=5433` nel `.env`; `DATABASE_URL` usa `localhost:5433`) e `pgadmin4:9` (container `app-permessi-pgadmin`, http://localhost:5050, senza login, server "permessi (Docker)" già configurato da `db/pgadmin/servers.json`).
  - Nello stesso container ci sono due database, utente `utente_app`: `permessi` (il progetto vecchio, **all'utente serve ancora**) e `corsi` (quello nuovo, usato dall'API). I dati stanno nel volume Docker `pgdata`, non sul disco.
  - **Mai `docker compose down -v`**: cancella il volume con tutti e due i database. L'init automatico di compose (`01_schema.sql`, `02_seed.sql`) riguarda solo `permessi` e il volume vuoto.
  - Il database `corsi` si carica a mano (comandi nel README, "Come avviare il progetto"): `docker exec -i app-permessi-postgres psql -U utente_app -d corsi < db/schema.sql`, poi lo stesso con `db/seed.sql`. `schema.sql` fa `DROP TABLE` e riparte da zero.
  - Sicurezza: porte pubblicate solo su `127.0.0.1` (pgAdmin è senza login, non deve essere raggiungibile dalla rete locale), `security_opt: no-new-privileges:true` su entrambi. pgAdmin ascolta sulla 5050 dentro il container (`PGADMIN_LISTEN_PORT`): con no-new-privileges l'immagine non usa la 80 ma passa da sola alla 8080 (verificato), quindi la porta va fissata.
  - Nessun valore predefinito né segnaposto (richiesta dell'utente): compose legge il `.env` in root (`POSTGRES_USER`, `POSTGRES_DB`, `POSTGRES_PASSWORD`, `PGADMIN_EMAIL`, `PGADMIN_PASSWORD`, obbligatori con `${VAR:?...}`) e senza non parte. `.env.example` in root e `api/.env.example` hanno i segreti vuoti. La password in `DATABASE_URL` di `api/.env` deve coincidere con `POSTGRES_PASSWORD`; cambiarla su un volume esistente richiede `ALTER USER`.
- `api/`: backend Express 5 in ESM, Node 24, con `pg`, `bcryptjs` (costo 12) e `jsonwebtoken`. Si avvia con `cd api && npm run dev` (`node --watch-path=server.js --watch-path=src --env-file=.env server.js`), porta 3000.
  - Niente `--watch` semplice: su macOS con Node 24 scambiava per "modificati" i file di `node_modules/iconv-lite` caricati alla prima richiesta e riavviava il server a ogni chiamata (proxy di Vite → 502). Con `--watch-path` si guardano solo `server.js` e `src/`; dopo modifiche a `.env` o `package.json` il server va riavviato a mano.
  - In `api/.env` ci sono `DATABASE_URL` (…/corsi; con …/permessi si torna al database vecchio), `PORT`, `JWT_SECRET` (minimo 32 caratteri, altrimenti il server non parte) e `JWT_EXPIRES_IN=1h`. `api/.env.example` è allineato.
- `api/mock/mock.http`: richieste per l'estensione REST Client di VS Code (`humao.rest-client`).
  - Variabili tutte in testa, senza commenti; commenti ridotti all'osso (solo titoli `###` e `# @name`): niente righe tra il corpo di una richiesta e il `###` successivo, perché REST Client le spedirebbe nel corpo.
  - Contiene register (email con `{{$timestamp}}`), login dipendente (`# @name login` → `@token`), `/utenti/me` con e senza token, login referente (`# @name loginReferente` → `@tokenReferente`), categorie, tutto il ciclo delle assegnazioni (`# @name nuovaAssegnazione` → `@idAssegnazione`; `# @name assegnazioneDaAnnullare`), il catalogo corsi (`# @name nuovoCorso`, usato direttamente come `{{nuovoCorso.response.body.id}}`), dipendenti e statistiche, ognuno con i casi di errore (400, 401, 403, 404, 409).
  - Va lanciato dall'alto in basso: i dati che crea vengono cancellati dalle richieste stesse. Le register restano nel database.
- `frontend/`: React 19 + React Router 7, con Vite 8 (`@vitejs/plugin-react`). Si avvia con `cd frontend && npm run dev`, porta 5173.
  - `vite.config.js` fa da proxy: `/api` → `http://localhost:3000`, quindi il frontend usa percorsi relativi (`fetch('/api/...')`) e il backend non ha CORS.
  - `src/main.jsx` fa il render di `<App />` dentro `StrictMode` e `BrowserRouter`. `src/App.jsx`: `/` → `Login`, `/registrazione` → `Registrazione`, `/dipendente` → `PaginaDipendente`, `/referente` → `PaginaReferente`, `/referente/corsi` → `PaginaCorsi`, `/referente/dipendenti` → `PaginaDipendenti`, `/referente/statistiche` → `PaginaStatistiche`. Le rotte riservate sono avvolte da `RottaProtetta ruolo="..."`, che legge ruolo e `exp` dal payload del JWT (solo comodità: la protezione vera è nel backend).
  - I componenti li scrive l'utente con il mio aiuto; il codice del frontend è commentato passo per passo (richiesta dell'utente). `Login.jsx` salva il token in `localStorage` (`token`) e va a `/referente` o `/dipendente`. `Login` e `Registrazione` condividono `stiliAccesso.js`; le pagine dopo il login condividono `stiliPagine.js`.
  - Schema comune delle pagine: stato, `useEffect` con la fetch (`[filtri]` dove ci sono filtri, con `URLSearchParams` per la query string), 401 → via il token e al login, errori del backend mostrati da `dati.errore`, righe aggiornate con `map`/`filter` senza ricaricare.
  - Componenti: `TabellaAssegnazioni` (props `mostraDipendente`, `mostraBottoneCompleta`/`onCompleta`/`onDettaglio` per il dipendente, `mostraBottoniReferente`/`onModifica`/`onAnnulla`/`onElimina` per il referente), `FiltriAssegnazioni` (prop `referente`: tendine diverse per i due ruoli), `FormAssegnazione` e `FormCorso` (creano o modificano: prop `assegnazione`/`corso` null o la riga; nella pagina hanno `key` per ricrearli), `DettaglioAssegnazione`, `TabellaCorsi`, `MenuReferente` (NavLink + Esci). `Bottoni` è il componente dell'utente (varianti `primario`, `secondario`, `fantasma`, `pericolo`, `abbinato`, `fantasmino`).
  - `index.css` toglie il margine del body. Icone da `lucide-react`. Niente axios: si usa `fetch`. Il controllo di compilazione si fa con `./node_modules/.bin/vite build --outDir <cartella temporanea>`.
  - Sulla 5173 a volte gira il Vite di un altro progetto dell'utente (`~/prova_finale`): in quel caso avviare con `npx vite --port 5174`.
- `architettura.svg` (root, mostrata nel README): sviluppo con Docker (una VM Linux su macOS con i container postgres e pgadmin, API fuori da Docker, frontend futuro tratteggiato), viaggio di `PUT /api/richieste/7/approva` in 11 passi (progetto vecchio, da aggiornare), produzione ipotetica su VPS (firewall, reverse proxy HTTPS, rete interna di compose). Se cambiano compose, middleware o livelli, aggiornala.
- `docs/`: spiegazioni per gli studenti, che conoscono le basi dei database. Parlano ancora del progetto vecchio (richieste e permessi): da aggiornare o sostituire.
  - `query-seed-richieste.md` spiega l'`INSERT ... SELECT` delle richieste del seed vecchio. Il seed nuovo usa lo stesso schema (`VALUES` + `JOIN` su email e titolo) per corsi e assegnazioni: il file va riscritto su quelle query.
  - `docker.md` spiega Docker agli studenti: problema risolto, immagine/container/volume, container ≠ VM, avvio e arresto, `.env` e `${VAR:?}`/`${VAR:-…}`, ogni voce di `docker-compose.yml`, rete implicita di compose. Se cambi il compose, aggiornalo.
  - `design-pattern-api.md` descrive i pattern del backend (livelli, Repository, Service Layer, middleware, Factory, Singleton, DTO, ErroreHttp, Observer, ...) con estratti del codice. Se cambi l'architettura di `api/src/`, aggiornalo.
- `traccia-esame.md`: la traccia. `README.md`: avvio, credenziali, cosa è stato fatto, scelte da motivare, stato e cose da fare.
- `.gitignore` in root: `node_modules/`, `.env`, `dist/`.

## Database `corsi` (`db/schema.sql`)

- `utenti`: `utente_id`, `nome`, `cognome`, `email` (`UNIQUE`, distingue maiuscole e minuscole), `password_hash`, `ruolo` (`Dipendente` | `Referente`, default `Dipendente`), `data_creazione`.
- `categorie_corso`: `categoria_id`, `descrizione` (unica): Formazione (1), Aggiornamento (2), Recupero (3).
- `corsi`: `corso_id`, `titolo` (unico, max 100), `descrizione` (max 500), `categoria_id`, `durata_ore` (> 0), `obbligatorio`, `attivo`.
- `assegnazione_corso`: `assegnazione_id`, `corso_id` (senza ON DELETE: un corso con assegnazioni non si cancella, errore 23503), `utente_id` (ON DELETE CASCADE), `data_assegnazione` (DATE, default oggi), `data_scadenza`, `stato` (`Assegnato` | `Completato` | `Scaduto` | `Annullato`), `data_completamento`, `utente_assegnatario_id` (il referente, ON DELETE SET NULL).
  - CHECK: scadenza e completamento non prima dell'assegnazione; `Completato` ⇔ `data_completamento` presente.
  - "Scaduto" non si salva: si calcola nelle query (`Assegnato` + scadenza passata).
- Seed: 8 utenti, tutti con password `Password123!`.
  - Referenti: `laura.bianchi@azienda.example` (id 1), `marco.ferri@azienda.example` (id 2).
  - Dipendenti: `mario.rossi` (id 3), `giulia.verdi`, `luca.esposito`, `sara.colombo`, `paolo.ricci`, `elena.marino` (id 8, senza assegnazioni), tutti `@azienda.example`.
  - 10 corsi (gli id non seguono l'ordine del seed: 1 "Inglese tecnico" e 2 "Comunicazione efficace" sono disattivati); 21 assegnazioni tra agosto e dicembre 2026. Mario ne ha 6 che coprono tutti i casi (completata, assegnata, scaduta, annullata).

## Architettura del backend (`api/`)

- `server.js`: solo avvio, `logChiamate`, `express.json()`, `src/routes/index.js` montato su `/api`, `rottaNonTrovata` e `gestioneErrori`. Il vecchio playground (salute, esempi hash, ricerche, esercizi 501) è stato eliminato su richiesta dell'utente; `ESEMPI_VULNERABILI` non esiste più.
- `src/` a livelli. I commenti spiegano cosa fa ogni parte, senza numeri di passo né indicazioni su cosa fare (richiesta dell'utente):
  - `config/env.js` (controlli su `DATABASE_URL` e `JWT_SECRET`, oggetto `config`), `config/db.js` (`pool`);
  - `routes/` → `controllers/` (leggono `req`, chiamano il service, scrivono la risposta; `leggiId` sui parametri) → `services/` (validazione e regole di business, lanciano `ErroreHttp(stato, messaggio)`) → `repositories/` (solo SQL parametrizzato);
  - `middlewares/`: `logChiamate`, `autenticazione.js` (`autentica`, `richiediRuolo`, `soloReferenti`, `soloDipendenti`: 403 se il ruolo è sbagliato), `gestioneErrori.js` (traduce `ErroreHttp` in `{ errore }`);
  - `utils/`: `ErroreHttp`, `password.js` (bcrypt costo 12), `token.js` (`firmaToken`, `verificaToken`, solo HS256), `validazione.js` (`leggiId`, `isIdValido`, `isDataValida`, `leggiFiltroId` per i filtri della query string).
- Filtri opzionali con `($1::int IS NULL OR colonna = $1)`. COUNT/SUM arrivano da `pg` come testo: si convertono con `Number()`.
- Le DATE escono come testo `AAAA-MM-GG` grazie a `to_char` nel repository (evita lo slittamento di fuso orario nel JSON).

## API

- `POST /api/utenti/register`: `{ nome, cognome, email, password }`, validati. Il ruolo non viene mai preso dal client. 201 `{ id, nome, cognome, email, ruolo }`, 409 se l'email esiste già.
- `POST /api/utenti/login`: cerca con `lower(email) = lower($1)`. 200 `{ token, utente: { id, email, ruolo } }`, 401 "Credenziali non valide". Payload JWT `{ sub, ruolo }`.
- `GET /api/utenti/me` (autenticata): `{ id, nome, cognome, email, ruolo }`.
- `GET /api/categorie` (autenticata): `[{ id, descrizione }]` in ordine alfabetico.
- `GET /api/utenti/dipendenti` (solo referenti): elenco dei dipendenti `[{ id, nome, cognome, email, ruolo }]`.
- `/api/assegnazioni-corsi` (tutte autenticate). Un'assegnazione è `{ id, dataAssegnazione, dataScadenza, dataCompletamento, stato, corso: { id, titolo, descrizione, durataOre, obbligatorio }, categoria: { id, descrizione }, dipendente: { id, nome, cognome }, referenteId }`.
  - `GET /`: filtri `stato`, `categoriaId`, `corsoId`, `scadenzaEntro` (AAAA-MM-GG), `utenteId`. Il dipendente vede sempre e solo le proprie (il suo `utenteId` viene dal token), il referente tutte.
  - `GET /:id`: 404 se non esiste o è di un altro dipendente.
  - `POST /` (solo referenti): `{ corsoId, utenteId, dataScadenza }`, 201. Corso esistente e attivo, utente esistente e `Dipendente`, scadenza non prima di oggi (400 altrimenti).
  - `PUT /:id` (solo referenti): stessi campi; solo se ancora aperta (409). Un corso disattivato è ammesso solo se non cambia.
  - `DELETE /:id` (solo referenti): 204.
  - `PUT /:id/completa` (solo dipendenti, solo le proprie): `stato = 'Completato'`, `data_completamento = oggi`. Vale anche per le scadute.
  - `PUT /:id/annulla` (solo referenti): `stato = 'Annullato'`.
  - Su un'assegnazione già chiusa: 409 "L'assegnazione è già chiusa (stato X)". Gli UPDATE hanno `AND stato = 'Assegnato'` nella query e controllano `rowCount`, così due chiamate contemporanee non la chiudono due volte.
- `/api/corsi` (tutte solo referenti). Un corso è `{ id, titolo, descrizione, categoria: { id, descrizione }, durataOre, obbligatorio, attivo }`.
  - `GET /`: filtri `categoriaId` e `attivo` (`true`/`false`, altrimenti 400). `GET /:id`.
  - `POST /`: `{ titolo, descrizione, categoriaId, durataOre, obbligatorio }`, 201; `PUT /:id`: gli stessi più `attivo`. Titolo doppio (23505) → 409.
  - `DELETE /:id`: 204; 409 se il corso ha assegnazioni (23503). `PUT /:id/disattiva`.
- `GET /api/statistiche/academy` (solo referenti): righe `{ mese, categoria, categoriaId, numeroAssegnazioni, numeroCompletamenti, percentualeCompletamento }` per mese di assegnazione e categoria, annullate escluse, percentuale a 2 decimali. Filtri `mese`, `meseDa`, `meseA` (AAAA-MM; `meseDa > meseA` → 400), `categoriaId`, `utenteId`.

## Regole di lavoro

- Niente `HASH_FITTIZIO`: il login risponde subito 401 se l'email non esiste. È una scelta dell'utente, non riproporla.
- Query sempre parametrizzate, mai `SELECT *`, mai password, hash o token nei log o nelle risposte.
- Validazione server-side di ogni input.
- Le rotte con un percorso fisso (es. `/me`, `/dipendenti`) vanno dichiarate prima di quelle con parametro (`/:id`).
- Quando fai test, non fermare il `npm run dev` dell'utente: usa un'istanza temporanea con `PORT=3001` e poi chiudila. Se crei dati di prova, usa un database temporaneo (`CREATE DATABASE` nello stesso container, poi `DROP DATABASE`) o cancellali alla fine.
- Quando aggiungi endpoint, aggiorna `api/mock/mock.http` e la sezione "Stato del progetto" del `README.md`. Tieni aggiornato anche questo file.
- Se trovi problemi fuori dal compito, segnalali senza correggerli.
- App didattica per la simulazione dell'esame di Stato: usa solo ciò che è stato fatto a lezione. Niente `CREATE INDEX` nello schema (scelta dell'utente); va bene che l'app non sia perfetta.
- Non fare commit se l'utente non lo chiede.
- Mai `docker compose down -v` (vedi sopra).
- Nel frontend non toccare i commenti dell'utente (`PASSO 1`, `PASSO 2`, ...).

## Problemi aperti (segnalati, non ancora corretti)

- Il gestore degli errori fa `console.error(err)`: un errore di PostgreSQL può contenere l'email nel campo `detail`.
- La register accetta `Mario.Rossi@…` anche se esiste `mario.rossi@…` (UNIQUE distingue le maiuscole), ma il login cerca con `lower()`: con due righe uguali a meno delle maiuscole il login prende una delle due a caso.
- bcrypt usa solo i primi 72 byte della password e non c'è un limite massimo di lunghezza.

## Prossimi passi (dalla traccia, elenco completo nel README)

1. Provare il frontend nel browser con i due ruoli.
2. Aggiornare `docs/` e `architettura.svg`.
3. Facoltativi: Swagger, rinominare container e database in "corsi", deployment.
