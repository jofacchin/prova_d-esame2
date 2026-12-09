# Academy aziendale: gestione di percorsi formativi interni

Progetto per la simulazione della prova d'esame. La traccia completa è in [traccia-esame.md](traccia-esame.md).

Il progetto nasce da una copia dell'app fatta in classe, **"Richiesta e approvazione di permessi lavorativi"**, e la stiamo trasformando per la nuova traccia. Il backend e il database sono già quelli nuovi; il frontend usa ancora i nomi vecchi (`richieste`, `Responsabile`, ...). Nel codice del backend e del database ci sono commenti che spiegano cosa fa ogni parte.

## Struttura

| Cartella / file | Cosa contiene |
|---|---|
| `docker-compose.yml` | PostgreSQL 17 (container `app-permessi-postgres`, porta 5433) e pgAdmin (http://localhost:5050) |
| `db/schema.sql` | Le tabelle del nuovo database: `utenti`, `categorie_corso`, `corsi`, `assegnazione_corso` |
| `db/seed.sql` | I dati di prova |
| `api/` | Backend Express 5 (Node 24) a livelli: routes → controllers → services → repositories |
| `api/mock/mock.http` | Richieste di prova per l'estensione REST Client di VS Code |
| `frontend/` | Frontend React 19 + Vite (ancora quello del progetto dei permessi) |
| `docs/` | Spiegazioni (Docker, design pattern, query del seed): ancora riferite al progetto vecchio |

## Come avviare il progetto

Il database nuovo si chiama `corsi` e sta **nello stesso container** del database vecchio `permessi`, che resta intatto. Un solo server PostgreSQL può contenere più database.

> Non usare mai `docker compose down -v`: `-v` cancella il volume con tutti e due i database.

1. Apri **Docker Desktop** e aspetta che risulti in esecuzione.
2. Vai nella cartella del progetto (le virgolette servono per l'apostrofo nel nome):
   ```
   cd ~/Desktop/"prova_d'esame2"
   ```
3. Accendi i container (a ogni riavvio; non cancella niente):
   ```
   docker compose up -d
   ```
4. **Solo la prima volta**, crea il database `corsi`:
   ```
   docker exec -i app-permessi-postgres psql -U utente_app -d permessi -c "CREATE DATABASE corsi"
   ```
5. Crea tabelle e dati, prima lo schema e poi il seed. Si rilanciano tutti e due ogni volta che cambi `schema.sql` o `seed.sql`:
   ```
   docker exec -i app-permessi-postgres psql -U utente_app -d corsi < db/schema.sql
   docker exec -i app-permessi-postgres psql -U utente_app -d corsi < db/seed.sql
   ```
6. Controlla che ci siano 4 tabelle:
   ```
   docker exec -i app-permessi-postgres psql -U utente_app -d corsi -c "\dt"
   ```
7. In `api/.env` la fine di `DATABASE_URL` deve essere `/corsi` (con `/permessi` torni al database vecchio).
8. Avvia il backend (dopo ogni modifica a `.env` va fermato con Ctrl + C e riavviato):
   ```
   cd api
   npm run dev
   ```
9. Prova le API: apri `api/mock/mock.http` in VS Code e clicca **Send Request** sopra una richiesta. Dal browser non si può: la barra degli indirizzi fa solo richieste GET, il login è una POST.

## Credenziali di test

Tutti gli utenti hanno la password `Password123!`.

| Ruolo | Email |
|---|---|
| Referente | `laura.bianchi@azienda.example`, `marco.ferri@azienda.example` |
| Dipendente | `mario.rossi`, `giulia.verdi`, `luca.esposito`, `sara.colombo`, `paolo.ricci`, `elena.marino` (senza assegnazioni), tutti `@azienda.example` |

## Cosa abbiamo fatto

### 7 dicembre: le API di registrazione e login

- Abbiamo seguito il percorso di una richiesta di login nel backend e l'abbiamo annotato con dei commenti.
- Abbiamo scoperto che il database era cambiato: la tabella `utenti` ha le stesse colonne di prima, ma il ruolo ora è `Referente` invece di `Responsabile`.
- Risultato: registrazione e login funzionano già con il nuovo database. Chi si registra diventa sempre `Dipendente`, perché il ruolo non viene mai preso dal browser ma dal `DEFAULT` della tabella. Vanno cambiati solo i due punti che confrontano il nome del ruolo: il middleware e `Login.jsx`.

### 8 dicembre: database nuovo, traccia e piano di lavoro

- Il nome del ruolo è stato sostituito in tutto il progetto (`Responsabile` → `Referente`). Abbiamo corretto i commenti che dopo la sostituzione non avevano più senso ("'Referente', non 'Referente'").
- Abbiamo riletto `seed.sql`, `autenticazione.js` e i file delle richieste, scrivendo nei commenti cosa cambiare.
- Nel service delle richieste abbiamo trovato **due errori che lo mandano in crash**: usa `corsoRepository`, che non è importato, e in `modifica` legge `richiesta.stato`, una variabile che non esiste.
- Per tenere anche il database vecchio abbiamo scelto di creare il database `corsi` **nello stesso container** invece di un secondo container su un'altra porta: è più semplice e non serve cambiare `docker-compose.yml`. I comandi sono nella sezione "Come avviare".
- Abbiamo trascritto la traccia in [traccia-esame.md](traccia-esame.md).
- Abbiamo riscritto i commenti seguendo la traccia: stati, campi, rotte e regole di sicurezza.

### 8–9 dicembre: il backend della traccia

- Nuova tabella `assegnazione_corso` e seed con 21 assegnazioni che coprono tutti i casi (assegnate, completate, scadute, annullate).
- API delle assegnazioni (`/api/assegnazioni-corsi`): elenco con filtri, dettaglio, crea, modifica, elimina, completa, annulla. Il codice vecchio delle richieste (`approva`, `rifiuta`, `daApprovare`, ...) è stato eliminato.
- API del catalogo corsi (`/api/corsi`), elenco dei dipendenti (`/api/utenti/dipendenti`) e statistiche (`/api/statistiche/academy`).
- Tolti dal codice i commenti di aiuto: restano solo quelli che spiegano cosa fa ogni parte.
- `api/mock/mock.http` riscritto con tutte le API nuove, compresi i casi di errore (400, 401, 403, 404, 409), e provato richiesta per richiesta.

## Dove si trova cosa

| File | Contenuto |
|---|---|
| `db/schema.sql` | Tabelle `utenti`, `categorie_corso`, `corsi`, `assegnazione_corso` con i vincoli |
| `db/seed.sql` | Utenti, categorie, corsi e assegnazioni di prova |
| `utentiRoutes.js`, `utentiController.js`, `utentiService.js`, `utentiRepository.js`, `token.js` | Registrazione, login, `/me`, elenco dipendenti |
| `middlewares/autenticazione.js` | `autentica`, `soloReferenti`, `soloDipendenti` |
| `categorieRepository.js` e file collegati | Elenco delle categorie |
| `assegnazioni*.js` | Assegnazioni: elenco con filtri, dettaglio, crea, modifica, elimina, completa, annulla |
| `corsi*.js` | Catalogo corsi: elenco con filtri, dettaglio, crea, modifica, elimina, disattiva |
| `statistiche*.js` | `GET /api/statistiche/academy` |
| `routes/index.js` | Monta i gruppi di rotte sotto `/api` |
| `frontend/src/Login.jsx` | Dopo il login manda il referente alla sua pagina |

## Scelte da saper motivare

- **"Scaduto" si calcola e non si salva.** Nella query, un'assegnazione con stato "Assegnato" e scadenza passata viene mostrata come "Scaduto". Così il dato non diventa vecchio con il passare dei giorni e non serve aggiornare il database ogni giorno.
- **Un solo elenco con filtri.** La condizione `($1 IS NULL OR colonna = $1)` disattiva il filtro quando il parametro è vuoto. La query resta parametrizzata.
- **Il dipendente vede solo le proprie assegnazioni.** Il service gli impone sempre il suo id dal token, anche se nell'indirizzo prova a scrivere `?utenteId=...`. Per un'assegnazione di un altro dipendente risponde 404 e non 403, così non si scopre nemmeno che quell'id esiste.
- **I ruoli si controllano nel backend**, nelle rotte con `soloReferenti` e `soloDipendenti`. La traccia dice che nascondere un bottone nel frontend non basta.
- **"Un corso con assegnazioni non si elimina" lo garantisce il database**, con la chiave esterna `corso_id`. Il service traduce l'errore 23503 in 409.
- **Gli UPDATE hanno `AND stato = 'Assegnato'` nella query**, così due chiamate contemporanee non chiudono due volte la stessa assegnazione.
- **Annullare ed eliminare sono diversi.** Annullare tiene la riga nello storico con stato "Annullato"; eliminare la cancella, per esempio se l'assegnazione è stata fatta per errore.
- **Un corso scaduto si può ancora completare.** La data di completamento mostra il ritardo.
- **Statistiche:** il mese è quello di assegnazione e le assegnazioni annullate non si contano.
- **La registrazione è aperta e crea sempre un Dipendente.** La traccia dice "nessuna API pubblica prevista" ma mette `register` tra gli esempi. L'alternativa è far creare gli utenti solo al referente.

## Stato del progetto

| Parte | Stato |
|---|---|
| Registrazione, login, `/api/utenti/me` | Funzionano con il nuovo database |
| `/api/categorie` | Funziona |
| `/api/assegnazioni-corsi` | Funziona: elenco con filtri, dettaglio, crea, modifica, elimina, completa, annulla |
| `/api/corsi` | Funziona, solo referenti: elenco con filtri, dettaglio, crea, modifica, elimina (409 se ha assegnazioni), disattiva |
| `/api/utenti/dipendenti` | Funziona, solo referenti |
| `/api/statistiche/academy` | Funziona, solo referenti: per mese e categoria, filtri mese, meseDa/meseA, categoriaId, utenteId |
| `api/mock/mock.http` | Aggiornato: tutte le API nuove con i casi di errore. Va lanciato dall'alto in basso (prima i due login, poi "Nuova assegnazione") |
| Frontend | Ancora quello del progetto dei permessi |

## Cosa manca da fare

### Backend
- [x] `soloReferenti`.
- [x] Tabella `categorie_corso` in `categorieRepository.js`.
- [x] Assegnazioni (repository, service, controller, rotte, montaggio su `/api/assegnazioni-corsi`).
- [x] API del catalogo corsi, con filtri per categoria e attivo/non attivo, disattivazione e 409 sull'eliminazione di un corso con assegnazioni.
- [x] Elenco dei dipendenti per il referente.
- [x] Statistiche per mese e categoria, con percentuale e filtri per mese, categoria e dipendente.
- [ ] Decidere se la registrazione resta aperta a tutti o diventa solo per i referenti.
- [x] Eliminare il codice vecchio rimasto: `daApprovare`, `approva`, `rifiuta`, `eliminaInAttesa`, motivazione.
- [x] Provare ogni API con `mock.http`, compresi i casi di errore: 400, 401, 403, 404, 409.

### Frontend
- [ ] Dopo il login, il referente va su `/referente`; aggiornare le `Route` in `App.jsx`.
- [ ] Dashboard diversa per ruolo, con un menu per raggiungere le pagine.
- [ ] Proteggere le pagine riservate: senza token o con il ruolo sbagliato si torna al login.
- [ ] **Area dipendente:**
  - elenco dei corsi assegnati, con titolo, categoria, durata, data di assegnazione, scadenza, stato e completamento;
  - filtri per stato, categoria e scadenza;
  - dettaglio di un corso assegnato;
  - bottone "Segna come completato";
  - viste dei corsi completati e di quelli non completati o scaduti.
- [ ] **Area referente:**
  - catalogo corsi: elenco con filtri, creazione, modifica, disattivazione, eliminazione;
  - assegnazioni: elenco con filtri per dipendente, corso, categoria e stato; creazione con le tendine di dipendenti e corsi attivi; modifica, annullamento, eliminazione;
  - elenco dei dipendenti;
  - pagina statistiche con filtri e tabella (un grafico è facoltativo).
- [ ] Messaggi di errore, di conferma e di caricamento; validazione dei form; stati mostrati in modo chiaro.
- [ ] Rinominare i componenti vecchi (`PaginaResponsabile`, `TabellaRichieste`, `FormNuovaRichiesta`) e cambiare le `fetch` da `/api/richieste` a `/api/assegnazioni-corsi`.

### Documentazione e consegna
- [x] Aggiornare `api/mock/mock.http` con tutte le API nuove. È lo strumento di test delle API richiesto dalla traccia; in alternativa si può usare Swagger.
- [ ] Tenere aggiornato questo README (sezione "Stato del progetto") a ogni passo.
- [x] Aggiornare `CLAUDE.md` con il progetto nuovo.
- [ ] Aggiornare o sostituire i file in `docs/` e `architettura.svg`, che parlano ancora di richieste e permessi.
- [ ] Facoltativo: rinominare container e database in "corsi" in `docker-compose.yml`, `.env`, `api/.env` e `db/pgadmin/servers.json`.
- [ ] Facoltativo, vale punti in più: deployment su un server pubblico, con nome e cognome nell'URL.
- [ ] Per la consegna: credenziali di test (sono in questo README), istruzioni per l'avvio e codice sorgente.

### Problemi già noti, non ancora corretti
- Ogni "Registrazione" lanciata da `mock.http` aggiunge un utente Anna Gallo al database `corsi`, che resta lì.
- Il gestore degli errori fa `console.error(err)`: un errore di PostgreSQL può contenere l'email.
- La registrazione accetta `Mario.Rossi@...` anche se esiste già `mario.rossi@...`, ma il login non distingue maiuscole e minuscole.
- bcrypt usa solo i primi 72 byte della password e non c'è un limite massimo di lunghezza.
