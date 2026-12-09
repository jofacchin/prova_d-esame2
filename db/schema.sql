-- =====================================================================
-- Assegnazione corsi in un'azienda: schema del database
-- PostgreSQL 17
--
-- Esecuzione: database "corsi", comandi nel README ("Come avviare il progetto").
--
-- ATTENZIONE: lo script elimina e ricrea le tabelle, quindi cancella
-- tutti i dati presenti. Serve a poter ripartire da zero durante lo sviluppo.
-- =====================================================================

BEGIN;

DROP TABLE IF EXISTS assegnazione_corso;
DROP TABLE IF EXISTS corsi;
DROP TABLE IF EXISTS categorie_corso;
DROP TABLE IF EXISTS utenti;

-- ---------------------------------------------------------------------
-- Utenti
-- La password non viene mai salvata in chiaro: si salva solo l'hash bcrypt.
-- ---------------------------------------------------------------------
-- Ruoli ammessi: 'Dipendente' e 'Referente'. Il DEFAULT 'Dipendente' fa sì che
-- chi si registra da solo diventi Dipendente; i Referenti si creano nel seed.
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
  CREATE TABLE assegnazione_corso (
      assegnazione_id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      corso_id                INTEGER     NOT NULL REFERENCES corsi (corso_id),
      utente_id               INTEGER     NOT NULL REFERENCES utenti (utente_id) ON DELETE CASCADE,
      data_assegnazione       DATE        NOT NULL DEFAULT CURRENT_DATE,
      data_scadenza           DATE        NOT NULL,
      stato                   VARCHAR(20) NOT NULL DEFAULT 'Assegnato'
                               CHECK (stato IN ('Assegnato', 'Completato', 'Scaduto', 'Annullato')),
      data_completamento      DATE,
      utente_assegnatario_id  INTEGER     REFERENCES utenti (utente_id) ON DELETE SET NULL,

       CONSTRAINT assegnazione_scadenza_ck
           CHECK (data_scadenza >= data_assegnazione),
       CONSTRAINT assegnazione_completamento_ck
           CHECK (data_completamento IS NULL OR data_completamento >= data_assegnazione),
       CONSTRAINT assegnazione_stato_ck
           CHECK ((stato = 'Completato') = (data_completamento IS NOT NULL))
   );

--   - data_assegnazione è DATE (non TIMESTAMPTZ): si confronta con la scadenza
--     e le statistiche raggruppano per mese, l'ora non serve.
--   - i tre CHECK impediscono scadenza e completamento prima dell'assegnazione
--     e legano lo stato Completato alla presenza della data di completamento.
--   - "Scaduto" non viene salvato: si calcola nelle query (Assegnato + scadenza
--     passata = Scaduto), così non serve aggiornare il database ogni giorno.
--   - corso_id non ha ON DELETE: PostgreSQL rifiuta di cancellare un corso che ha
--     assegnazioni (errore 23503), che il service traduce in 409.


COMMIT;
