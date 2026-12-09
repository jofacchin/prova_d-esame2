import { pool } from '../config/db.js';

// La query delle statistiche. Raggruppa le assegnazioni per mese di
// assegnazione e categoria e, per ogni gruppo, conta:
//   - quante sono (COUNT(*));
//   - quante sono completate (SUM di 1 per ogni riga Completato, 0 per le altre).
// Le annullate non si contano: non devono più essere completate e abbasserebbero
// la percentuale senza motivo.
// Filtri con lo stesso trucco "$1 IS NULL OR ..." delle assegnazioni.
// I mesi 'AAAA-MM' si confrontano come testo: l'ordine alfabetico è quello dei mesi,
// quindi ">= meseDa" e "<= meseA" danno un periodo.
const MESE = `to_char(a.data_assegnazione, 'YYYY-MM')`;

export async function riepilogo({ mese, meseDa, meseA, categoriaId, utenteId }) {
  const { rows } = await pool.query(
    `SELECT ${MESE} AS mese,
            c.categoria_id,
            c.descrizione AS categoria,
            COUNT(*) AS numero_assegnazioni,
            SUM(CASE WHEN a.stato = 'Completato' THEN 1 ELSE 0 END) AS numero_completamenti
       FROM assegnazione_corso a
       JOIN corsi co          ON co.corso_id = a.corso_id
       JOIN categorie_corso c ON c.categoria_id = co.categoria_id
      WHERE a.stato <> 'Annullato'
        AND ($1::text IS NULL OR ${MESE} = $1)
        AND ($2::text IS NULL OR ${MESE} >= $2)
        AND ($3::text IS NULL OR ${MESE} <= $3)
        AND ($4::int  IS NULL OR c.categoria_id = $4)
        AND ($5::int  IS NULL OR a.utente_id = $5)
      GROUP BY ${MESE}, c.categoria_id, c.descrizione
      ORDER BY mese, categoria`,
    [mese ?? null, meseDa ?? null, meseA ?? null, categoriaId ?? null, utenteId ?? null]
  );
  return rows;
}
