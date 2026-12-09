import { Router } from 'express';
import * as statisticheController from '../controllers/statisticheController.js';
import { autentica, soloReferenti } from '../middlewares/autenticazione.js';

const router = Router();

// Montata su /api/statistiche (routes/index.js), quindi l'indirizzo è
//   GET /api/statistiche/academy?mese=2026-11&categoriaId=2&utenteId=3
// come nell'esempio della traccia (che filtra la categoria per nome; qui per id,
// come in tutte le altre API). "Le statistiche devono essere visibili solo ai
// referenti Academy": autentica + soloReferenti.
router.get('/academy', autentica, soloReferenti, statisticheController.academy);

export default router;
