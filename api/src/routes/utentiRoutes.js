import { Router } from 'express';
import * as utentiController from '../controllers/utentiController.js';
import { autentica } from '../middlewares/autenticazione.js';

const router = Router();

// Passo 3: qui iniziano le API del login. In server.js questo router è montato
// su /api/utenti (passando da routes/index.js), quindi gli indirizzi completi sono:
//   POST /api/utenti/register -> crea un account
//   POST /api/utenti/login    -> restituisce il token
//   GET  /api/utenti/me       -> dati dell'utente collegato
// register e login NON hanno "autentica": chiunque può chiamarle anche senza
// account, ed è proprio quello che vogliamo. Non serve cambiare niente qui.
router.post('/register', utentiController.registra);
router.post('/login', utentiController.login);
// Passo 3b: /me invece richiede il token (middleware "autentica", vedi passo 8).
router.get('/me', autentica, utentiController.profilo);
// Passo 21: la traccia vuole che il referente possa "visualizzare l'elenco dei dipendenti"
// (serve anche per la tendina "assegna a" e per il filtro per dipendente). Si aggiunge qui:
//   router.get('/dipendenti', autentica, soloReferenti, utentiController.dipendenti);
// controller -> service -> repository come per /me, con la query
//   SELECT utente_id, nome, cognome, email FROM utenti
//    WHERE ruolo = 'Dipendente' ORDER BY cognome, nome
// (mai password_hash). Va scritta PRIMA di un'eventuale rotta /:id.

export default router;
