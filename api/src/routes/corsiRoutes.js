import { Router } from 'express';
import * as corsiController from '../controllers/corsiController.js';
import { autentica, soloReferenti } from '../middlewares/autenticazione.js';

const router = Router();

// Le rotte del catalogo corsi, montate su /api/corsi (routes/index.js).
// Tutte richiedono il login e il ruolo Referente: "solo un referente Academy può
// creare, modificare o disattivare corsi". Il dipendente vede titolo, categoria e
// durata dei suoi corsi dentro le sue assegnazioni.
//   GET    /                filtri ?categoriaId=2&attivo=true|false
//   GET    /:id
//   POST   /                { titolo, descrizione, categoriaId, durataOre, obbligatorio }
//   PUT    /:id             { titolo, descrizione, categoriaId, durataOre, obbligatorio, attivo }
//   DELETE /:id             409 se il corso ha assegnazioni
//   PUT    /:id/disattiva
router.use(autentica, soloReferenti);

router.get('/', corsiController.elenco);
router.get('/:id', corsiController.dettaglio);
router.post('/', corsiController.crea);
router.put('/:id', corsiController.modifica);
router.delete('/:id', corsiController.elimina);
router.put('/:id/disattiva', corsiController.disattiva);

export default router;
