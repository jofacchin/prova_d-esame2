import * as utentiRepository from '../repositories/utentiRepository.js';
import { ErroreHttp } from '../utils/ErroreHttp.js';
import { hashPassword, verificaPassword } from '../utils/password.js';
import { firmaToken } from '../utils/token.js';

function mappaUtente(utente) {
  return {
    id: utente.utente_id,
    nome: utente.nome,
    cognome: utente.cognome,
    email: utente.email,
    ruolo: utente.ruolo,
  };
}

// Passo 5: registrazione ("tutti possono creare un account").
//   1. controlla che nome, cognome, email e password ci siano e siano validi (errore 400);
//   2. trasforma la password in hash con bcrypt;
//   3. salva l'utente: se l'email esiste già PostgreSQL dà l'errore 23505 -> 409.
//   Il ruolo NON viene letto dal body: lo mette il database con il DEFAULT 'Dipendente'.
//   Così nessuno può registrarsi da solo come Referente. Funziona già con il
//   nuovo database, non serve cambiare niente.
export async function registra({ nome, cognome, email, password }) {
  if (
    typeof nome !== 'string' ||
    typeof cognome !== 'string' ||
    typeof email !== 'string' ||
    typeof password !== 'string'
  ) {
    throw new ErroreHttp(400, 'Nome, cognome, email e password sono obbligatori');
  }

  const nomePulito = nome.trim();
  const cognomePulito = cognome.trim();

  if (nomePulito === '' || cognomePulito === '') {
    throw new ErroreHttp(400, 'Nome e cognome non possono essere vuoti');
  }
  if (nomePulito.length > 50 || cognomePulito.length > 50) {
    throw new ErroreHttp(400, 'Nome e cognome possono avere al massimo 50 caratteri');
  }
  if (email.trim() === '' || !email.includes('@')) {
    throw new ErroreHttp(400, 'Email non valida');
  }
  if (email.length > 100) {
    throw new ErroreHttp(400, 'Email troppo lunga (massimo 100 caratteri)');
  }
  if (password.length < 8) {
    throw new ErroreHttp(400, 'La password deve avere almeno 8 caratteri');
  }

  const passwordHash = await hashPassword(password);

  try {
    const utente = await utentiRepository.inserisci({
      nome: nomePulito,
      cognome: cognomePulito,
      email,
      passwordHash,
    });
    return mappaUtente(utente);
  } catch (err) {
    if (err.code === '23505') {
      throw new ErroreHttp(409, 'Email già registrata');
    }
    throw err;
  }
}

// Passo 6: login ("tutti, con il loro ruolo, possono accedere").
//   1. cerca l'utente per email (passo 7);
//   2. confronta la password con l'hash: se l'utente non c'è o la password è
//      sbagliata risponde 401 "Credenziali non valide";
//   3. crea il token con dentro id e ruolo (passo 8) e lo restituisce insieme
//      a { id, email, ruolo }. Il ruolo è letto dal database, quindi arriva
//      già 'Dipendente' o 'Referente': non serve cambiare niente.
export async function login({ email, password }) {
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new ErroreHttp(400, 'Email e password sono obbligatorie');
  }

  const utente = await utentiRepository.trovaPerEmailConHash(email);
  if (!utente || !(await verificaPassword(password, utente.password_hash))) {
    throw new ErroreHttp(401, 'Credenziali non valide');
  }

  return {
    token: firmaToken(utente),
    utente: { id: utente.utente_id, email: utente.email, ruolo: utente.ruolo },
  };
}

export async function profilo(utenteId) {
  const utente = await utentiRepository.trovaPerId(utenteId);
  if (!utente) {
    throw new ErroreHttp(401, 'Token non valido');
  }
  return mappaUtente(utente);
}
