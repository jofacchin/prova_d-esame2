import { verificaToken } from '../utils/token.js';

export function autentica(req, res, next) {
  const intestazione = req.get('Authorization') ?? '';
  const [schema, token] = intestazione.split(' ');

  if (schema !== 'Bearer' || !token) {
    res.set('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ errore: 'Token mancante' });
  }

  try {
    const payload = verificaToken(token);
    req.utente = { id: Number(payload.sub), ruolo: payload.ruolo };
    next();
  } catch (err) {
    res.set('WWW-Authenticate', 'Bearer error="invalid_token"');
    const errore = err.name === 'TokenExpiredError' ? 'Token scaduto' : 'Token non valido';
    return res.status(401).json({ errore });
  }
}

export function richiediRuolo(...ruoliAmmessi) {
  return (req, res, next) => {
    if (!req.utente) {
      res.set('WWW-Authenticate', 'Bearer');
      return res.status(401).json({ errore: 'Token mancante' });
    }
    if (!ruoliAmmessi.includes(req.utente.ruolo)) {
      return res.status(403).json({ errore: 'Operazione non consentita per il tuo ruolo' });
    }
    next();
  };
}

// Passo 9 (fatto): il valore del ruolo è giusto, 'Referente' come nel database.
// Passo 13: il NOME della costante dice ancora "Responsabili" ed è fuorviante. Rinominarla in
//   export const soloReferenti = richiediRuolo('Referente');
// poi cercare "soloResponsabili" in api/src (oggi c'è solo in routes/richiesteRoutes.js)
// e sostituirlo con soloReferenti.
// Servono tutte e due le costanti, la traccia divide le operazioni così:
//   soloReferenti:  catalogo corsi, assegnare/modificare/annullare/eliminare
//                   assegnazioni, elenco dipendenti, statistiche;
//   soloDipendenti: completare un'assegnazione (PUT .../completa).
// Il resto del file (autentica, richiediRuolo) non cambia: legge il ruolo dal token
// e non dipende dalle tabelle.
export const soloResponsabili = richiediRuolo('Referente');
export const soloDipendenti = richiediRuolo('Dipendente');
