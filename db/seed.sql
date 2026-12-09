-- =====================================================================
--  Assegnazione corsi in un'azienda: dati di test
-- Da eseguire dopo schema.sql, dalla cartella del progetto (vedi passo 1 in schema.sql):
--   docker exec -i app-permessi-postgres psql -U utente_app -d corsi < db/seed.sql
--
-- Tutti gli utenti hanno la stessa password: Password123!
-- (hash bcrypt con costo 12, generati con bcryptjs)
--
-- Utenti:
--   Referenti: laura.bianchi@azienda.example, marco.ferri@azienda.example
--   Dipendenti:   mario.rossi, giulia.verdi, luca.esposito, sara.colombo,
--                 paolo.ricci (@azienda.example)
--                 elena.marino@azienda.example non ha assegnazioni (caso "elenco vuoto")
-- =====================================================================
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
-- email dipendente, titolo corso, data assegnazione, data scadenza, stato,
-- data completamento (NULL se non completato), email referente.
-- Gli id si ricavano da email e titolo con i JOIN, come per i corsi.
-- "Scaduto" non si scrive: lo calcolano le query (Assegnato + scadenza passata).
-- ---------------------------------------------------------------------
INSERT INTO assegnazione_corso
  (corso_id, utente_id, data_assegnazione, data_scadenza,
   stato, data_completamento, utente_assegnatario_id)
SELECT co.corso_id,
       u.utente_id,
       v.data_assegnazione::date,
       v.data_scadenza::date,
       v.stato,
       v.data_completamento::date,
       r.utente_id
FROM (VALUES
  ('mario.rossi@azienda.example', 'Sistemi e reti',         '2026-09-01', '2026-09-30', 'Completato', '2026-09-25', 'laura.bianchi@azienda.example'),
  ('mario.rossi@azienda.example', 'Excel avanzato',         '2026-10-01', '2026-10-15', 'Completato', '2026-10-20', 'laura.bianchi@azienda.example'),
  ('mario.rossi@azienda.example', 'Comunicazione efficace', '2026-09-10', '2026-10-10', 'Completato', '2026-10-05', 'marco.ferri@azienda.example'),
  ('mario.rossi@azienda.example', 'Sistemi e reti 2',       '2026-10-15', '2026-11-30', 'Assegnato',  NULL,         'marco.ferri@azienda.example'),
  ('mario.rossi@azienda.example', 'Cybersecurity',          '2026-11-02', '2026-12-31', 'Assegnato',  NULL,         'marco.ferri@azienda.example'),
  ('mario.rossi@azienda.example', 'Primo soccorso',         '2026-11-10', '2026-12-20', 'Annullato',  NULL,         'laura.bianchi@azienda.example'),

   ('giulia.verdi@azienda.example',  'Sicurezza informatica',   '2026-09-01', '2026-09-24','Completato', '2026-09-25',  'marco.ferri@azienda.example'),
   ('giulia.verdi@azienda.example',  'Sistemi e reti',          '2026-10-05', '2026-10-19','Completato','2026-10-23',  'marco.ferri@azienda.example'),
   ('giulia.verdi@azienda.example',  'Sistemi e reti 2',        '2026-10-07', '2026-11-16','Completato','2026-11-20',  'marco.ferri@azienda.example'),
   ('giulia.verdi@azienda.example',  'Sicurezza informatica 2', '2026-11-05', '2026-12-14','Assegnato', NULL,     'laura.bianchi@azienda.example'),
  
  ('luca.esposito@azienda.example', 'Excel avanzato',          '2026-09-14', '2026-09-15','Completato','2026-09-16',    'laura.bianchi@azienda.example'),
  ('luca.esposito@azienda.example', 'Sicurezza sul lavoro',    '2026-10-20', '2026-10-27','Completato', '2026-10-27',   'laura.bianchi@azienda.example'),
  ('luca.esposito@azienda.example', 'Primo soccorso',          '2026-11-03', '2026-11-23','Completato', '2026-11-25',   'laura.bianchi@azienda.example'),
  ('luca.esposito@azienda.example', 'Cybersecurity',           '2026-11-06', '2026-12-07','Assegnato', NULL,         'laura.bianchi@azienda.example'),
  
  ('sara.colombo@azienda.example',  'Sistemi e reti',          '2026-08-25', '2026-09-14','Completato', '2026-09-18',     'marco.ferri@azienda.example'),
  ('sara.colombo@azienda.example',  'Sicurezza sul lavoro',    '2026-10-09', '2026-10-13','Completato', '2026-10-13',     'marco.ferri@azienda.example'),
  ('sara.colombo@azienda.example',  'Sicurezza informatica',   '2026-11-04', '2026-11-10','Completato', '2026-11-11',     'laura.bianchi@azienda.example'),
  ('sara.colombo@azienda.example',  'Primo soccorso',          '2026-11-07', '2026-12-03','Assegnato', NULL,           'laura.bianchi@azienda.example'),
  
  ('paolo.ricci@azienda.example',   'Excel avanzato',          '2026-09-28', '2026-09-30','Completato',  '2026-09-30',    'laura.bianchi@azienda.example'),
  ('paolo.ricci@azienda.example',   'Sistemi e reti',          '2026-10-12', '2026-11-02','Completato',  '2026-11-06',    'laura.bianchi@azienda.example'),
  ('paolo.ricci@azienda.example',   'Sicurezza sul lavoro',    '2026-11-08', '2026-12-15','Assegnato', NULL,              'marco.ferri@azienda.example')
) AS v(email, titolo, data_assegnazione, data_scadenza, stato, data_completamento, email_referente)
JOIN utenti u      ON u.email = v.email
JOIN corsi co      ON co.titolo = v.titolo
LEFT JOIN utenti r ON r.email = v.email_referente;

COMMIT;
