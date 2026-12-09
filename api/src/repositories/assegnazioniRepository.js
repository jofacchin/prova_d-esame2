import { pool } from '../config/db.js';

// Passo 15 (fatto): il repository delle assegnazioni. Contiene SOLO le query SQL,
// sempre parametrizzate ($1, $2...): le regole (chi può fare cosa, 400/404/409)
// stanno nel service.

// Passo 15a: lo stato "Scaduto" non è salvato nel database: si calcola.
// Un'assegnazione ancora 'Assegnato' con la scadenza già passata viene mostrata
// come 'Scaduto'. È una costante perché serve sia nella SELECT sia nel filtro per stato.
const STATO = `CASE WHEN a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE
                    THEN 'Scaduto' ELSE a.stato END`;

// Passo 15b: la SELECT comune a tutte le letture. Unisce l'assegnazione al corso,
// alla categoria e al dipendente, e contiene i campi che la traccia vuole vedere:
// titolo, categoria, durata, data di assegnazione, scadenza, stato, completamento.
// to_char fa uscire le DATE come testo 'AAAA-MM-GG', senza problemi di fuso orario.
const SELEZIONE_ASSEGNAZIONI = `
  SELECT a.assegnazione_id,
         to_char(a.data_assegnazione,  'YYYY-MM-DD') AS data_assegnazione,
         to_char(a.data_scadenza,      'YYYY-MM-DD') AS data_scadenza,
         to_char(a.data_completamento, 'YYYY-MM-DD') AS data_completamento,
         ${STATO} AS stato,
         co.corso_id, co.titolo, co.durata_ore, co.obbligatorio,
         c.categoria_id, c.descrizione AS categoria,
         a.utente_id, u.nome, u.cognome,
         a.utente_assegnatario_id
    FROM assegnazione_corso a
    JOIN corsi co          ON co.corso_id = a.corso_id
    JOIN categorie_corso c ON c.categoria_id = co.categoria_id
    JOIN utenti u          ON u.utente_id = a.utente_id`;

// Passo 15c: un solo elenco con tutti i filtri della traccia (sostituisce
// trovaTutte, trovaPerUtente e trovaInAttesa del progetto vecchio).
// Se un filtro manca si passa null: "$1 IS NULL" è vero e quella riga del WHERE
// non scarta niente. ::int, ::text, ::date dicono a PostgreSQL il tipo del
// parametro anche quando è null.
// Il dipendente vede solo le sue perché il service gli impone utenteId = il suo id.
export async function trovaConFiltri({ utenteId, stato, categoriaId, corsoId, scadenzaEntro }) {
  const { rows } = await pool.query(
    `${SELEZIONE_ASSEGNAZIONI}
      WHERE ($1::int  IS NULL OR a.utente_id      = $1)
        AND ($2::text IS NULL OR ${STATO}          = $2)
        AND ($3::int  IS NULL OR c.categoria_id    = $3)
        AND ($4::int  IS NULL OR co.corso_id       = $4)
        AND ($5::date IS NULL OR a.data_scadenza  <= $5)
      ORDER BY a.data_scadenza, a.assegnazione_id`,
    [utenteId ?? null, stato ?? null, categoriaId ?? null, corsoId ?? null, scadenzaEntro ?? null]
  );
  return rows;
}

// Passo 15d: una sola assegnazione (undefined se l'id non esiste).
export async function trovaPerId(id) {
  const { rows } = await pool.query(
    `${SELEZIONE_ASSEGNAZIONI}
      WHERE a.assegnazione_id = $1`,
    [id]
  );
  return rows[0];
}

// Passo 15e: il REFERENTE assegna un corso a un dipendente.
// stato e data_assegnazione non si passano: li mette il database con i DEFAULT
// ('Assegnato' e CURRENT_DATE). Restituisce l'id della nuova assegnazione.
export async function inserisci({ corsoId, utenteId, dataScadenza, referenteId }) {
  const { rows } = await pool.query(
    `INSERT INTO assegnazione_corso (corso_id, utente_id, data_scadenza, utente_assegnatario_id)
     VALUES ($1, $2, $3, $4)
     RETURNING assegnazione_id`,
    [corsoId, utenteId, dataScadenza, referenteId]
  );
  return rows[0].assegnazione_id;
}

// Passo 15f: modifica. "AND stato = 'Assegnato'" sta DENTRO la query: se nel
// frattempo qualcuno l'ha completata o annullata, non si aggiorna niente e
// rowCount è 0 (il service risponde 409). Vale anche per le "Scaduto", che nel
// database sono salvate come 'Assegnato'.
export async function aggiorna(id, { corsoId, utenteId, dataScadenza }) {
  const { rowCount } = await pool.query(
    `UPDATE assegnazione_corso
        SET corso_id = $2, utente_id = $3, data_scadenza = $4
      WHERE assegnazione_id = $1 AND stato = 'Assegnato'`,
    [id, corsoId, utenteId, dataScadenza]
  );
  return rowCount > 0;
}

// Passo 15g: elimina (solo referente). false se l'id non esiste.
export async function elimina(id) {
  const { rowCount } = await pool.query(
    'DELETE FROM assegnazione_corso WHERE assegnazione_id = $1',
    [id]
  );
  return rowCount > 0;
}

// Passo 15h: completa e annulla prendono il posto di approva/rifiuta.
// Stesso schema di aggiorna: la condizione sullo stato è nella query e
// rowCount > 0 dice se il cambio è avvenuto.
//
// completa: "utente_id = $2" (l'id del dipendente preso dal token) fa rispettare
// nella query stessa la regola "un dipendente può completare solo i corsi
// assegnati a sé". La data di completamento è quella di oggi.
export async function completa(id, utenteId) {
  const { rowCount } = await pool.query(
    `UPDATE assegnazione_corso
        SET stato = 'Completato', data_completamento = CURRENT_DATE
      WHERE assegnazione_id = $1 AND utente_id = $2 AND stato = 'Assegnato'`,
    [id, utenteId]
  );
  return rowCount > 0;
}

// annulla (solo referente): la riga resta, con stato 'Annullato'.
export async function annulla(id) {
  const { rowCount } = await pool.query(
    `UPDATE assegnazione_corso
        SET stato = 'Annullato'
      WHERE assegnazione_id = $1 AND stato = 'Assegnato'`,
    [id]
  );
  return rowCount > 0;
}
