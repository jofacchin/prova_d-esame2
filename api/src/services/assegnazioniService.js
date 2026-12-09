// Passo 16: il service va sistemato DOPO il repository (passo 15), perché lo usa.
// Qui stanno le regole della traccia: chi può fare cosa, validazioni, errori 400/404/409.
// Oggi è convertito a metà: alcune righe usano "corso", altre ancora "richiesta".
// Rinominare il file in assegnazioniService.js.
//
// Passo 16a: gli import. Qui si importa "richiesteRepository", ma sotto il codice usa
// "corsoRepository", che non esiste: ReferenceError -> errore 500 a ogni chiamata.
// Diventano:
//   import * as assegnazioniRepository from '../repositories/assegnazioniRepository.js';
//   import * as corsiRepository from '../repositories/corsiRepository.js';   // passo 20
//   import * as utentiRepository from '../repositories/utentiRepository.js';
// categorieRepository qui non serve più: chi assegna sceglie un CORSO, che ha già
// la sua categoria. Servono invece il corso (esiste? è attivo?) e il dipendente.
// Le variabili "corso" vanno chiamate "assegnazione"/"assegnazioni": sono assegnazioni.
import * as richiesteRepository from '../repositories/richiesteRepository.js';
import * as categorieRepository from '../repositories/categorieRepository.js';
import { ErroreHttp } from '../utils/ErroreHttp.js';
import { isDataValida, isIdValido } from '../utils/validazione.js';

// Passo 16b: le costanti diventano gli stati della traccia, al posto di
// IN_ATTESA e della motivazione:
//   const ASSEGNATO = 'Assegnato';
//   const STATI = ['Assegnato', 'Completato', 'Scaduto', 'Annullato'];
// STATI serve a validare il filtro ?stato=... (traccia: "lo stato deve appartenere
// all'insieme degli stati previsti").
const IN_ATTESA = 'In attesa';
const LUNGHEZZA_MASSIMA_MOTIVAZIONE = 500;

// Passo 16c: questa funzione trasforma una riga del database (nomi_con_underscore)
// nell'oggetto JSON della risposta (nomiCamelCase). Oggi legge colonne che non
// esistono (data_corso, motivazione, data_valutazione...) e usa corso_id come id:
// SBAGLIATO, l'id è assegnazione_id (lo stesso corso è assegnato a più dipendenti).
// Con la SELECT del passo 15b diventa mappaAssegnazione:
//   {
//     id: riga.assegnazione_id,
//     dataAssegnazione: riga.data_assegnazione,
//     dataScadenza: riga.data_scadenza,
//     dataCompletamento: riga.data_completamento,
//     stato: riga.stato,
//     corso: { id: riga.corso_id, titolo: riga.titolo, durataOre: riga.durata_ore,
//              obbligatorio: riga.obbligatorio },
//     categoria: { id: riga.categoria_id, descrizione: riga.categoria },
//     dipendente: { id: riga.utente_id, nome: riga.nome, cognome: riga.cognome },
//     referenteId: riga.utente_assegnatario_id,
//   }
function mappaCorso(corso) {
  return {
    id: corso.corso_id,
    dataRichiesta: corso.data_corso,
    dataInizio: corso.data_inizio_corso,
    dataFine: corso.data_fine_corso,
    categoria: { id: corso.categoria_id, descrizione: corso.categoria },
    motivazione: corso.descrizione,
    stato: corso.stato,
    utente: { id: corso.utente_id, nome: corso.nome, cognome: corso.cognome },
    dataValutazione: corso.data_valutazione,
    utenteValutazioneId: corso.utente_valutazione_id,
  };
}

// Passo 16d: già a posto. Il ruolo arriva dal token ed è 'Referente' come nel database.
function isReferente(utente) {
  return utente.ruolo === 'Referente';
}

// Passo 16e: la regola resta valida ed è richiesta dalla traccia ("impedire che un
// dipendente possa accedere alle assegnazioni di altri dipendenti"): il referente
// vede tutto, il dipendente solo le sue, altrimenti 404 (non 403: così non si
// scopre nemmeno che quell'id esiste). Cambiano solo i nomi:
// assegnazioniRepository e il messaggio 'Assegnazione non trovata'.
async function trovaVisibile(id, utente) {
  const corso = await corsoRepository.trovaPerId(id);
  if (!corso || (!isReferente(utente) && corso.utente_id !== utente.id)) {
    throw new ErroreHttp(404, 'Corso non trovato');
  }
  return corso;
}

async function trovaMappata(id) {
  return mappaCorso(await corsoRepository.trovaPerId(id));
}

// Passo 16f: elenco(utente, filtri) con i filtri dalla query string
// (es. GET /api/assegnazioni-corsi?stato=Completato&categoriaId=2).
// 1. Validare ogni filtro presente: stato dentro STATI, categoriaId/corsoId/utenteId
//    con leggiId (dalla query string arrivano come TESTO), scadenzaEntro con isDataValida.
//    Un filtro sbagliato -> 400.
// 2. LA regola di sicurezza:
//      const utenteId = isReferente(utente) ? filtri.utenteId : utente.id;
//    il dipendente vede sempre e solo le sue, anche se nell'indirizzo scrive
//    ?utenteId=3 (traccia: filtro per dipendente "solo per referenti").
// 3. return (await assegnazioniRepository.trovaConFiltri({ ...filtri, utenteId })).map(mappaAssegnazione);
// Attenzione: oggi qui si chiama corsoRepository.trovaTutti(), ma nel repository la
// funzione si chiama trovaTutte(): con trovaConFiltri il problema sparisce.
export async function elenco(utente) {
  const corso = isReferente(utente)
    ? await corsoRepository.trovaTutti()
    : await corsoRepository.trovaPerUtente(utente.id);
  return corso.map(mappaCorso);
}

// Passo 16g: non c'è più niente "da approvare": si elimina (come la sua rotta).
// L'elenco filtrato per stato lo fa già elenco().
export async function daApprovare() {
  const corso = await corsoRepository.trovaInAttesa();
  return corso.map(mappaCorso);
}

// Passo 16h: dettaglio resta uguale (con mappaAssegnazione).
export async function dettaglio(id, utente) {
  return mappaCorso(await trovaVisibile(id, utente));
}

// Passo 16i: la validazione cambia campi. Il body inviato dal referente diventa
//   { corsoId, utenteId, dataScadenza }
// Controlli (sono quelli della traccia):
// - corsoId e utenteId obbligatori: isIdValido -> 400
//   ("una assegnazione deve essere associata a un corso / a un dipendente");
// - dataScadenza: isDataValida -> 400;
// - dataScadenza >= data di assegnazione -> 400. La data di assegnazione è OGGI per
//   una nuova assegnazione, quella salvata per una modifica: passarla come secondo
//   parametro, validaDati(dati, dataAssegnazione). Le date 'AAAA-MM-GG' si
//   confrontano con < e > come testo, come già si faceva con dataFine < dataInizio;
// - il corso esiste (400) ed è attivo: "un corso non attivo non può essere usato
//   per nuove assegnazioni" -> 400 'Il corso non è attivo';
// - l'utente esiste ed è un Dipendente -> 400 (non si assegna un corso a un referente).
// Si tolgono dataInizio, dataFine, categoriaId e motivazione.
async function validaDati({ dataInizio, dataFine, categoriaId, motivazione }) {
  if (!isDataValida(dataInizio) || !isDataValida(dataFine)) {
    throw new ErroreHttp(400, 'dataInizio e dataFine sono obbligatorie nel formato AAAA-MM-GG');
  }
  if (dataFine < dataInizio) {
    throw new ErroreHttp(400, 'dataFine non può precedere dataInizio');
  }
  if (!isIdValido(categoriaId)) {
    throw new ErroreHttp(400, 'categoriaId deve essere un intero positivo');
  }
  if (typeof motivazione !== 'string' || motivazione.trim() === '') {
    throw new ErroreHttp(400, 'La motivazione è obbligatoria');
  }
  if (motivazione.trim().length > LUNGHEZZA_MASSIMA_MOTIVAZIONE) {
    throw new ErroreHttp(400, `La motivazione può avere al massimo ${LUNGHEZZA_MASSIMA_MOTIVAZIONE} caratteri`);
  }
  if (!(await categorieRepository.esiste(categoriaId))) {
    throw new ErroreHttp(400, 'Categoria non esistente');
  }
  return { dataInizio, dataFine, categoriaId, motivazione: motivazione.trim() };
}

// Passo 16j: crea (solo referente, lo controlla la rotta). Prima la creava il
// dipendente per sé (utenteId: utente.id); ora il referente per un dipendente:
//   const valori = await validaDati(dati, oggi);   // valori.utenteId è il DIPENDENTE
//   const id = await assegnazioniRepository.inserisci({ ...valori, referenteId: utente.id });
//   return trovaMappata(id);
// "utente" qui è chi ha fatto il login (dal token), cioè il referente.
// Per "oggi" in formato AAAA-MM-GG: new Date().toISOString().slice(0, 10).
export async function crea(dati, utente) {
  const valori = await validaDati(dati);
  const id = await corsoRepository.inserisci({ ...valori, utenteId: utente.id });
  return trovaMappata(id);
}

// Passo 16k: modifica (solo referente). Qui c'è il secondo errore: la riga sotto si
// chiama "corso", ma subito dopo si legge "richiesta.stato" -> ReferenceError.
// La regola va ribaltata: prima modificava solo il proprietario (dipendente),
// ora il referente, quindi il controllo "Puoi modificare solo i tuoi" si toglie.
// Diventa:
//   1. const assegnazione = await assegnazioniRepository.trovaPerId(id);  -> 404 se manca
//   2. se lo stato è Completato o Annullato -> 409 'Assegnazione già chiusa'
//      (Assegnato e Scaduto si possono ancora modificare, es. per allungare la scadenza);
//   3. const valori = await validaDati(dati, assegnazione.data_assegnazione);
//   4. aggiorna del passo 15f: se restituisce false -> 409 (qualcuno l'ha chiusa nel frattempo).
export async function modifica(id, dati, utente) {
  const corso = await trovaVisibile(id, utente);
  if (corso.utente_id !== utente.id) {
    throw new ErroreHttp(403, 'Puoi modificare solo i tuoi corsi ');
  }
  if (richiesta.stato !== IN_ATTESA) {
    throw new ErroreHttp(409, 'La richiesta è già stata valutata e non può essere modificata');
  }

  const valori = await validaDati(dati);
  if (!(await richiesteRepository.aggiornaInAttesa(id, valori))) {
    throw new ErroreHttp(409, 'La richiesta è già stata valutata e non può essere modificata');
  }
  return trovaMappata(id);
}

// Passo 16l: elimina (solo referente, lo controlla la rotta). Si semplifica:
//   if (!(await assegnazioniRepository.elimina(id))) -> 404 'Assegnazione non trovata'
// La parte del dipendente ("solo le sue In attesa") si toglie.
// Differenza da saper spiegare: ANNULLARE tiene la riga con stato Annullato (resta
// nello storico e nelle statistiche), ELIMINARE la cancella (es. assegnazione fatta per errore).
export async function elimina(id, utente) {
  const richiesta = await trovaVisibile(id, utente);

  if (isReferente(utente)) {
    await richiesteRepository.elimina(id);
    return;
  }

  if (richiesta.stato !== IN_ATTESA || !(await richiesteRepository.eliminaInAttesa(id))) {
    throw new ErroreHttp(409, 'La richiesta è già stata valutata: solo un referente può eliminarla');
  }
}

// Passo 16m: valuta/approva/rifiuta diventano completa e annulla (passo 15h).
//
//   export async function completa(id, utente) {      // solo dipendente (rotta)
//     const assegnazione = await trovaVisibile(id, utente);   // 404 se è di un altro
//     if (assegnazione.stato !== 'Assegnato' && assegnazione.stato !== 'Scaduto')
//       -> 409 'Assegnazione già completata o annullata'
//     if (!(await assegnazioniRepository.completa(id, utente.id))) -> 409
//     return trovaMappata(id);
//   }
//   Scelta da saper motivare: qui si permette di completare anche un corso Scaduto
//   (fatto in ritardo); la data di completamento mostra il ritardo. Se preferisci
//   vietarlo, togli 'Scaduto' dal controllo e aggiungi "AND data_scadenza >= CURRENT_DATE"
//   nella query.
//
//   export async function annulla(id) {               // solo referente (rotta)
//     stesso schema: trovaPerId -> 404; stato non Assegnato/Scaduto -> 409;
//     assegnazioniRepository.annulla(id); return trovaMappata(id);
//   }
async function valuta(id, nuovoStato, utente) {
  const richiesta = await richiesteRepository.trovaPerId(id);
  if (!richiesta) {
    throw new ErroreHttp(404, 'Richiesta non trovata');
  }
  if (
    richiesta.stato !== IN_ATTESA ||
    !(await richiesteRepository.valutaInAttesa(id, nuovoStato, utente.id))
  ) {
    throw new ErroreHttp(409, 'La richiesta è già stata valutata');
  }
  return trovaMappata(id);
}

export function approva(id, utente) {
  return valuta(id, 'Approvato', utente);
}

export function rifiuta(id, utente) {
  return valuta(id, 'Rifiutato', utente);
}
