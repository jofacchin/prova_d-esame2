-- =====================================================================
-- Assegnazione corsi in un'azienda: schema del database
-- PostgreSQL 17
--
-- Esecuzione (da eseguire in un database dedicato):
--   psql -U utente_app -d corsi -f db/schema.sql
--
-- ATTENZIONE: lo script elimina e ricrea le tabelle, quindi cancella
-- tutti i dati presenti. Serve a poter ripartire da zero durante lo sviluppo.
-- =====================================================================

-- Passo 1: caricare il NUOVO database "corsi" ACCANTO al vecchio "permessi".
--   Un solo server PostgreSQL (il container app-permessi-postgres, porta 5433)
--   può contenere più database: "permessi" resta com'è, "corsi" si aggiunge.
--
--   NON usare "docker compose down -v": -v cancella il volume pgdata e con lui
--   il database "permessi", che serve ancora.
--
--   Il comando "psql ... -f db/schema.sql" scritto sopra non va bene così:
--   psql non è installato sul Mac, il database è dentro il container.
--   I comandi vanno lanciati dalla cartella del progetto:
--     cd ~/Desktop/"prova_d'esame2"
--   (le virgolette servono per l'apostrofo nel nome della cartella).
--
--   1a. Accendere Docker Desktop, poi il container (a ogni riavvio, non cancella niente):
--         docker compose up -d
--   1b. Creare il database, UNA volta sola ("already exists" = c'è già, va bene):
--         docker exec -i app-permessi-postgres psql -U utente_app -d permessi -c "CREATE DATABASE corsi"
--   1c. Creare tabelle e dati, prima lo schema e poi il seed.
--       Si rilanciano tutti e due ogni volta che si cambia schema.sql o seed.sql:
--         docker exec -i app-permessi-postgres psql -U utente_app -d corsi < db/schema.sql
--         docker exec -i app-permessi-postgres psql -U utente_app -d corsi < db/seed.sql
--       ("<" manda il file del Mac dentro il container.)
--   1d. Controllare: devono esserci 4 tabelle.
--         docker exec -i app-permessi-postgres psql -U utente_app -d corsi -c "\dt"
--   1e. In api/.env cambiare la fine di DATABASE_URL da .../permessi a .../corsi
--       (per tornare al vecchio, rimettere /permessi) e riavviare npm run dev:
--       le modifiche al .env non vengono lette finché il server non riparte.
--
--   Nota: docker-compose.yml monta questo file come 01_schema.sql, ma Docker lo
--   esegue da solo solo quando il volume è vuoto, e nel database POSTGRES_DB
--   ("permessi"). Il volume oggi è già pieno, quindi non succede: per "corsi"
--   lo script si lancia sempre a mano come al punto 1c.

BEGIN;

DROP TABLE IF EXISTS assegnazione_corso;
DROP TABLE IF EXISTS corsi;
DROP TABLE IF EXISTS categorie_corso;
DROP TABLE IF EXISTS utenti;

-- ---------------------------------------------------------------------
-- Utenti
-- La password non viene mai salvata in chiaro: si salva solo l'hash bcrypt.
-- ---------------------------------------------------------------------
-- Passo 2: questa è l'unica tabella che serve a registrazione e login.
--   Le colonne sono le stesse del database vecchio, quindi le query del
--   backend funzionano ancora. Cambia solo il ruolo: ora i valori ammessi sono
--   'Dipendente' e 'Referente' (nel vecchio progetto c'era 'Responsabile'). Il DEFAULT 'Dipendente' fa sì che chi si registra
--   da solo diventi Dipendente; i Referenti si creano nel seed (o con un UPDATE).
CREATE TABLE utenti (
    utente_id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome           VARCHAR(50)  NOT NULL CHECK (btrim(nome) <> ''),
    cognome        VARCHAR(50)  NOT NULL CHECK (btrim(cognome) <> ''),
    email          VARCHAR(100) NOT NULL UNIQUE CHECK (position('@' IN email) > 1),
    password_hash  VARCHAR(255) NOT NULL,
    ruolo          VARCHAR(20)  NOT NULL DEFAULT 'Dipendente'
                   CHECK (ruolo IN ('Dipendente', 'Referente')),
    data_creazione TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- Categorie dei corsi (Formazione, Aggiornamento, Recupero)
-- ---------------------------------------------------------------------
CREATE TABLE categorie_corso (
    categoria_id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    descrizione    VARCHAR(100) NOT NULL UNIQUE CHECK (btrim(descrizione) <> '')
);

-- ---------------------------------------------------------------------
-- Corsi
-- I dati del corso stanno qui una volta sola; le assegnazioni ai
-- dipendenti lo richiamano con corso_id.
-- ---------------------------------------------------------------------
CREATE TABLE corsi (
    corso_id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titolo        VARCHAR(100) NOT NULL UNIQUE CHECK (btrim(titolo) <> ''),
    descrizione   VARCHAR(500) NOT NULL CHECK (btrim(descrizione) <> ''),
    categoria_id  INTEGER      NOT NULL REFERENCES categorie_corso (categoria_id),
    durata_ore    INTEGER      NOT NULL CHECK (durata_ore > 0),
    obbligatorio  BOOLEAN      NOT NULL DEFAULT false,
    attivo        BOOLEAN      NOT NULL DEFAULT true
);

-- ---------------------------------------------------------------------
-- Assegnazione di un corso a un dipendente, fatta da un referente
-- ---------------------------------------------------------------------
-- Passo 11: questa tabella NON corrisponde ancora alla traccia (modello AssegnazioneCorso):
--   - la traccia vuole DataScadenza e DataCompletamento, qui ci sono data_inizio_corso
--     e data_fine_corso e manca il completamento;
--   - gli stati della traccia sono Assegnato, Completato, Scaduto, Annullato
--     (qui In corso e Finito).
--   Proposta (corsi, categorie_corso e utenti invece vanno già bene):
--
--   CREATE TABLE assegnazione_corso (
--       assegnazione_id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
--       corso_id                INTEGER     NOT NULL REFERENCES corsi (corso_id),
--       utente_id               INTEGER     NOT NULL REFERENCES utenti (utente_id) ON DELETE CASCADE,
--       data_assegnazione       DATE        NOT NULL DEFAULT CURRENT_DATE,
--       data_scadenza           DATE        NOT NULL,
--       stato                   VARCHAR(20) NOT NULL DEFAULT 'Assegnato'
--                               CHECK (stato IN ('Assegnato', 'Completato', 'Scaduto', 'Annullato')),
--       data_completamento      DATE,
--       utente_assegnatario_id  INTEGER     REFERENCES utenti (utente_id) ON DELETE SET NULL,
--
--       CONSTRAINT assegnazione_scadenza_ck
--           CHECK (data_scadenza >= data_assegnazione),
--       CONSTRAINT assegnazione_completamento_ck
--           CHECK (data_completamento IS NULL OR data_completamento >= data_assegnazione),
--       CONSTRAINT assegnazione_stato_ck
--           CHECK ((stato = 'Completato') = (data_completamento IS NOT NULL))
--   );
--
--   Perché così, da saper spiegare:
--   - data_assegnazione diventa DATE (non TIMESTAMPTZ): si confronta con la scadenza
--     e le statistiche raggruppano per mese, l'ora non serve.
--   - i tre CHECK sono le validazioni della traccia ("scadenza e completamento non
--     prima dell'assegnazione") più la coerenza: Completato <=> c'è la data di completamento.
--   - "Scaduto" è ammesso dal CHECK ma conviene NON salvarlo: si CALCOLA nelle query
--     (Assegnato + scadenza passata = Scaduto, vedi passo 15a). Così non serve
--     aggiornare il database ogni giorno.
--   - corso_id non ha ON DELETE: PostgreSQL rifiuta di cancellare un corso che ha
--     assegnazioni (errore 23503). È già la regola "un corso non può essere eliminato
--     se ha assegnazioni collegate": il service la traduce in 409 (passo 20).
--   Dopo la modifica: aggiornare il seed (passo 12) e rilanciare i due comandi del punto 1c.
CREATE TABLE assegnazione_corso (
    assegnazione_id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    corso_id                INTEGER     NOT NULL REFERENCES corsi (corso_id),
    utente_id               INTEGER     NOT NULL REFERENCES utenti (utente_id) ON DELETE CASCADE,
    data_assegnazione       TIMESTAMPTZ NOT NULL DEFAULT now(),
    data_inizio_corso       DATE        NOT NULL,
    data_fine_corso         DATE        NOT NULL,
    stato                   VARCHAR(20) NOT NULL DEFAULT 'Assegnato'
                            CHECK (stato IN ('Assegnato', 'In corso', 'Finito')),
    -- Il referente può mancare solo se il suo account è stato eliminato (SET NULL).
    utente_assegnatario_id  INTEGER     REFERENCES utenti (utente_id) ON DELETE SET NULL,

    CONSTRAINT assegnazione_date_ck CHECK (data_fine_corso >= data_inizio_corso)
);

COMMIT;
