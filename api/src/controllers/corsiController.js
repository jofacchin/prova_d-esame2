import * as corsiService from '../services/corsiService.js';
import { leggiId } from '../utils/validazione.js';

// Il controller dei corsi, costruito come quello delle assegnazioni:
// legge params, query e body, chiama il service e scrive la risposta.

export async function elenco(req, res) {
  res.json(await corsiService.elenco(req.query));
}

export async function dettaglio(req, res) {
  res.json(await corsiService.dettaglio(leggiId(req.params.id)));
}

export async function crea(req, res) {
  res.status(201).json(await corsiService.crea(req.body ?? {}));
}

export async function modifica(req, res) {
  res.json(await corsiService.modifica(leggiId(req.params.id), req.body ?? {}));
}

export async function elimina(req, res) {
  await corsiService.elimina(leggiId(req.params.id));
  res.status(204).end();
}

export async function disattiva(req, res) {
  res.json(await corsiService.disattiva(leggiId(req.params.id)));
}
