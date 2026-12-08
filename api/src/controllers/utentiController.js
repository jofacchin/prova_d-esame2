import * as utentiService from '../services/utentiService.js';

// Passo 4: il controller legge la richiesta (req.body) e scrive la risposta.
// Non contiene regole: passa i dati al service. Non serve cambiare niente qui.
export async function registra(req, res) {
  res.status(201).json(await utentiService.registra(req.body ?? {}));
}

export async function login(req, res) {
  res.json(await utentiService.login(req.body ?? {}));
}

export async function profilo(req, res) {
  res.json(await utentiService.profilo(req.utente.id));
}
