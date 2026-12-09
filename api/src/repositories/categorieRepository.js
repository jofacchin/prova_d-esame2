import { pool } from '../config/db.js';

export async function trovaTutte() {
  const { rows } = await pool.query(
    'SELECT categoria_id, descrizione FROM categorie_corso ORDER BY descrizione'
  );
  return rows;
}

export async function esiste(id) {
  const { rowCount } = await pool.query(
    'SELECT 1 FROM categorie_corso WHERE categoria_id = $1',
    [id]
  );
  return rowCount > 0;
}
