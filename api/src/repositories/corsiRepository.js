import { pool } from '../config/db.js';

// Il repository del catalogo corsi. Solo query SQL parametrizzate.

// La SELECT comune: il corso con la descrizione della sua categoria (JOIN),
// cioè i campi che la traccia vuole vedere per ogni corso: titolo, descrizione,
// categoria, durata in ore, obbligatorietà, attivo/non attivo.
const SELEZIONE_CORSI = `
  SELECT co.corso_id, co.titolo, co.descrizione,
         co.categoria_id, c.descrizione AS categoria,
         co.durata_ore, co.obbligatorio, co.attivo
    FROM corsi co
    JOIN categorie_corso c ON c.categoria_id = co.categoria_id`;

// Elenco con i filtri della traccia (categoria e attivo/non attivo), con lo stesso
// trucco "$1 IS NULL OR ..." delle assegnazioni: filtro assente = null = nessun filtro.
export async function trovaConFiltri({ categoriaId, attivo }) {
  const { rows } = await pool.query(
    `${SELEZIONE_CORSI}
      WHERE ($1::int     IS NULL OR co.categoria_id = $1)
        AND ($2::boolean IS NULL OR co.attivo = $2)
      ORDER BY co.titolo`,
    [categoriaId ?? null, attivo ?? null]
  );
  return rows;
}

// Un solo corso (undefined se non esiste). La usa anche il service delle
// assegnazioni per controllare che il corso esista e sia attivo.
export async function trovaPerId(id) {
  const { rows } = await pool.query(
    `${SELEZIONE_CORSI}
      WHERE co.corso_id = $1`,
    [id]
  );
  return rows[0];
}

// Nuovo corso: "attivo" non si passa, lo mette il DEFAULT (true).
export async function inserisci({ titolo, descrizione, categoriaId, durataOre, obbligatorio }) {
  const { rows } = await pool.query(
    `INSERT INTO corsi (titolo, descrizione, categoria_id, durata_ore, obbligatorio)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING corso_id`,
    [titolo, descrizione, categoriaId, durataOre, obbligatorio]
  );
  return rows[0].corso_id;
}

export async function aggiorna(id, { titolo, descrizione, categoriaId, durataOre, obbligatorio, attivo }) {
  const { rowCount } = await pool.query(
    `UPDATE corsi
        SET titolo = $2, descrizione = $3, categoria_id = $4,
            durata_ore = $5, obbligatorio = $6, attivo = $7
      WHERE corso_id = $1`,
    [id, titolo, descrizione, categoriaId, durataOre, obbligatorio, attivo]
  );
  return rowCount > 0;
}

// Se il corso ha assegnazioni, PostgreSQL rifiuta il DELETE con l'errore 23503
// (chiave esterna di assegnazione_corso): lo traduce in 409 il service.
export async function elimina(id) {
  const { rowCount } = await pool.query(
    'DELETE FROM corsi WHERE corso_id = $1',
    [id]
  );
  return rowCount > 0;
}

export async function disattiva(id) {
  const { rowCount } = await pool.query(
    'UPDATE corsi SET attivo = false WHERE corso_id = $1',
    [id]
  );
  return rowCount > 0;
}
