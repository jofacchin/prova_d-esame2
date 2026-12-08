import { Router } from 'express';
import * as richiesteController from '../controllers/richiesteController.js';
// Passo 18: rinominare il file in assegnazioniRoutes.js; dopo il passo 13 qui si
// importa soloReferenti al posto di soloResponsabili.
import { autentica, soloDipendenti, soloResponsabili } from '../middlewares/autenticazione.js';

const router = Router();

// Tutte le rotte di questo file richiedono il login: resta così
// (traccia: "nessuna API pubblica prevista", a parte registrazione e login).
router.use(autentica);

// Passo 18a: le rotte diventano quelle dell'esempio della traccia
// (montate su /api/assegnazioni-corsi al passo 19):
//
//   GET    /               tutti           elenco con filtri; il dipendente vede solo le sue (passo 16f)
//   GET    /:id            tutti           dettaglio; 404 se è di un altro dipendente
//   POST   /               soloReferenti   assegnare un corso         (oggi: soloDipendenti!)
//   PUT    /:id            soloReferenti   modificare un'assegnazione
//   DELETE /:id            soloReferenti   eliminare un'assegnazione
//   PUT    /:id/completa   soloDipendenti  segnare come completato (solo le proprie)
//   PUT    /:id/annulla    soloReferenti   annullare un'assegnazione
//
// Si tolgono /da-approvare, /:id/approva e /:id/rifiuta.
// Il controllo del ruolo sta qui, nella rotta: la traccia dice che non basta
// nascondere il bottone nel frontend, è il backend che deve rispondere 403.
// Regola che resta valida: le rotte con un percorso fisso (es. /da-approvare)
// vanno scritte PRIMA di quelle con parametro (/:id), altrimenti Express
// prenderebbe "da-approvare" come se fosse un id. /:id/completa non ha questo
// problema: ha un pezzo in più e non si confonde con /:id.
router.get('/', richiesteController.elenco);
router.get('/da-approvare', soloResponsabili, richiesteController.daApprovare);
router.get('/:id', richiesteController.dettaglio);
router.post('/', soloDipendenti, richiesteController.crea);
router.put('/:id', richiesteController.modifica);
router.delete('/:id', richiesteController.elimina);
router.put('/:id/approva', soloResponsabili, richiesteController.approva);
router.put('/:id/rifiuta', soloResponsabili, richiesteController.rifiuta);

export default router;
