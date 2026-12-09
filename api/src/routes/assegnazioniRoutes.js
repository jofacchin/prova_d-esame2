import { Router } from 'express';
import * as assegnazioniController from '../controllers/assegnazioniController.js';
import { autentica, soloDipendenti, soloReferenti } from '../middlewares/autenticazione.js';

const router = Router();

// Le rotte delle assegnazioni, montate su /api/assegnazioni-corsi (routes/index.js).

// Tutte le rotte di questo file richiedono il login
// (traccia: "nessuna API pubblica prevista", a parte registrazione e login).
router.use(autentica);

// Le 7 operazioni della traccia:
//   GET    /               tutti           elenco con filtri; il dipendente vede solo le sue (service)
//   GET    /:id            tutti           dettaglio; 404 se è di un altro dipendente (service)
//   POST   /               soloReferenti   assegnare un corso a un dipendente
//   PUT    /:id            soloReferenti   modificare un'assegnazione
//   DELETE /:id            soloReferenti   eliminare un'assegnazione
//   PUT    /:id/completa   soloDipendenti  segnare come completato (solo le proprie: service e query)
//   PUT    /:id/annulla    soloReferenti   annullare un'assegnazione
//
// Il RUOLO si controlla qui, nella rotta (403): non basta nascondere il bottone
// nel frontend. Per modifica, elimina e annulla il service non ricontrolla il ruolo.
// Una rotta con un percorso fisso (es. /riepilogo) va scritta PRIMA di /:id,
// altrimenti Express prenderebbe "riepilogo" come se fosse un id.
router.get('/', assegnazioniController.elenco);
router.get('/:id', assegnazioniController.dettaglio);
router.post('/', soloReferenti, assegnazioniController.crea);
router.put('/:id', soloReferenti, assegnazioniController.modifica);
router.delete('/:id', soloReferenti, assegnazioniController.elimina);
router.put('/:id/completa', soloDipendenti, assegnazioniController.completa);
router.put('/:id/annulla', soloReferenti, assegnazioniController.annulla);

export default router;
