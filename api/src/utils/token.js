import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

// Passo 8: il token contiene { sub: id dell'utente, ruolo }.
// Il ruolo viene copiato così com'è dal database ('Dipendente' o 'Referente'),
// quindi qui non serve cambiare niente.
export function firmaToken(utente) {
  return jwt.sign(
    { sub: String(utente.utente_id), ruolo: utente.ruolo },
    config.jwtSecret,
    { algorithm: 'HS256', expiresIn: config.jwtExpiresIn }
  );
}

export function verificaToken(token) {
  return jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
}
