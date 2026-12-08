-- =====================================================================
--  Assegnazione corsi in un'azienda: dati di test
-- Da eseguire dopo schema.sql:
--   psql -U utente_app -d permessi -f db/seed.sql
--
-- Tutti gli utenti hanno la stessa password: Password123!
-- (hash bcrypt con costo 12, generati con bcryptjs)
--
-- Utenti:
--   Referenti: laura.bianchi@azienda.example, marco.ferri@azienda.example
--   Dipendenti:   mario.rossi, giulia.verdi, luca.esposito, sara.colombo,
--                 paolo.ricci (@azienda.example)
--                 elena.marino@azienda.example non ha richieste (caso "elenco vuoto")
-- =====================================================================

-- Passo 12: utenti, categorie e corsi vanno già bene. Le ASSEGNAZIONI (ultima INSERT)
--   vanno riscritte dopo aver cambiato la tabella al passo 11 di schema.sql:
--   - colonne: (corso_id, utente_id, data_assegnazione, data_scadenza, stato,
--     data_completamento, utente_assegnatario_id);
--   - nella VALUES una colonna data_completamento, NULL quando non è completato;
--     nella SELECT si converte con v.data_completamento::date, come le altre date.
--   La traccia chiede dati "sufficienti per testare tutti i casi d'uso": servono
--   - assegnazioni Completato (con data_completamento) in mesi e categorie diverse,
--     per avere statistiche con percentuali diverse (sett, ott, nov, dic 2026);
--   - Assegnato con scadenza futura (da completare);
--   - Assegnato con scadenza GIÀ PASSATA: le API la mostreranno come "Scaduto";
--   - almeno una Annullato;
--   - un corso non attivo CON assegnazioni vecchie (es. Comunicazione efficace):
--     serve a provare che non si può eliminare (409) e non si può riassegnare;
--   - un corso non attivo SENZA assegnazioni (es. Inglese tecnico): si può eliminare;
--   - elena.marino senza assegnazioni (caso "elenco vuoto"; qui sopra c'è scritto
--     ancora "richieste").
--   Gli stati 'In corso' e 'Finito' di oggi non sono più ammessi dal CHECK nuovo:
--   se non li cambi, il seed si ferma con un errore.

BEGIN;

-- Svuota le tabelle e riparte con gli id da 1, così lo script si può rieseguire.
TRUNCATE assegnazione_corso, corsi, categorie_corso, utenti RESTART IDENTITY CASCADE;

-- ---------------------------------------------------------------------
-- Utenti
-- ---------------------------------------------------------------------
INSERT INTO utenti (nome, cognome, email, password_hash, ruolo) VALUES
  ('Laura', 'Bianchi',  'laura.bianchi@azienda.example', '$2a$12$alvKs7gYG3Fm/CS6HPdAgOOHXaDVcOmHZng.yRuqSpkFMZYQht7bq', 'Referente'),
  ('Marco', 'Ferri',    'marco.ferri@azienda.example',   '$2a$12$V/hu0XnTK/.vMmNH6aQUkeIVq11UCUOMKi6ldYo6Yo/cPnCcsJK3.', 'Referente'),
  ('Mario', 'Rossi',    'mario.rossi@azienda.example',   '$2a$12$0.2lKXVy15CaZvFuKABmNO2jVrivKAMeXFb/EXAkGQMqfiLjNcPXG', 'Dipendente'),
  ('Giulia','Verdi',    'giulia.verdi@azienda.example',  '$2a$12$AmGQZhj4j2aOMNQ9e/CsuOYLzHbxe4G51ZOG7DAb22N4FXjmzFTIe', 'Dipendente'),
  ('Luca',  'Esposito', 'luca.esposito@azienda.example', '$2a$12$F4y3zKQP0IZeaav07waANenMAJ6BPxjwqcTMsq8Z47vPR1iuIQKom', 'Dipendente'),
  ('Sara',  'Colombo',  'sara.colombo@azienda.example',  '$2a$12$TXrsMAO1kMSuf/1V05M1YeISdeNJxJG1/Iwfm7iEzw3BlPKhNiJEG', 'Dipendente'),
  ('Paolo', 'Ricci',    'paolo.ricci@azienda.example',   '$2a$12$9X53pOKYwLy.MlMK2wiYA.Tl5rSEhLzcFAFyPDf4Q6YxRu66zp6YW', 'Dipendente'),
  ('Elena', 'Marino',   'elena.marino@azienda.example',  '$2a$12$/mh2BxA78z.l0hHM3qSk9.S.qErJCbQbaSfE/WUayF2BDiJgLKNpu', 'Dipendente');

-- ---------------------------------------------------------------------
-- Categorie
-- ---------------------------------------------------------------------
INSERT INTO categorie_corso (descrizione) VALUES
  ('Formazione'),
  ('Aggiornamento'),
  ('Recupero');

-- ---------------------------------------------------------------------
-- Corsi
-- titolo, descrizione, categoria, durata in ore, obbligatorio, attivo.
-- L'id della categoria si ricava dalla descrizione.
-- ---------------------------------------------------------------------
INSERT INTO corsi (titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo)
SELECT v.titolo, v.descrizione, c.categoria_id, v.durata_ore, v.obbligatorio, v.attivo
FROM (VALUES
  ('Sistemi e reti',             'Fondamenti di reti: modello ISO/OSI, TCP/IP, indirizzamento e subnetting', 'Formazione',    40, false, true),
  ('Sistemi e reti 2',           'Routing, VLAN e configurazione di base degli apparati di rete',            'Formazione',    40, false, true),
  ('Excel avanzato',             'Formule, tabelle pivot e grafici per l''analisi dei dati',                  'Recupero',       8, false, true),
  ('Cybersecurity',              'Minacce informatiche, phishing e buone pratiche di difesa',                 'Aggiornamento', 16, true,  true),
  ('Sicurezza informatica',      'Password, backup e protezione dei dati aziendali',                          'Formazione',    16, true,  true),
  ('Sicurezza informatica 2',    'Gestione degli accessi e risposta agli incidenti',                          'Formazione',     8, true,  true),
  ('Sicurezza sul lavoro',       'Formazione generale sui rischi e sulla prevenzione in ufficio',             'Aggiornamento',  4, true,  true),
  ('Primo soccorso',             'Gestione delle emergenze sanitarie in attesa dei soccorsi',                 'Aggiornamento', 12, true,  true),
  ('Comunicazione efficace',     'Tecniche di comunicazione e lavoro in gruppo',                              'Formazione',     6, false, false),
  ('Inglese tecnico',            'Lessico tecnico e scrittura di email in inglese',                           'Formazione',    20, false, false)
) AS v(titolo, descrizione, categoria, durata_ore, obbligatorio, attivo)
JOIN categorie_corso c ON c.descrizione = v.categoria;

-- ---------------------------------------------------------------------
-- Assegnazioni
-- Gli id di dipendente, corso e referente si ricavano da email e titolo,
-- così il seed non dipende dai valori generati dalle colonne IDENTITY.
-- Lo stato segue le date (oggi 07/12/2026): Finito, In corso o Assegnato.
-- ---------------------------------------------------------------------
INSERT INTO assegnazione_corso
  (corso_id, utente_id, data_assegnazione, data_inizio_corso, data_fine_corso,
   stato, utente_assegnatario_id)
SELECT co.corso_id,
       u.utente_id,
       v.data_assegnazione::timestamptz,
       v.data_inizio_corso::date,
       v.data_fine_corso::date,
       v.stato,
       r.utente_id
FROM (VALUES
  -- Mario Rossi
  ('mario.rossi@azienda.example',   'Sistemi e reti',          '2026-08-20 09:15', '2026-09-07', '2026-09-11', 'Finito',    'laura.bianchi@azienda.example'),
  ('mario.rossi@azienda.example',   'Excel avanzato',          '2026-10-01 08:30', '2026-10-06', '2026-10-06', 'Finito',    'laura.bianchi@azienda.example'),
  ('mario.rossi@azienda.example',   'Sistemi e reti 2',        '2026-10-15 11:00', '2026-10-29', '2026-11-03', 'Finito',    'marco.ferri@azienda.example'),
  ('mario.rossi@azienda.example',   'Cybersecurity',           '2026-11-02 16:45', '2026-12-21', '2026-12-31', 'Assegnato', 'marco.ferri@azienda.example'),

  -- Giulia Verdi
  ('giulia.verdi@azienda.example',  'Sicurezza informatica',   '2026-09-01 10:00', '2026-09-24', '2026-09-25', 'Finito',    'marco.ferri@azienda.example'),
  ('giulia.verdi@azienda.example',  'Sistemi e reti',          '2026-10-05 09:00', '2026-10-19', '2026-10-23', 'Finito',    'marco.ferri@azienda.example'),
  ('giulia.verdi@azienda.example',  'Sistemi e reti 2',        '2026-10-07 09:10', '2026-11-16', '2026-11-20', 'Finito',    'marco.ferri@azienda.example'),
  ('giulia.verdi@azienda.example',  'Sicurezza informatica 2', '2026-11-05 13:00', '2026-12-14', '2026-12-14', 'Assegnato', 'laura.bianchi@azienda.example'),

  -- Luca Esposito
  ('luca.esposito@azienda.example', 'Excel avanzato',          '2026-09-14 07:50', '2026-09-15', '2026-09-16', 'Finito',    'laura.bianchi@azienda.example'),
  ('luca.esposito@azienda.example', 'Sicurezza sul lavoro',    '2026-10-20 15:00', '2026-10-27', '2026-10-27', 'Finito',    'laura.bianchi@azienda.example'),
  ('luca.esposito@azienda.example', 'Primo soccorso',          '2026-11-03 10:30', '2026-11-23', '2026-11-25', 'Finito',    'laura.bianchi@azienda.example'),
  ('luca.esposito@azienda.example', 'Cybersecurity',           '2026-11-06 09:20', '2026-12-07', '2026-12-11', 'In corso',  'laura.bianchi@azienda.example'),

  -- Sara Colombo
  ('sara.colombo@azienda.example',  'Sistemi e reti',          '2026-08-25 12:00', '2026-09-14', '2026-09-18', 'Finito',    'marco.ferri@azienda.example'),
  ('sara.colombo@azienda.example',  'Sicurezza sul lavoro',    '2026-10-09 08:00', '2026-10-13', '2026-10-13', 'Finito',    'marco.ferri@azienda.example'),
  ('sara.colombo@azienda.example',  'Sicurezza informatica',   '2026-11-04 08:15', '2026-11-10', '2026-11-11', 'Finito',    'laura.bianchi@azienda.example'),
  ('sara.colombo@azienda.example',  'Primo soccorso',          '2026-11-07 18:00', '2026-12-03', '2026-12-09', 'In corso',  'laura.bianchi@azienda.example'),

  -- Paolo Ricci
  ('paolo.ricci@azienda.example',   'Excel avanzato',          '2026-09-28 14:00', '2026-09-30', '2026-09-30', 'Finito',    'laura.bianchi@azienda.example'),
  ('paolo.ricci@azienda.example',   'Sistemi e reti',          '2026-10-12 10:00', '2026-11-02', '2026-11-06', 'Finito',    'laura.bianchi@azienda.example'),
  ('paolo.ricci@azienda.example',   'Sicurezza sul lavoro',    '2026-11-08 09:00', '2026-12-15', '2026-12-15', 'Assegnato', 'marco.ferri@azienda.example')
) AS v(email, titolo, data_assegnazione, data_inizio_corso, data_fine_corso, stato, email_referente)
JOIN utenti u      ON u.email = v.email
JOIN corsi co      ON co.titolo = v.titolo
LEFT JOIN utenti r ON r.email = v.email_referente;

COMMIT;
