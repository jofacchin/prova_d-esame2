// ============================================================
// ROTTA PROTETTA
// Avvolge una pagina in App.jsx e la mostra solo se:
//   1. c'è un token in localStorage (l'utente ha fatto il login),
//   2. il token non è scaduto,
//   3. il ruolo nel token è quello giusto per quella pagina.
// Altrimenti rimanda al login.
//
// ATTENZIONE: questa è solo comodità per l'utente (non vede pagine
// che non può usare). La protezione VERA è nel backend: ogni API
// controlla il token e il ruolo (autentica, soloReferenti, soloDipendenti).
// Chi modifica il JavaScript nel browser può aprire la pagina, ma
// le fetch gli rispondono comunque 401 o 403.
//
// Uso in App.jsx:
//   <Route path="/referente" element={
//     <RottaProtetta ruolo="Referente"><PaginaReferente /></RottaProtetta>
//   } />
// ============================================================

import { Navigate } from "react-router-dom"


// ---- LEGGERE IL RUOLO DAL TOKEN ----
// Un JWT è fatto di tre pezzi separati da punti:  intestazione.payload.firma
// Il payload (il pezzo in mezzo) è un JSON codificato in base64url:
// il backend ci ha messo { sub: id, ruolo, iat, exp }.
// Leggerlo è possibile per chiunque (non è cifrato): la firma serve solo
// al backend per accorgersi se qualcuno l'ha modificato.
//
// base64url usa "-" e "_" al posto di "+" e "/": li rimettiamo come prima,
// poi atob() decodifica il base64 e JSON.parse trasforma il testo in oggetto.
// try/catch: se il token è rovinato, invece di andare in errore restituiamo null.
function leggiRuolo(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")
    const dati = JSON.parse(atob(payload))

    // exp è in SECONDI dal 1970, Date.now() in millisecondi: * 1000.
    if (dati.exp * 1000 < Date.now()) {
      return null
    }
    return dati.ruolo
  } catch {
    return null
  }
}


// children = quello che sta tra <RottaProtetta> e </RottaProtetta>,
// cioè la pagina da proteggere.
function RottaProtetta({ ruolo, children }) {
  const token = localStorage.getItem("token")

  // <Navigate to="/" replace /> cambia pagina appena viene disegnato.
  // replace: la pagina protetta non resta nella cronologia, così il
  // tasto "indietro" del browser non ci riporta qui.
  if (!token) {
    return <Navigate to="/" replace />
  }

  if (leggiRuolo(token) !== ruolo) {
    // Token scaduto o rovinato: lo cancelliamo. Ruolo sbagliato: torniamo
    // al login (il token resta, ma da lì si può accedere di nuovo).
    if (leggiRuolo(token) === null) {
      localStorage.removeItem("token")
    }
    return <Navigate to="/" replace />
  }

  return children
}

export default RottaProtetta
