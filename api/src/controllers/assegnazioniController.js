import * as richiesteService from '../services/assegnazioniService.js';
import { leggiId } from '../utils/validazione.js';

// Passo 17: il controller non contiene regole, quindi cambia poco.
// - Rinominare il file in assegnazioniController.js e importare assegnazioniService.
// - elenco passa anche i filtri, che arrivano nella query string (?stato=...&categoriaId=...):
//     res.json(await assegnazioniService.elenco(req.utente, req.query));
//   req.query contiene solo TESTO: la conversione e la validazione le fa il service (passo 16f).
// - Togliere daApprovare, approva e rifiuta (passi 16g e 16m).
// - Aggiungere completa e annulla, scritti come approva:
//     export async function completa(req, res) {
//       res.json(await assegnazioniService.completa(leggiId(req.params.id), req.utente));
//     }
//     export async function annulla(req, res) {
//       res.json(await assegnazioniService.annulla(leggiId(req.params.id)));
//     }
// leggiId, req.body e req.utente (dal token) si usano esattamente come prima.

export async function elenco(req, res) {
  res.json(await richiesteService.elenco(req.utente));
}

export async function daApprovare(req, res) {
  res.json(await richiesteService.daApprovare());
}

export async function dettaglio(req, res) {
  res.json(await richiesteService.dettaglio(leggiId(req.params.id), req.utente));
}

export async function crea(req, res) {
  res.status(201).json(await richiesteService.crea(req.body ?? {}, req.utente));
}

export async function modifica(req, res) {
  res.json(await richiesteService.modifica(leggiId(req.params.id), req.body ?? {}, req.utente));
}

export async function elimina(req, res) {
  await richiesteService.elimina(leggiId(req.params.id), req.utente);
  res.status(204).end();
}

export async function approva(req, res) {
  res.json(await richiesteService.approva(leggiId(req.params.id), req.utente));
}

export async function rifiuta(req, res) {
  res.json(await richiesteService.rifiuta(leggiId(req.params.id), req.utente));
}
