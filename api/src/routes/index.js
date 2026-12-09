import { Router } from 'express';
import utentiRoutes from './utentiRoutes.js';
import categorieRoutes from './categorieRoutes.js';
import richiesteRoutes from './assegnazioniRoutes.js';

const router = Router();

router.use('/utenti', utentiRoutes);
router.use('/categorie', categorieRoutes);
// Passo 19: qui si decide l'indirizzo. Dopo aver rinominato il file delle rotte:
//   import assegnazioniRoutes from './assegnazioniRoutes.js';
//   router.use('/assegnazioni-corsi', assegnazioniRoutes);
// così le API diventano /api/assegnazioni-corsi/... come nell'esempio della traccia.
//
// La traccia chiede anche API che nel progetto vecchio non c'erano. Ognuna si
// costruisce come le altre: routes -> controller -> service -> repository.
//
// Passo 20: CORSI (catalogo), file nuovi corsi*.js, montati con router.use('/corsi', corsiRoutes).
//   Tutte soloReferenti (il dipendente vede i corsi tramite le sue assegnazioni):
//     GET    /api/corsi                 filtri ?categoriaId=..&attivo=true|false
//     GET    /api/corsi/:id
//     POST   /api/corsi                 { titolo, descrizione, categoriaId, durataOre, obbligatorio }
//     PUT    /api/corsi/:id             stessi campi
//     DELETE /api/corsi/:id
//     PUT    /api/corsi/:id/disattiva   UPDATE corsi SET attivo = false WHERE corso_id = $1
//   Validazioni della traccia: titolo non vuoto, categoria esistente
//   (categorieRepository.esiste), durataOre intero > 0. Titolo già usato -> errore
//   23505 (UNIQUE) -> 409, come l'email già registrata in utentiService.
//   DELETE: se il corso ha assegnazioni PostgreSQL dà errore 23503 (chiave esterna):
//   nel service try/catch come per il 23505 -> 409 'Il corso ha assegnazioni: puoi solo disattivarlo'.
//   corsiRepository.trovaPerId serve anche al passo 16i (esiste? attivo?).
//
// Passo 21: ELENCO DIPENDENTI, per la tendina "assegna a" e il filtro per dipendente:
//   vedi il commento in utentiRoutes.js.
//
// Passo 22: STATISTICHE, file nuovi statistiche*.js, router.use('/statistiche', statisticheRoutes):
//     GET /api/statistiche/academy?mese=2026-11&categoriaId=2&utenteId=3   soloReferenti
//   Query (filtri con lo stesso trucco "$1 IS NULL OR ..." del passo 15c):
//     SELECT to_char(a.data_assegnazione, 'YYYY-MM') AS mese,
//            c.descrizione AS categoria,
//            COUNT(*) AS numero_assegnazioni,
//            SUM(CASE WHEN a.stato = 'Completato' THEN 1 ELSE 0 END) AS numero_completamenti
//       FROM assegnazione_corso a
//       JOIN corsi co          ON co.corso_id = a.corso_id
//       JOIN categorie_corso c ON c.categoria_id = co.categoria_id
//      WHERE a.stato <> 'Annullato'
//        AND ($1::text IS NULL OR to_char(a.data_assegnazione, 'YYYY-MM') = $1)
//        AND ($2::int  IS NULL OR c.categoria_id = $2)
//        AND ($3::int  IS NULL OR a.utente_id = $3)
//      GROUP BY mese, c.descrizione
//      ORDER BY mese, c.descrizione
//   La percentuale si calcola nel service: completamenti / assegnazioni * 100,
//   arrotondata a 2 decimali (66.67 come nell'esempio). Attenzione: COUNT e SUM
//   arrivano da pg come TESTO, vanno convertiti con Number().
//   Scelte da saper motivare: il mese è quello di ASSEGNAZIONE; le annullate non si
//   contano (non devono più essere completate e abbasserebbero la percentuale).
//
// Passo 23: alla fine aggiornare api/mock/mock.http (le richieste di prova, che la
// traccia chiede come "strumento per il test delle API"), il README e le fetch
// del frontend ('/api/richieste' -> '/api/assegnazioni-corsi').
router.use('/richieste', richiesteRoutes);

export default router;
