import { pool } from '../config/db.js';

// Passo 15: dopo schema e seed si parte da qui, perché è l'unico file che parla
// con il database. Tutte le query usano ancora la tabella vecchia richieste_permesso:
// ogni chiamata oggi dà errore 500.
// L'oggetto da gestire è l'ASSEGNAZIONE (una riga di assegnazione_corso), non il corso:
// il corso è uno dei dati che l'assegnazione richiama con corso_id.
// Rinominare il file in assegnazioniRepository.js.
//
// Passo 15a: lo stato "Scaduto" si calcola (vedi passo 11 in schema.sql).
// Si scrive una volta in una costante e si usa sia nella SELECT sia nei filtri:
//
//   const STATO = `CASE WHEN a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE
//                       THEN 'Scaduto' ELSE a.stato END`;
//
// Passo 15b: la SELECT comune diventa (stessa idea dei JOIN dell'ultima INSERT del seed).
// Contiene tutti i campi che la traccia vuole vedere per ogni corso assegnato:
// titolo, categoria, durata, data di assegnazione, scadenza, stato, completamento.
//
//   const SELEZIONE_ASSEGNAZIONI = `
//     SELECT a.assegnazione_id,
//            to_char(a.data_assegnazione,  'YYYY-MM-DD') AS data_assegnazione,
//            to_char(a.data_scadenza,      'YYYY-MM-DD') AS data_scadenza,
//            to_char(a.data_completamento, 'YYYY-MM-DD') AS data_completamento,
//            ${STATO} AS stato,
//            co.corso_id, co.titolo, co.durata_ore, co.obbligatorio,
//            c.categoria_id, c.descrizione AS categoria,
//            a.utente_id, u.nome, u.cognome,
//            a.utente_assegnatario_id
//       FROM assegnazione_corso a
//       JOIN corsi co          ON co.corso_id = a.corso_id
//       JOIN categorie_corso c ON c.categoria_id = co.categoria_id
//       JOIN utenti u          ON u.utente_id = a.utente_id`;
//
//   to_char serve come prima: le DATE escono come testo 'AAAA-MM-GG' senza
//   problemi di fuso orario. Con data_completamento NULL, to_char restituisce NULL.
const SELEZIONE_RICHIESTE = `
  SELECT r.richiesta_id, r.data_richiesta,
         to_char(r.data_inizio, 'YYYY-MM-DD') AS data_inizio,
         to_char(r.data_fine, 'YYYY-MM-DD') AS data_fine,
         r.categoria_id, c.descrizione AS categoria,
         r.motivazione, r.stato,
         r.utente_id, u.nome, u.cognome,
         r.data_valutazione, r.utente_valutazione_id
    FROM richieste_permesso r
    JOIN categorie_permesso c ON c.categoria_id = r.categoria_id
    JOIN utenti u ON u.utente_id = r.utente_id`;

// Passo 15c: trovaTutte, trovaPerUtente e trovaInAttesa diventano UNA sola funzione
// con i filtri della traccia (stato, categoria, corso, dipendente, scadenza):
//
//   export async function trovaConFiltri({ utenteId, stato, categoriaId, corsoId, scadenzaEntro }) {
//     const { rows } = await pool.query(
//       `${SELEZIONE_ASSEGNAZIONI}
//        WHERE ($1::int  IS NULL OR a.utente_id     = $1)
//          AND ($2::text IS NULL OR ${STATO}         = $2)
//          AND ($3::int  IS NULL OR c.categoria_id   = $3)
//          AND ($4::int  IS NULL OR co.corso_id      = $4)
//          AND ($5::date IS NULL OR a.data_scadenza <= $5)
//        ORDER BY a.data_scadenza, a.assegnazione_id`,
//       [utenteId ?? null, stato ?? null, categoriaId ?? null, corsoId ?? null, scadenzaEntro ?? null]
//     );
//     return rows;
//   }
//
// Come funziona: se un filtro non c'è si passa null, "$1 IS NULL" è vero e quella
// riga del WHERE non scarta niente. La query è sempre la stessa e resta parametrizzata.
// ::int, ::text, ::date dicono a PostgreSQL di che tipo è il parametro anche quando è null.
// Il dipendente vedrà solo le sue perché il SERVICE gli impone utenteId = il suo id (passo 16f).
export async function trovaTutte() {
  const { rows } = await pool.query(
    `${SELEZIONE_RICHIESTE}
     ORDER BY r.data_inizio DESC, r.richiesta_id DESC`
  );
  return rows;
}

export async function trovaPerUtente(utenteId) {
  const { rows } = await pool.query(
    `${SELEZIONE_RICHIESTE}
     WHERE r.utente_id = $1
     ORDER BY r.data_inizio DESC, r.richiesta_id DESC`,
    [utenteId]
  );
  return rows;
}

export async function trovaInAttesa() {
  const { rows } = await pool.query(
    `${SELEZIONE_RICHIESTE}
     WHERE r.stato = 'In attesa'
     ORDER BY r.data_richiesta, r.richiesta_id`
  );
  return rows;
}

// Passo 15d: trovaPerId resta, cambia solo la condizione:
//   `${SELEZIONE_ASSEGNAZIONI} WHERE a.assegnazione_id = $1`
export async function trovaPerId(id) {
  const { rows } = await pool.query(
    `${SELEZIONE_RICHIESTE}
     WHERE r.richiesta_id = $1`,
    [id]
  );
  return rows[0];
}

// Passo 15e: inserisci. È il REFERENTE che assegna un corso a un dipendente:
//   INSERT INTO assegnazione_corso (corso_id, utente_id, data_scadenza, utente_assegnatario_id)
//   VALUES ($1, $2, $3, $4)
//   RETURNING assegnazione_id
// con parametri [corsoId, utenteId (il dipendente), dataScadenza, referenteId].
// stato e data_assegnazione non si passano: li mette il database con i DEFAULT
// ('Assegnato' e CURRENT_DATE).
export async function inserisci({ dataInizio, dataFine, categoriaId, motivazione, utenteId }) {
  const { rows } = await pool.query(
    `INSERT INTO richieste_permesso (data_inizio, data_fine, categoria_id, motivazione, utente_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING richiesta_id`,
    [dataInizio, dataFine, categoriaId, motivazione, utenteId]
  );
  return rows[0].richiesta_id;
}

// Passo 15f: modifica (solo referente). Stessa idea di aggiornaInAttesa: si modifica
// solo un'assegnazione ancora aperta, e il controllo sta DENTRO la query, così due
// chiamate contemporanee non fanno danni:
//   UPDATE assegnazione_corso
//      SET corso_id = $2, utente_id = $3, data_scadenza = $4
//    WHERE assegnazione_id = $1 AND stato = 'Assegnato'
// Rinominarla per esempio in aggiorna(id, { corsoId, utenteId, dataScadenza }).
// (stato = 'Assegnato' vale anche per le "Scaduto", che nel database sono salvate come Assegnato.)
export async function aggiornaInAttesa(id, { dataInizio, dataFine, categoriaId, motivazione }) {
  const { rowCount } = await pool.query(
    `UPDATE richieste_permesso
        SET data_inizio = $2, data_fine = $3, categoria_id = $4, motivazione = $5
      WHERE richiesta_id = $1 AND stato = 'In attesa'`,
    [id, dataInizio, dataFine, categoriaId, motivazione]
  );
  return rowCount > 0;
}

// Passo 15g: elimina resta (solo referente, traccia: DELETE /api/assegnazioni-corsi/{id}):
//   DELETE FROM assegnazione_corso WHERE assegnazione_id = $1
// eliminaInAttesa invece si toglie: il dipendente non elimina niente.
export async function elimina(id) {
  const { rowCount } = await pool.query(
    'DELETE FROM richieste_permesso WHERE richiesta_id = $1',
    [id]
  );
  return rowCount > 0;
}

export async function eliminaInAttesa(id) {
  const { rowCount } = await pool.query(
    `DELETE FROM richieste_permesso WHERE richiesta_id = $1 AND stato = 'In attesa'`,
    [id]
  );
  return rowCount > 0;
}

// Passo 15h: valutaInAttesa (approva/rifiuta) diventa DUE funzioni, come le due rotte
// della traccia .../completa e .../annulla. È lo stesso schema di prima:
// UPDATE con "AND stato = 'Assegnato'" e rowCount > 0 per sapere se è andato a buon fine.
//
//   completa(id, utenteId):
//     UPDATE assegnazione_corso
//        SET stato = 'Completato', data_completamento = CURRENT_DATE
//      WHERE assegnazione_id = $1 AND utente_id = $2 AND stato = 'Assegnato'
//   "utente_id = $2" (l'id del dipendente dal token) fa rispettare nella query stessa
//   la regola "un dipendente può completare solo i corsi assegnati a sé".
//
//   annulla(id):
//     UPDATE assegnazione_corso
//        SET stato = 'Annullato'
//      WHERE assegnazione_id = $1 AND stato = 'Assegnato'
export async function valutaInAttesa(id, stato, valutatoreId) {
  const { rowCount } = await pool.query(
    `UPDATE richieste_permesso
        SET stato = $2, data_valutazione = now(), utente_valutazione_id = $3
      WHERE richiesta_id = $1 AND stato = 'In attesa'`,
    [id, stato, valutatoreId]
  );
  return rowCount > 0;
}
