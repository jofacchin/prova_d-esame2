// Il service del catalogo corsi. Il ruolo (solo referenti) lo controlla
// la rotta; qui ci sono le validazioni della traccia e la traduzione degli errori
// di PostgreSQL in risposte comprensibili.
import * as corsiRepository from '../repositories/corsiRepository.js';
import * as categorieRepository from '../repositories/categorieRepository.js';
import { ErroreHttp } from '../utils/ErroreHttp.js';
import { isIdValido, leggiFiltroId } from '../utils/validazione.js';

// Gli stessi limiti delle colonne in schema.sql (VARCHAR(100) e VARCHAR(500)).
const LUNGHEZZA_MASSIMA_TITOLO = 100;
const LUNGHEZZA_MASSIMA_DESCRIZIONE = 500;

// Riga del database -> oggetto JSON della risposta.
function mappaCorso(riga) {
  return {
    id: riga.corso_id,
    titolo: riga.titolo,
    descrizione: riga.descrizione,
    categoria: { id: riga.categoria_id, descrizione: riga.categoria },
    durataOre: riga.durata_ore,
    obbligatorio: riga.obbligatorio,
    attivo: riga.attivo,
  };
}

async function trovaEsistente(id) {
  const corso = await corsiRepository.trovaPerId(id);
  if (!corso) {
    throw new ErroreHttp(404, 'Corso non trovato');
  }
  return corso;
}

// Filtri della query string: ?categoriaId=2&attivo=true. "attivo" arriva come
// testo: si accettano solo 'true' e 'false'.
export async function elenco(filtri = {}) {
  const categoriaId = leggiFiltroId(filtri.categoriaId, 'categoriaId');

  let attivo;
  if (filtri.attivo === 'true') {
    attivo = true;
  } else if (filtri.attivo === 'false') {
    attivo = false;
  } else if (filtri.attivo !== undefined && filtri.attivo !== '') {
    throw new ErroreHttp(400, 'Il filtro attivo deve essere true o false');
  }

  const righe = await corsiRepository.trovaConFiltri({ categoriaId, attivo });
  return righe.map(mappaCorso);
}

export async function dettaglio(id) {
  return mappaCorso(await trovaEsistente(id));
}

// Le validazioni della traccia: "un corso deve avere un titolo", "deve avere una
// categoria", "la durata prevista deve essere maggiore di zero".
// conAttivo: true per la modifica, dove anche "attivo" fa parte dei dati.
async function validaDati(dati, conAttivo) {
  const { titolo, descrizione, categoriaId, durataOre, obbligatorio, attivo } = dati;

  if (typeof titolo !== 'string' || titolo.trim() === '') {
    throw new ErroreHttp(400, 'Il titolo è obbligatorio');
  }
  if (titolo.trim().length > LUNGHEZZA_MASSIMA_TITOLO) {
    throw new ErroreHttp(400, `Il titolo può avere al massimo ${LUNGHEZZA_MASSIMA_TITOLO} caratteri`);
  }
  if (typeof descrizione !== 'string' || descrizione.trim() === '') {
    throw new ErroreHttp(400, 'La descrizione è obbligatoria');
  }
  if (descrizione.trim().length > LUNGHEZZA_MASSIMA_DESCRIZIONE) {
    throw new ErroreHttp(400, `La descrizione può avere al massimo ${LUNGHEZZA_MASSIMA_DESCRIZIONE} caratteri`);
  }
  if (!isIdValido(categoriaId)) {
    throw new ErroreHttp(400, 'La categoria è obbligatoria (categoriaId intero positivo)');
  }
  // isIdValido controlla "intero tra 1 e il massimo di una colonna INTEGER":
  // è proprio quello che serve anche per la durata in ore.
  if (!isIdValido(durataOre)) {
    throw new ErroreHttp(400, 'La durata deve essere un numero intero di ore maggiore di zero');
  }
  if (typeof obbligatorio !== 'boolean') {
    throw new ErroreHttp(400, 'obbligatorio deve essere true o false');
  }
  if (conAttivo && typeof attivo !== 'boolean') {
    throw new ErroreHttp(400, 'attivo deve essere true o false');
  }
  if (!(await categorieRepository.esiste(categoriaId))) {
    throw new ErroreHttp(400, 'Categoria non esistente');
  }

  return {
    titolo: titolo.trim(),
    descrizione: descrizione.trim(),
    categoriaId,
    durataOre,
    obbligatorio,
    attivo,
  };
}

// Il titolo è UNIQUE nello schema: un doppione fa fallire la query con l'errore
// 23505, che diventa 409 (come l'email già registrata in utentiService).
function traduciTitoloDoppio(err) {
  if (err.code === '23505') {
    throw new ErroreHttp(409, 'Esiste già un corso con questo titolo');
  }
  throw err;
}

export async function crea(dati) {
  const valori = await validaDati(dati, false);
  try {
    const id = await corsiRepository.inserisci(valori);
    return mappaCorso(await corsiRepository.trovaPerId(id));
  } catch (err) {
    traduciTitoloDoppio(err);
  }
}

export async function modifica(id, dati) {
  await trovaEsistente(id);
  const valori = await validaDati(dati, true);
  try {
    await corsiRepository.aggiorna(id, valori);
  } catch (err) {
    traduciTitoloDoppio(err);
  }
  return mappaCorso(await corsiRepository.trovaPerId(id));
}

// "Un corso non può essere eliminato se ha assegnazioni collegate": lo impedisce
// la chiave esterna (errore 23503); qui diventa un 409 che spiega cosa fare.
export async function elimina(id) {
  try {
    if (!(await corsiRepository.elimina(id))) {
      throw new ErroreHttp(404, 'Corso non trovato');
    }
  } catch (err) {
    if (err.code === '23503') {
      throw new ErroreHttp(409, 'Il corso ha assegnazioni collegate: non si può eliminare, si può solo disattivare');
    }
    throw err;
  }
}

// Un corso disattivato resta nelle assegnazioni che ha già, ma non si può più
// usare per quelle nuove (controllo nel service delle assegnazioni).
export async function disattiva(id) {
  if (!(await corsiRepository.disattiva(id))) {
    throw new ErroreHttp(404, 'Corso non trovato');
  }
  return mappaCorso(await corsiRepository.trovaPerId(id));
}
