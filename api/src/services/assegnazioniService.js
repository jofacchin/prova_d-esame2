// Il service delle assegnazioni: chi vede cosa, le validazioni e gli errori.
// Il ruolo invece lo controlla la rotta (soloReferenti / soloDipendenti):
//   400 = dati non validi, 404 = non esiste (o non è tuo), 409 = stato che non lo permette.
// Il repository dei corsi serve a controllare "esiste ed è attivo", quello degli
// utenti a controllare che l'assegnazione vada a un Dipendente.
import * as assegnazioniRepository from '../repositories/assegnazioniRepository.js';
import * as corsiRepository from '../repositories/corsiRepository.js';
import * as utentiRepository from '../repositories/utentiRepository.js';
import { ErroreHttp } from '../utils/ErroreHttp.js';
import { isDataValida, isIdValido, leggiFiltroId } from '../utils/validazione.js';

// Gli stati della traccia. STATI serve a validare il filtro ?stato=...
// ("lo stato dell'assegnazione deve appartenere all'insieme degli stati previsti").
// Un'assegnazione è ancora APERTA (si può modificare, completare, annullare) se è
// Assegnato o Scaduto; Completato e Annullato sono chiuse.
const STATI = ['Assegnato', 'Completato', 'Scaduto', 'Annullato'];

function isAperta(assegnazione) {
  return assegnazione.stato === 'Assegnato' || assegnazione.stato === 'Scaduto';
}

// Trasforma una riga del database (nomi_con_underscore) nell'oggetto
// JSON della risposta (nomiCamelCase). L'id è quello dell'ASSEGNAZIONE, non del corso.
function mappaAssegnazione(riga) {
  return {
    id: riga.assegnazione_id,
    dataAssegnazione: riga.data_assegnazione,
    dataScadenza: riga.data_scadenza,
    dataCompletamento: riga.data_completamento,
    stato: riga.stato,
    corso: {
      id: riga.corso_id,
      titolo: riga.titolo,
      descrizione: riga.corso_descrizione,
      durataOre: riga.durata_ore,
      obbligatorio: riga.obbligatorio,
    },
    categoria: { id: riga.categoria_id, descrizione: riga.categoria },
    dipendente: { id: riga.utente_id, nome: riga.nome, cognome: riga.cognome },
    referenteId: riga.utente_assegnatario_id,
  };
}

// Il ruolo arriva dal token (req.utente, messo da "autentica").
function isReferente(utente) {
  return utente.ruolo === 'Referente';
}

// La data di oggi nel formato 'AAAA-MM-GG', come le date che arrivano dal client.
function oggi() {
  const d = new Date();
  const mese = String(d.getMonth() + 1).padStart(2, '0');
  const giorno = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mese}-${giorno}`;
}

// "Il sistema deve impedire che un dipendente possa accedere alle
// assegnazioni di altri dipendenti". Il referente vede tutto, il dipendente solo
// le sue; per quelle degli altri risponde 404 (non 403), così non si scopre
// nemmeno che quell'id esiste.
async function trovaVisibile(id, utente) {
  const assegnazione = await assegnazioniRepository.trovaPerId(id);
  if (!assegnazione || (!isReferente(utente) && assegnazione.utente_id !== utente.id)) {
    throw new ErroreHttp(404, 'Assegnazione non trovata');
  }
  return assegnazione;
}

async function trovaMappata(id) {
  return mappaAssegnazione(await assegnazioniRepository.trovaPerId(id));
}

// I filtri arrivano dalla query string (?categoriaId=2): sono sempre TESTO.
// Vuoto o assente = nessun filtro, non valido = 400.
export async function elenco(utente, filtri = {}) {
  const stato = filtri.stato === '' ? undefined : filtri.stato;
  if (stato !== undefined && !STATI.includes(stato)) {
    throw new ErroreHttp(400, `Il filtro stato deve essere uno tra: ${STATI.join(', ')}`);
  }

  const scadenzaEntro = filtri.scadenzaEntro === '' ? undefined : filtri.scadenzaEntro;
  if (scadenzaEntro !== undefined && !isDataValida(scadenzaEntro)) {
    throw new ErroreHttp(400, 'Il filtro scadenzaEntro deve essere una data AAAA-MM-GG');
  }

  const categoriaId = leggiFiltroId(filtri.categoriaId, 'categoriaId');
  const corsoId = leggiFiltroId(filtri.corsoId, 'corsoId');
  const utenteIdFiltro = leggiFiltroId(filtri.utenteId, 'utenteId');

  // La regola di sicurezza dell'elenco: il dipendente vede sempre e solo le sue,
  // anche se nell'indirizzo scrive ?utenteId=... (filtro "solo per referenti").
  const utenteId = isReferente(utente) ? utenteIdFiltro : utente.id;

  const righe = await assegnazioniRepository.trovaConFiltri({
    utenteId,
    stato,
    categoriaId,
    corsoId,
    scadenzaEntro,
  });
  return righe.map(mappaAssegnazione);
}

// Il dettaglio di una sola assegnazione (404 se non è visibile).
export async function dettaglio(id, utente) {
  return mappaAssegnazione(await trovaVisibile(id, utente));
}

// Le validazioni della traccia sui dati inviati dal referente
// { corsoId, utenteId, dataScadenza }.
// dataAssegnazione: oggi per una nuova assegnazione, quella salvata per una modifica.
// corsoIdAttuale: in una modifica il corso già assegnato può restare anche se nel
// frattempo è stato disattivato ("non attivo" vale solo per le NUOVE assegnazioni).
async function validaDati({ corsoId, utenteId, dataScadenza }, dataAssegnazione, corsoIdAttuale) {
  if (!isIdValido(corsoId)) {
    throw new ErroreHttp(400, 'corsoId è obbligatorio e deve essere un intero positivo');
  }
  if (!isIdValido(utenteId)) {
    throw new ErroreHttp(400, 'utenteId è obbligatorio e deve essere un intero positivo');
  }
  if (!isDataValida(dataScadenza)) {
    throw new ErroreHttp(400, 'dataScadenza è obbligatoria nel formato AAAA-MM-GG');
  }
  // Le date 'AAAA-MM-GG' si possono confrontare come testo: l'ordine alfabetico
  // coincide con l'ordine delle date.
  if (dataScadenza < dataAssegnazione) {
    throw new ErroreHttp(400, `La data di scadenza non può precedere la data di assegnazione (${dataAssegnazione})`);
  }

  const corso = await corsiRepository.trovaPerId(corsoId);
  if (!corso) {
    throw new ErroreHttp(400, 'Corso non esistente');
  }
  if (!corso.attivo && corsoId !== corsoIdAttuale) {
    throw new ErroreHttp(400, 'Il corso non è attivo: non può essere usato per nuove assegnazioni');
  }

  const dipendente = await utentiRepository.trovaPerId(utenteId);
  if (!dipendente || dipendente.ruolo !== 'Dipendente') {
    throw new ErroreHttp(400, 'Un corso si può assegnare solo a un dipendente esistente');
  }

  return { corsoId, utenteId, dataScadenza };
}

// Il referente (dal token) assegna un corso a un dipendente (dal body).
export async function crea(dati, utente) {
  const valori = await validaDati(dati, oggi());
  const id = await assegnazioniRepository.inserisci({ ...valori, referenteId: utente.id });
  return trovaMappata(id);
}

// Modifica (solo referente). Si può modificare solo un'assegnazione
// ancora aperta. Il controllo sullo stato si ripete nella query (aggiorna):
// se nel frattempo qualcuno l'ha chiusa, rowCount è 0 e si risponde 409.
export async function modifica(id, dati) {
  const assegnazione = await assegnazioniRepository.trovaPerId(id);
  if (!assegnazione) {
    throw new ErroreHttp(404, 'Assegnazione non trovata');
  }
  if (!isAperta(assegnazione)) {
    throw new ErroreHttp(409, `L'assegnazione è già chiusa (stato ${assegnazione.stato}): non si può modificare`);
  }

  const valori = await validaDati(dati, assegnazione.data_assegnazione, assegnazione.corso_id);
  if (!(await assegnazioniRepository.aggiorna(id, valori))) {
    throw new ErroreHttp(409, "L'assegnazione è stata chiusa nel frattempo: non si può modificare");
  }
  return trovaMappata(id);
}

// Elimina (solo referente). Annullare tiene la riga nello storico con
// stato Annullato; eliminare la cancella (es. assegnazione fatta per errore).
export async function elimina(id) {
  if (!(await assegnazioniRepository.elimina(id))) {
    throw new ErroreHttp(404, 'Assegnazione non trovata');
  }
}

// Completa (solo dipendente, solo le proprie). Si può completare anche
// un'assegnazione Scaduta (corso fatto in ritardo): la data di completamento lo mostra.
// La query controlla di nuovo utente e stato.
export async function completa(id, utente) {
  const assegnazione = await trovaVisibile(id, utente);
  if (!isAperta(assegnazione)) {
    throw new ErroreHttp(409, `L'assegnazione è già chiusa (stato ${assegnazione.stato})`);
  }
  if (!(await assegnazioniRepository.completa(id, utente.id))) {
    throw new ErroreHttp(409, "L'assegnazione è stata chiusa nel frattempo");
  }
  return trovaMappata(id);
}

// Annulla (solo referente): stesso schema di completa.
export async function annulla(id) {
  const assegnazione = await assegnazioniRepository.trovaPerId(id);
  if (!assegnazione) {
    throw new ErroreHttp(404, 'Assegnazione non trovata');
  }
  if (!isAperta(assegnazione)) {
    throw new ErroreHttp(409, `L'assegnazione è già chiusa (stato ${assegnazione.stato})`);
  }
  if (!(await assegnazioniRepository.annulla(id))) {
    throw new ErroreHttp(409, "L'assegnazione è stata chiusa nel frattempo");
  }
  return trovaMappata(id);
}
