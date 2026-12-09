// Il service delle statistiche. Il ruolo (solo referenti) lo controlla
// la rotta; qui si validano i filtri e si calcola la percentuale.
import * as statisticheRepository from '../repositories/statisticheRepository.js';
import { ErroreHttp } from '../utils/ErroreHttp.js';
import { leggiFiltroId } from '../utils/validazione.js';

// Un mese nel formato 'AAAA-MM' con il mese da 01 a 12 (es. 2026-11).
function leggiFiltroMese(valore, nome) {
  if (valore === undefined || valore === '') {
    return undefined;
  }
  if (typeof valore !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(valore)) {
    throw new ErroreHttp(400, `Il filtro ${nome} deve essere un mese nel formato AAAA-MM`);
  }
  return valore;
}

// Filtri della query string:
//   ?mese=2026-11                     un solo mese
//   ?meseDa=2026-09&meseA=2026-11     un periodo (si può dare anche solo uno dei due)
//   ?categoriaId=2   ?utenteId=3      categoria e dipendente
// Risposta come nell'esempio della traccia, una riga per mese e categoria:
//   { mese, categoria, numeroAssegnazioni, numeroCompletamenti, percentualeCompletamento }
export async function riepilogo(filtri = {}) {
  const mese = leggiFiltroMese(filtri.mese, 'mese');
  const meseDa = leggiFiltroMese(filtri.meseDa, 'meseDa');
  const meseA = leggiFiltroMese(filtri.meseA, 'meseA');
  if (meseDa && meseA && meseDa > meseA) {
    throw new ErroreHttp(400, 'meseDa non può essere dopo meseA');
  }
  const categoriaId = leggiFiltroId(filtri.categoriaId, 'categoriaId');
  const utenteId = leggiFiltroId(filtri.utenteId, 'utenteId');

  const righe = await statisticheRepository.riepilogo({ mese, meseDa, meseA, categoriaId, utenteId });

  return righe.map((riga) => {
    // COUNT e SUM arrivano dal driver pg come TESTO (sono numeri "grandi", bigint):
    // vanno convertiti con Number() prima di fare i calcoli.
    const numeroAssegnazioni = Number(riga.numero_assegnazioni);
    const numeroCompletamenti = Number(riga.numero_completamenti);
    // Percentuale arrotondata a 2 decimali (66.67 come nell'esempio della traccia).
    // numeroAssegnazioni non è mai 0: un gruppo esiste solo se ha almeno una riga.
    const percentualeCompletamento =
      Math.round((numeroCompletamenti / numeroAssegnazioni) * 10000) / 100;

    return {
      mese: riga.mese,
      categoria: riga.categoria,
      categoriaId: riga.categoria_id,
      numeroAssegnazioni,
      numeroCompletamenti,
      percentualeCompletamento,
    };
  });
}
