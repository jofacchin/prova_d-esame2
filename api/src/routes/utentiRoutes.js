import { Router } from 'express';
import * as utentiController from '../controllers/utentiController.js';
import { autentica, soloReferenti } from '../middlewares/autenticazione.js';

const router = Router();

// Montato su /api/utenti (routes/index.js):
//   POST /api/utenti/register   crea un account (ruolo sempre Dipendente)
//   POST /api/utenti/login      restituisce il token
//   GET  /api/utenti/me         dati dell'utente collegato
//   GET  /api/utenti/dipendenti elenco dei dipendenti, solo referenti
// register e login non hanno "autentica": si chiamano senza essere collegati.
router.post('/register', utentiController.registra);
router.post('/login', utentiController.login);
router.get('/me', autentica, utentiController.profilo);
router.get('/dipendenti', autentica, soloReferenti, utentiController.dipendenti);

export default router;
