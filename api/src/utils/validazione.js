import { ErroreHttp } from './ErroreHttp.js';

const MASSIMO_INTEGER = 2147483647;

export function isIdValido(valore) {
  return Number.isInteger(valore) && valore >= 1 && valore <= MASSIMO_INTEGER;
}

export function leggiId(valore) {
  const id = /^\d+$/.test(valore) ? Number(valore) : NaN;
  if (!isIdValido(id)) {
    throw new ErroreHttp(400, 'Id non valido');
  }
  return id;
}

// Legge un id facoltativo dalla query string (che è sempre testo):
// vuoto o assente -> undefined (nessun filtro), non valido -> 400.
export function leggiFiltroId(valore, nome) {
  if (valore === undefined || valore === '') {
    return undefined;
  }
  const id = /^\d+$/.test(valore) ? Number(valore) : NaN;
  if (!isIdValido(id)) {
    throw new ErroreHttp(400, `Il filtro ${nome} deve essere un intero positivo`);
  }
  return id;
}

export function isDataValida(valore) {
  if (typeof valore !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valore)) {
    return false;
  }
  const data = new Date(`${valore}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valore;
}
