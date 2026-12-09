import * as assegnazioniService from '../services/assegnazioniService.js';
import { leggiId } from '../utils/validazione.js';

// Il controller non contiene regole. Ogni funzione:
//   1. legge dalla richiesta quello che serve:
//        req.params.id -> l'id nell'indirizzo (/api/assegnazioni-corsi/7), controllato con leggiId (400 se non valido)
//        req.query     -> i filtri dopo il "?" (?stato=Completato&categoriaId=2), sempre TESTO
//        req.body      -> il JSON inviato (POST e PUT)
//        req.utente    -> { id, ruolo } preso dal token dal middleware "autentica"
//   2. chiama il service;
//   3. scrive la risposta: 200 con il JSON (res.json), 201 per una creazione, 204 senza corpo per un'eliminazione.
// Gli errori (ErroreHttp) lanciati dal service arrivano da soli al middleware gestioneErrori.

export async function elenco(req, res) {
  res.json(await assegnazioniService.elenco(req.utente, req.query));
}

export async function dettaglio(req, res) {
  res.json(await assegnazioniService.dettaglio(leggiId(req.params.id), req.utente));
}

export async function crea(req, res) {
  res.status(201).json(await assegnazioniService.crea(req.body ?? {}, req.utente));
}

export async function modifica(req, res) {
  res.json(await assegnazioniService.modifica(leggiId(req.params.id), req.body ?? {}));
}

export async function elimina(req, res) {
  await assegnazioniService.elimina(leggiId(req.params.id));
  res.status(204).end();
}

export async function completa(req, res) {
  res.json(await assegnazioniService.completa(leggiId(req.params.id), req.utente));
}

export async function annulla(req, res) {
  res.json(await assegnazioniService.annulla(leggiId(req.params.id)));
}
