import { pool } from '../config/db.js';

// Passo 14: la tabella si chiama ora categorie_corso (le colonne categoria_id e
// descrizione sono uguali). Basta cambiare "categorie_permesso" -> "categorie_corso"
// nelle due query qui sotto.
// GET /api/categorie resta utile: riempie le tendine dei filtri (assegnazioni,
// corsi, statistiche) e del form "nuovo corso". esiste() servirà al passo 20,
// per la validazione "un corso deve avere una categoria".

export async function trovaTutte() {
  const { rows } = await pool.query(
    'SELECT categoria_id, descrizione FROM categorie_permesso ORDER BY descrizione'
  );
  return rows;
}

export async function esiste(id) {
  const { rowCount } = await pool.query(
    'SELECT 1 FROM categorie_permesso WHERE categoria_id = $1',
    [id]
  );
  return rowCount > 0;
}
